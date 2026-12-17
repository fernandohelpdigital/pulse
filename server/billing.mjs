import crypto from "node:crypto";
import { resolverIndicacao } from "./indicacao.mjs";
import express from "express";
import { addClinicMember, createActiveClinicMiddleware, createRateLimiter, createRequireAuth, createSession, hasAccess, setSessionCookie } from "./auth.mjs";
import { hashPassword, makeId } from "./db.mjs";
import { criarClinicaBasica } from "./routes-growth.mjs";
import { audit, getClientIp } from "./security.mjs";

/*
 * Assinatura do HelpVitae pelo Stripe (Checkout + Portal do cliente + webhooks).
 * - A chave fica só no ambiente (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET). Nunca no banco nem no log.
 * - Preços achados pela lookup_key (criados por scripts/stripe-setup.mjs): trocar preço no Stripe não exige deploy.
 * - Sem chave configurada, a tela mostra os planos e avisa que a assinatura ainda não está ligada.
 */

export const STRIPE_API_VERSION = "2024-06-20";

export const PLANOS = [
  { id: "essencial", nome: "Essencial", mensal: 19700, profissionais: 2 },
  { id: "profissional", nome: "Profissional", mensal: 39700, profissionais: 5 },
  { id: "clinica", nome: "Clínica+", mensal: 69700, profissionais: 10 },
];
export const EXTRA_PROFISSIONAL_MENSAL = 4900;
export const TRIAL_DIAS = 14;
/** Anual igual ao Demokratus: 12 meses com 40% de desconto, pagos de uma vez. */
export const DESCONTO_ANUAL = 0.4;
export function valorAnual(mensalCentavos) {
  return Math.round(mensalCentavos * 12 * (1 - DESCONTO_ANUAL));
}

/** lookup_key de cada preço (mensal ou anual). */
export function lookupKey(plano, intervalo) {
  return `helpclinic_${plano}_${intervalo === "ano" ? "anual" : "mensal"}`;
}

export function stripeConfigurado() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function stripeModo() {
  const k = process.env.STRIPE_SECRET_KEY || "";
  if (!k) return null;
  return k.startsWith("sk_live_") || k.startsWith("rk_live_") ? "live" : "test";
}

/** Corpo application/x-www-form-urlencoded no formato do Stripe (a[b][0][c]=v). */
export function stripeForm(obj, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj || {})) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) {
      v.forEach((item, i) => {
        if (item !== null && typeof item === "object") stripeForm(item, `${key}[${i}]`, out);
        else out.append(`${key}[${i}]`, String(item));
      });
    } else if (typeof v === "object") {
      stripeForm(v, key, out);
    } else {
      out.append(key, String(v));
    }
  }
  return out;
}

export async function stripeApi(method, path, params, { key = process.env.STRIPE_SECRET_KEY, fetchImpl = fetch } = {}) {
  if (!key) throw Object.assign(new Error("Stripe não configurado."), { status: 503, code: "BILLING_DISABLED" });
  const url = new URL(`https://api.stripe.com/v1${path}`);
  const init = {
    method,
    headers: { Authorization: `Bearer ${key}`, "Stripe-Version": STRIPE_API_VERSION },
  };
  if (params && method === "GET") {
    for (const [k, v] of stripeForm(params)) url.searchParams.append(k, v);
  } else if (params) {
    init.headers["Content-Type"] = "application/x-www-form-urlencoded";
    init.body = stripeForm(params).toString();
  }
  const res = await fetchImpl(url, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message || `Stripe respondeu ${res.status}`;
    throw Object.assign(new Error(msg), { status: 502, code: "STRIPE_ERROR" });
  }
  return json;
}

/**
 * Confere o cabeçalho Stripe-Signature (t=...,v1=...) sobre o corpo cru.
 * Tolerância de 5 minutos contra reenvio.
 */
export function verificarAssinaturaStripe(rawBody, header, secret, { agora = Date.now(), toleranciaSeg = 300 } = {}) {
  if (!rawBody || !header || !secret) return false;
  const partes = String(header).split(",").map((p) => p.trim().split("="));
  const t = partes.find(([k]) => k === "t")?.[1];
  const v1s = partes.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !v1s.length) return false;
  if (Math.abs(agora / 1000 - Number(t)) > toleranciaSeg) return false;
  const esperado = crypto.createHmac("sha256", secret).update(`${t}.${Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : rawBody}`).digest("hex");
  const a = Buffer.from(esperado, "hex");
  return v1s.some((v) => {
    const b = Buffer.from(String(v), "hex");
    return b.length === a.length && crypto.timingSafeEqual(a, b);
  });
}

export function ensureBillingSchema(db) {
  ensureBillingTables(db);
  if (!db.prepare("PRAGMA table_info(clinic_subscriptions)").all().some((c) => c.name === "referral")) {
    db.exec("ALTER TABLE clinic_subscriptions ADD COLUMN referral TEXT NOT NULL DEFAULT ''");
  }
}

function ensureBillingTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS clinic_subscriptions (
      clinic_id TEXT PRIMARY KEY REFERENCES clinics(id) ON DELETE CASCADE,
      stripe_customer_id TEXT NOT NULL DEFAULT '',
      stripe_subscription_id TEXT NOT NULL DEFAULT '',
      plan TEXT NOT NULL DEFAULT '',
      interval TEXT NOT NULL DEFAULT 'mes',
      extra_professionals INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT '',
      trial_end TEXT DEFAULT NULL,
      current_period_end TEXT DEFAULT NULL,
      cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
      livemode INTEGER NOT NULL DEFAULT 0,
      referral TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_clinic_subs_sub ON clinic_subscriptions(stripe_subscription_id);
    CREATE TABLE IF NOT EXISTS stripe_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      received_at TEXT NOT NULL
    );
  `);
}

const iso = (seg) => (seg ? new Date(Number(seg) * 1000).toISOString() : null);

/** Lê plano, extras e datas de um objeto subscription do Stripe. */
export function resumoAssinatura(sub) {
  let plan = "";
  let interval = "mes";
  let extras = 0;
  let periodEnd = sub?.current_period_end || null;
  for (const item of sub?.items?.data || []) {
    const lk = String(item?.price?.lookup_key || "");
    const m = lk.match(/^helpclinic_(essencial|profissional|clinica|extra_prof)_(mensal|anual)$/);
    if (!m) continue;
    if (m[2] === "anual") interval = "ano";
    if (m[1] === "extra_prof") extras += Number(item.quantity || 0);
    else plan = m[1];
    periodEnd = periodEnd || item.current_period_end || null;
  }
  return {
    plan,
    interval,
    extras,
    status: String(sub?.status || ""),
    trialEnd: iso(sub?.trial_end),
    periodEnd: iso(periodEnd),
    cancelAtPeriodEnd: Boolean(sub?.cancel_at_period_end),
    livemode: Boolean(sub?.livemode),
  };
}

export function gravarAssinatura(db, clinicId, sub, customerId) {
  const r = resumoAssinatura(sub);
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO clinic_subscriptions (clinic_id, stripe_customer_id, stripe_subscription_id, plan, interval, extra_professionals,
      status, trial_end, current_period_end, cancel_at_period_end, livemode, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(clinic_id) DO UPDATE SET
      stripe_customer_id = COALESCE(NULLIF(excluded.stripe_customer_id, ''), stripe_customer_id),
      stripe_subscription_id = excluded.stripe_subscription_id,
      plan = excluded.plan, interval = excluded.interval, extra_professionals = excluded.extra_professionals,
      status = excluded.status, trial_end = excluded.trial_end, current_period_end = excluded.current_period_end,
      cancel_at_period_end = excluded.cancel_at_period_end, livemode = excluded.livemode, updated_at = excluded.updated_at
  `).run(
    clinicId,
    String(customerId || sub?.customer || ""),
    String(sub?.id || ""),
    r.plan,
    r.interval,
    r.extras,
    r.status,
    r.trialEnd,
    r.periodEnd,
    r.cancelAtPeriodEnd ? 1 : 0,
    r.livemode ? 1 : 0,
    now,
  );
  return r;
}

function clinicaDaAssinatura(db, sub) {
  const meta = sub?.metadata?.clinic_id;
  if (meta && db.prepare("SELECT 1 FROM clinics WHERE id = ?").get(meta)) return meta;
  return db.prepare("SELECT clinic_id FROM clinic_subscriptions WHERE stripe_subscription_id = ?").get(String(sub?.id || ""))?.clinic_id || null;
}

function publicUrl(req) {
  const base = String(process.env.PULSO_PUBLIC_URL || "").replace(/\/+$/, "");
  return base || `${req.protocol}://${req.get("host")}`;
}

/** Abre a sessão do Stripe Checkout de uma clínica. Lança erro com status/code se faltar preço. */
export async function abrirCheckout(db, stripe, { clinicId, email, plano, intervalo, extras = 0, base, atual = null, referral = "" }) {
  const keys = [lookupKey(plano.id, intervalo), ...(extras ? [lookupKey("extra_prof", intervalo)] : [])];
  const prices = await stripe("GET", "/prices", { lookup_keys: keys, active: "true", limit: 10 });
  const porKey = new Map((prices?.data || []).map((p) => [p.lookup_key, p.id]));
  if (keys.some((k) => !porKey.get(k))) {
    throw Object.assign(new Error("Os preços do HelpVitae ainda não foram criados no Stripe."), { status: 503, code: "PRICES_MISSING" });
  }
  const jaTeveAssinatura = Boolean(atual?.stripe_subscription_id);
  // Em uma retomada, prevalece a unidade já vinculada à clínica no cadastro.
  const unidade = atual?.referral ?? referral;
  const meta = { clinic_id: clinicId, ...(unidade ? { franqueado: unidade } : {}) };
  return stripe("POST", "/checkout/sessions", {
    mode: "subscription",
    locale: "pt-BR",
    client_reference_id: clinicId,
    ...(atual?.stripe_customer_id ? { customer: atual.stripe_customer_id } : { customer_email: email }),
    line_items: [
      { price: porKey.get(keys[0]), quantity: 1 },
      ...(extras ? [{ price: porKey.get(keys[1]), quantity: extras }] : []),
    ],
    allow_promotion_codes: "true",
    billing_address_collection: "required",
    tax_id_collection: { enabled: "true" },
    metadata: meta,
    subscription_data: {
      metadata: meta,
      ...(jaTeveAssinatura ? {} : { trial_period_days: TRIAL_DIAS }),
    },
    success_url: `${base}/admin/configuracoes?assinatura=ok`,
    cancel_url: `${base}/admin/configuracoes?assinatura=cancelada`,
  });
}

/** Rotas do painel: /api/admin/billing */
export function createBillingAdminRouter(db, { stripe = stripeApi } = {}) {
  ensureBillingSchema(db);
  const router = express.Router();
  router.use(createRequireAuth(db));
  router.use(createActiveClinicMiddleware(db));

  const soGestao = (req, res) => {
    if (hasAccess(req)) return true;
    res.status(403).json({ error: "Só a gestão da clínica cuida da assinatura.", code: "FORBIDDEN" });
    return false;
  };

  const linha = (clinicId) => db.prepare("SELECT * FROM clinic_subscriptions WHERE clinic_id = ?").get(clinicId) || null;

  router.get("/", (req, res) => {
    if (!soGestao(req, res)) return;
    const s = linha(req.clinic.id);
    const profissionais = db.prepare("SELECT COUNT(*) AS n FROM professionals WHERE clinic_id = ?").get(req.clinic.id)?.n || 0;
    res.json({
      enabled: stripeConfigurado(),
      mode: stripeModo(),
      trialDays: TRIAL_DIAS,
      extraMonthlyCents: EXTRA_PROFISSIONAL_MENSAL,
      extraYearlyCents: valorAnual(EXTRA_PROFISSIONAL_MENSAL),
      yearlyDiscountPct: Math.round(DESCONTO_ANUAL * 100),
      plans: PLANOS.map((p) => ({ id: p.id, name: p.nome, monthlyCents: p.mensal, yearlyCents: valorAnual(p.mensal), professionals: p.profissionais })),
      professionals: profissionais,
      subscription: s && s.stripe_subscription_id
        ? {
            plan: s.plan,
            interval: s.interval,
            extras: s.extra_professionals,
            status: s.status,
            trialEnd: s.trial_end,
            periodEnd: s.current_period_end,
            cancelAtPeriodEnd: Boolean(s.cancel_at_period_end),
            canManage: Boolean(s.stripe_customer_id),
          }
        : null,
    });
  });

  router.post("/checkout", async (req, res) => {
    if (!soGestao(req, res)) return;
    try {
      if (!stripeConfigurado()) return res.status(503).json({ error: "A assinatura ainda não está ligada.", code: "BILLING_DISABLED" });
      const plano = PLANOS.find((p) => p.id === req.body?.plan);
      if (!plano) return res.status(400).json({ error: "Escolha um plano.", code: "INVALID_PLAN" });
      const intervalo = req.body?.interval === "ano" ? "ano" : "mes";
      const extras = Math.max(0, Math.min(50, Math.floor(Number(req.body?.extras) || 0)));
      const atual = linha(req.clinic.id);
      if (atual?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(atual.status)) {
        return res.status(409).json({ error: "A clínica já tem assinatura. Use Gerenciar assinatura para trocar de plano.", code: "ALREADY_SUBSCRIBED" });
      }
      const session = await abrirCheckout(db, stripe, {
        clinicId: req.clinic.id,
        email: req.user.email,
        plano,
        intervalo,
        extras,
        base: publicUrl(req),
        atual,
      });
      audit(db, req, "billing.checkout_started", { meta: { plan: plano.id, interval: intervalo, extras } });
      res.json({ url: session.url });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || "Não foi possível abrir o pagamento.", code: err.code || "BILLING_ERROR" });
    }
  });

  router.post("/portal", async (req, res) => {
    if (!soGestao(req, res)) return;
    try {
      const atual = linha(req.clinic.id);
      if (!atual?.stripe_customer_id) return res.status(404).json({ error: "A clínica ainda não tem assinatura.", code: "NO_SUBSCRIPTION" });
      const confs = await stripe("GET", "/billing_portal/configurations", { limit: 100 });
      const conf = (confs?.data || []).find((c) => c.metadata?.helpclinic === "1" && c.active);
      const s = await stripe("POST", "/billing_portal/sessions", {
        customer: atual.stripe_customer_id,
        ...(conf ? { configuration: conf.id } : {}),
        locale: "pt-BR",
        return_url: `${publicUrl(req)}/admin/configuracoes`,
      });
      res.json({ url: s.url });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || "Não foi possível abrir o portal.", code: err.code || "BILLING_ERROR" });
    }
  });

  return router;
}

/** Webhook público: /api/public/stripe/webhook (corpo cru guardado em req.rawBody). */
export function createStripeWebhookRouter(db, { stripe = stripeApi, log = console } = {}) {
  ensureBillingSchema(db);
  const router = express.Router();

  router.post("/webhook", async (req, res) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return res.status(503).json({ error: "Webhook não configurado." });
    if (!verificarAssinaturaStripe(req.rawBody, req.get("stripe-signature"), secret)) {
      return res.status(400).json({ error: "Assinatura inválida." });
    }
    const event = req.body || {};
    if (!event.id || db.prepare("SELECT 1 FROM stripe_events WHERE id = ?").get(event.id)) {
      return res.json({ received: true, duplicate: Boolean(event.id) });
    }
    try {
      const obj = event.data?.object || {};
      if (event.type === "checkout.session.completed" && obj.mode === "subscription" && obj.subscription) {
        const clinicId = obj.metadata?.clinic_id || obj.client_reference_id;
        if (clinicId && db.prepare("SELECT 1 FROM clinics WHERE id = ?").get(clinicId)) {
          const sub = await stripe("GET", `/subscriptions/${obj.subscription}`);
          gravarAssinatura(db, clinicId, sub, obj.customer);
        }
      } else if (event.type.startsWith("customer.subscription.")) {
        const clinicId = clinicaDaAssinatura(db, obj);
        if (clinicId) gravarAssinatura(db, clinicId, obj, obj.customer);
      }
      db.prepare("INSERT OR IGNORE INTO stripe_events (id, type, received_at) VALUES (?, ?, ?)").run(event.id, String(event.type || ""), new Date().toISOString());
      res.json({ received: true });
    } catch (err) {
      log.warn?.("[HelpVitae] Webhook Stripe falhou:", err.message);
      // 500 faz o Stripe tentar de novo mais tarde.
      res.status(500).json({ error: "Falha ao processar." });
    }
  });

  return router;
}

/**
 * Cadastro público da página de planos: cria a conta do dono, a clínica em branco e abre o
 * Checkout com 14 dias grátis. Se o Stripe falhar, a conta fica criada e o dono assina depois
 * em Configurações.
 */
export function createSignupRouter(db, { stripe = stripeApi, resolveReferral = resolverIndicacao, limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, maxAttempts: 8 }) } = {}) {
  ensureBillingSchema(db);
  const router = express.Router();
  router.post("/", async (req, res) => {
    const ip = getClientIp(req);
    const gate = limiter.check(`signup:${ip}`);
    if (!gate.allowed) return res.status(429).json({ error: "Muitas tentativas. Tente de novo mais tarde.", code: "RATE_LIMITED" });
    limiter.hit(`signup:${ip}`);

    const b = req.body || {};
    const nome = String(b.nome || "").trim().slice(0, 120);
    const email = String(b.email || "").trim().toLowerCase().slice(0, 160);
    const senha = String(b.senha || "");
    const clinica = String(b.clinica || "").trim().slice(0, 140);
    const whatsapp = String(b.whatsapp || "").replace(/\D/g, "").slice(0, 15);
    const plano = PLANOS.find((p) => p.id === b.plano) || PLANOS[1];
    const intervalo = b.intervalo === "ano" ? "ano" : "mes";
    const extras = Math.max(0, Math.min(50, Math.floor(Number(b.extras) || 0)));

    if (nome.length < 2) return res.status(400).json({ error: "Informe o seu nome.", code: "INVALID_NAME" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "E-mail inválido.", code: "INVALID_EMAIL" });
    if (senha.length < 10 || senha.length > 256) return res.status(400).json({ error: "A senha precisa ter pelo menos 10 caracteres.", code: "WEAK_PASSWORD" });
    if (clinica.length < 2) return res.status(400).json({ error: "Informe o nome da clínica.", code: "INVALID_CLINIC" });
    if (!stripeConfigurado()) return res.status(503).json({ error: "As assinaturas online estão em manutenção. Fale com a gente no WhatsApp.", code: "BILLING_DISABLED" });
    // Antes de criar a conta, fora da transação SQLite. Nunca converta uma
    // indicação com falha em venda direta nem aceite o ID enviado pelo cliente.
    let referral;
    try {
      referral = await resolveReferral(b.ref);
    } catch (err) {
      return res.status(err.status || 503).json({ error: err.message, code: err.code });
    }
    if (db.prepare("SELECT 1 FROM users WHERE lower(email) = ?").get(email)) {
      return res.status(409).json({ error: "Já existe uma conta com esse e-mail. Entre no painel e assine em Configurações.", code: "EMAIL_EXISTS" });
    }

    const now = new Date().toISOString();
    const userId = makeId("usr");
    let clinicId;
    db.exec("BEGIN");
    try {
      clinicId = criarClinicaBasica(db, { name: clinica, whatsapp, email });
      db.prepare(`
        INSERT INTO users (id, name, email, password_hash, role, default_clinic_id, active, created_at)
        VALUES (?, ?, ?, ?, 'owner', ?, 1, ?)
      `).run(userId, nome, email, hashPassword(senha), clinicId, now);
      addClinicMember(db, userId, clinicId, "owner");
      db.prepare(`
        INSERT INTO clinic_subscriptions (clinic_id, referral, status, updated_at) VALUES (?, ?, 'pendente', ?)
        ON CONFLICT(clinic_id) DO UPDATE SET referral = excluded.referral
      `).run(clinicId, referral, now);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      return res.status(err.status || 500).json({ error: err.message || "Não foi possível criar a conta.", code: err.code || "SIGNUP_FAILED" });
    }
    audit(db, req, "billing.signup", { userId, clinicId, meta: { plan: plano.id, interval: intervalo, referral } });
    const { rawToken } = createSession(db, userId, req);
    setSessionCookie(req, res, rawToken);
    try {
      const base = publicUrl(req);
      const session = await abrirCheckout(db, stripe, { clinicId, email, plano, intervalo, extras, base, referral });
      return res.status(201).json({ url: session.url });
    } catch (err) {
      return res.status(201).json({ url: "/admin/configuracoes#assinatura", warning: "Conta criada. Termine a assinatura em Configurações." });
    }
  });
  return router;
}
