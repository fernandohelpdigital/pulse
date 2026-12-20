// Prévia manual isolada de /planos e da demonstração. Requer npm run build.
// Nenhuma chave do ambiente ou banco persistente é usado.
import express from "express";
import crypto from "node:crypto";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { createApp } from "../server/index.mjs";
import { resolverIndicacao } from "../server/indicacao.mjs";

const origin = "http://127.0.0.1:4827";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hv-preview-"));
for (const k of Object.keys(process.env)) {
  if (/^(STRIPE_|PULSO_|CAF_|HELPVITAE_|OPENAI_|ANTHROPIC_|WHATSAPP_)/.test(k)) delete process.env[k];
}
Object.assign(process.env, { NODE_ENV: "development", PULSO_DEMO: "1", PULSO_QUIET_SEED: "1",
  PULSO_PUBLIC_URL: origin, STRIPE_SECRET_KEY: "sk_test_local",
  STRIPE_WEBHOOK_SECRET: crypto.randomUUID() });
const localFetch = globalThis.fetch;
globalThis.fetch = (url, init) => {
  if (new URL(url).origin !== origin) throw new Error("Rede externa bloqueada na prévia");
  return localFetch(url, { ...init, redirect: "error" });
};
const units = new Map(["A", "B"].map((letter, i) =>
  ["hv_" + letter.repeat(43), "00000000-0000-4000-8000-00000000000" + (i+1)]));
const sessions = new Map();
const billing = {
  resolveReferral: code => resolverIndicacao(code, {
    endpoint: "https://caf.invalid/resolve", key: crypto.randomUUID(),
    fetchImpl: async (_, init) => {
      const unitId = units.get(JSON.parse(init.body).code);
      return unitId ? Response.json({ unitId }) : new Response(null, {status:404});
    },
  }),
  stripe: async (method, route, params) => {
    if (route === "/prices") return { data: params.lookup_keys.map(k => ({ id: k, lookup_key: k })) };
    if (route !== "/checkout/sessions") throw new Error("Operação não simulada");
    const id = crypto.randomUUID();
    sessions.set(id, params);
    return { id, url: origin + "/simulacao/" + id };
  },
};
const { app, db } = createApp({ dbPath: ":memory:", silent: true, billing,
  susDbPath: path.join(tmp,"sus.sqlite"), whatsappDir: path.join(tmp,"wa"), examesDir: path.join(tmp,"exames"),
  midiaDir: path.join(tmp,"midia"), datasusDir: path.join(tmp,"sus") });
const preview = express();
preview.use((req,res,next) => {
  if (req.get("host") !== "127.0.0.1:4827" || (req.get("origin") && req.get("origin") !== origin)) return res.sendStatus(403);
  if (/^\/api\/admin\/(whatsapp|webhooks|api-keys|sus\/sync)/.test(req.path)) return res.sendStatus(403);
  next();
});
preview.get("/simulacao/:id", (req,res) => {
  const s = sessions.get(req.params.id);
  if (!s) return res.sendStatus(404);
  const row = db.prepare("SELECT referral,status FROM clinic_subscriptions WHERE clinic_id=?").get(s.metadata.clinic_id);
  const ok = row.referral === (s.metadata.franqueado || "") && row.referral === (s.subscription_data.metadata.franqueado || "");
  const label = row.referral ? "Unidade QA0" + row.referral.slice(-1) : "Venda direta";
  res.type("html").send(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HelpVitae · Prévia</title><body style="max-width:520px;margin:10vh auto;padding:24px;font:18px/1.5 system-ui;color:#142344"><img width="146" alt="HelpDigital" src="/helpdigital-logo.png"><p>PRÉVIA LOCAL · SEM COBRANÇA</p><h1>${label}</h1><p>${ok ? "Cadastro, pagamento e assinatura têm a mesma origem." : "Divergência de atribuição"}</p>
    ${row.status === "trialing" ? "<strong>Teste de 14 dias confirmado por webhook simulado.</strong>" :
    '<form method="post"><button style="font:inherit;padding:12px 18px;border-radius:8px;border:none;color:white;background:#264dad;cursor:pointer">Simular confirmação da assinatura</button></form><p><a href="/admin/configuracoes?assinatura=cancelada">Cancelar e retomar pelo painel</a></p>'}
    <p>Use apenas dados fictícios. O banco é temporário.</p></body></html>`);
});
preview.post("/simulacao/:id", async (req,res) => {
  const s = sessions.get(req.params.id);
  if (!s) return res.sendStatus(404);
  const t = Math.floor(Date.now()/1000);
  const body = JSON.stringify({id:"evt_"+req.params.id,type:"customer.subscription.created",data:{object:{
    id:"sub_"+req.params.id,metadata:s.subscription_data.metadata,customer:"cus_local",status:"trialing",
    trial_end:t+14*86400,items:{data:s.line_items.map(i=>({price:{lookup_key:i.price},quantity:i.quantity}))},
  }}});
  const sig = crypto.createHmac("sha256",process.env.STRIPE_WEBHOOK_SECRET).update(t+"."+body).digest("hex");
  const r = await fetch(origin+"/api/public/stripe/webhook",{method:"POST",headers:{"Content-Type":"application/json","stripe-signature":"t="+t+",v1="+sig},body});
  if (!r.ok) return res.sendStatus(502);
  res.redirect(303,req.path);
});
preview.use(app);
preview.listen(4827,"127.0.0.1",()=>console.log("Prévia com dados simulados em "+origin));
