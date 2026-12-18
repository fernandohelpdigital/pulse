import assert from "node:assert/strict";
import crypto from "node:crypto";
import { once } from "node:events";
import express from "express";
import test from "node:test";
import { openDatabase } from "../server/db.mjs";
import { createBillingAdminRouter, createSignupRouter, createStripeWebhookRouter } from "../server/billing.mjs";
import { resolverIndicacao } from "../server/indicacao.mjs";

test("convite do CAF, falha no Stripe, retomada, webhook e venda direta", async t => {
  const db = openDatabase(":memory:");
  const key = crypto.randomUUID();
  const ref = "hv_" + "B".repeat(43);
  const unidade = crypto.randomUUID();
  const sessions = [];
  let fail = true;
  let online = false;
  const stripe = async (_method, url, params) => {
    if (url === "/prices") return { data: params.lookup_keys.map(lookup_key => ({ id: lookup_key, lookup_key })) };
    assert.equal(url, "/checkout/sessions");
    sessions.push(params);
    if (fail) throw new Error("Pagamento indisponível");
    return { url: "https://pay.test/session" };
  };
  const resolveReferral = code => resolverIndicacao(code, { endpoint: "https://caf.test", key, fetchImpl: async (_url, opts) => {
    if (!online) return new Response(null, { status: 503 });
    return JSON.parse(opts.body).code === ref ? Response.json({ unitId: unidade }) : new Response(null, { status: 404 });
  } });
  process.env.STRIPE_SECRET_KEY = "sk_test_mock";
  process.env.STRIPE_WEBHOOK_SECRET = crypto.randomUUID();
  const app = express();
  app.use(express.json({ verify(req, _res, buf) { req.rawBody = buf; } }));
  app.use("/assinar", createSignupRouter(db, { stripe, resolveReferral }));
  app.use("/api/admin/billing", createBillingAdminRouter(db, { stripe }));
  app.use("/stripe", createStripeWebhookRouter(db, { stripe }));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => { server.close(); db.close(); });
  await once(server, "listening");
  const post = (path, data, headers = {}) => fetch("http://127.0.0.1:" + server.address().port + path, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(data),
  });
  const signup = { nome: "Teste", clinica: "Clínica teste", email: "local@example.test", senha: crypto.randomUUID(), ref };
  assert.equal((await post("/assinar", signup)).status, 503);
  online = true;
  assert.equal((await post("/assinar", { ...signup, ref: "hv_" + "A".repeat(43) })).status, 422);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users").get().n, 0);
  const r = await post("/assinar", signup);
  assert.equal(r.status, 201);
  assert.equal((await r.json()).url, "/admin/configuracoes#assinatura");
  const cookie = r.headers.get("set-cookie").split(";")[0];
  const link = db.prepare("SELECT * FROM clinic_subscriptions").get();
  assert.equal(link.referral, unidade);
  fail = false;
  online = false;
  const retry = await post("/api/admin/billing/checkout", { plan: "essencial", interval: "ano", ref: "SP2" }, { cookie });
  assert.equal(retry.status, 200, await retry.text());
  assert.equal(sessions.length, 2);
  for (const s of sessions) {
    assert.equal(s.metadata.franqueado, unidade);
    assert.equal(s.subscription_data.metadata.franqueado, unidade);
  }
  const event = { id: "evt_local", type: "customer.subscription.created", data: { object: {
    id: "sub_local", metadata: { clinic_id: link.clinic_id, franqueado: "outro" }, status: "trialing",
    items: { data: [{ price: { lookup_key: "helpclinic_essencial_anual" } }] },
  } } };
  const ts = Math.floor(Date.now()/1000);
  const signature = crypto.createHmac("sha256", process.env.STRIPE_WEBHOOK_SECRET).update(ts + "." + JSON.stringify(event)).digest("hex");
  for (const duplicate of [false, true]) {
    const response = await post("/stripe/webhook", event, { "stripe-signature": "t=" + ts + ",v1=" + signature });
    assert.equal(response.status, 200);
    assert.equal(Boolean((await response.json()).duplicate), duplicate);
  }
  const sub = db.prepare("SELECT * FROM clinic_subscriptions").get();
  assert.equal(sub.referral, unidade);
  assert.equal(sub.status, "trialing");
  assert.equal((await post("/api/admin/billing/checkout", { plan: "essencial" }, { cookie })).status, 409);
  const direct = await post("/assinar", { ...signup, email: "direto@example.test", ref: "" });
  assert.equal(direct.status, 201);
  assert.equal(sessions.at(-1).metadata.franqueado, undefined);
});
