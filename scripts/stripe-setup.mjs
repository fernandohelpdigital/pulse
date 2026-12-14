#!/usr/bin/env node
/**
 * Cria (ou confere) no Stripe os produtos e preços do HelpVitae e o webhook.
 * Pode rodar quantas vezes quiser: acha tudo pela lookup_key e pela URL.
 *
 *   STRIPE_SECRET_KEY=... node scripts/stripe-setup.mjs \
 *     --webhook-url https://clinic.helpdigitalti.com.br/api/public/stripe/webhook \
 *     --secret-out /caminho/seguro/stripe-webhook-secret.txt
 *
 * Nunca imprime chave nem segredo. O segredo do webhook (whsec_...) só existe na criação
 * do endpoint e vai direto para o arquivo de --secret-out (permissão 600).
 */
import { closeSync, openSync, writeFileSync } from "node:fs";
import { EXTRA_PROFISSIONAL_MENSAL, PLANOS, STRIPE_API_VERSION, lookupKey, stripeApi, stripeModo, valorAnual } from "../server/billing.mjs";

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

const webhookUrl = arg("webhook-url");
const secretOut = arg("secret-out");
const dryRun = process.argv.includes("--dry-run");

if (!process.env.STRIPE_SECRET_KEY) {
  console.error("Defina STRIPE_SECRET_KEY no ambiente.");
  process.exit(1);
}
console.log(`Modo da chave: ${stripeModo()}${dryRun ? " (simulação, nada é criado)" : ""}`);

const itens = [
  ...PLANOS.map((p) => ({ id: p.id, nome: `HelpVitae ${p.nome}`, desc: `Até ${p.profissionais} profissionais`, mensal: p.mensal })),
  { id: "extra_prof", nome: "HelpVitae profissional adicional", desc: "Cada profissional além do limite do plano", mensal: EXTRA_PROFISSIONAL_MENSAL },
];

const produtoDoItem = new Map();
for (const item of itens) {
  for (const intervalo of ["mes", "ano"]) {
    const key = lookupKey(item.id, intervalo);
    const valor = intervalo === "ano" ? valorAnual(item.mensal) : item.mensal;
    const achado = await stripeApi("GET", "/prices", { lookup_keys: [key], limit: 1 });
    const preco = achado?.data?.[0];
    if (preco && preco.unit_amount === valor && preco.currency === "brl" && preco.active) {
      console.log(`ok      ${key}  R$ ${(valor / 100).toFixed(2)}  (${preco.id})`);
      continue;
    }
    if (dryRun) {
      console.log(`criaria ${key}  R$ ${(valor / 100).toFixed(2)}`);
      continue;
    }
    // Produto: um por plano (mensal e anual juntos, senão o portal do cliente recusa).
    // A busca do Stripe demora a indexar produto novo, então primeiro olha o que já foi
    // criado nesta rodada e o produto do preço do outro intervalo.
    let prod = produtoDoItem.get(item.id) ? { id: produtoDoItem.get(item.id) } : null;
    if (!prod) {
      const outro = await stripeApi("GET", "/prices", { lookup_keys: [lookupKey(item.id, intervalo === "ano" ? "mes" : "ano")], limit: 1 });
      if (outro?.data?.[0]?.product) prod = { id: outro.data[0].product };
    }
    if (!prod) {
      const prods = await stripeApi("GET", "/products/search", { query: `metadata['helpclinic_item']:'${item.id}' AND active:'true'` });
      prod = prods?.data?.[0] || null;
    }
    if (!prod) {
      prod = await stripeApi("POST", "/products", { name: item.nome, description: item.desc, metadata: { helpclinic_item: item.id } });
    }
    produtoDoItem.set(item.id, prod.id);
    const novo = await stripeApi("POST", "/prices", {
      product: prod.id,
      currency: "brl",
      unit_amount: valor,
      recurring: { interval: intervalo === "ano" ? "year" : "month" },
      lookup_key: key,
      transfer_lookup_key: "true",
      tax_behavior: "inclusive",
      metadata: { helpclinic_item: item.id },
    });
    if (preco && preco.active) await stripeApi("POST", `/prices/${preco.id}`, { active: "false" });
    console.log(`criado  ${key}  R$ ${(valor / 100).toFixed(2)}  (${novo.id})`);
  }
}

// Portal do cliente: trocar plano, cartão, baixar faturas e cancelar no fim do período.
{
  const confs = await stripeApi("GET", "/billing_portal/configurations", { limit: 100 });
  const ja = (confs?.data || []).find((c) => c.metadata?.helpclinic === "1" && c.active);
  if (ja) {
    console.log(`ok      portal do cliente ${ja.id}`);
  } else if (dryRun) {
    console.log("criaria portal do cliente");
  } else {
    const produtos = [];
    for (const item of itens) {
      const keys = [lookupKey(item.id, "mes"), lookupKey(item.id, "ano")];
      const precos = await stripeApi("GET", "/prices", { lookup_keys: keys, active: "true", limit: 10 });
      const lista = precos?.data || [];
      if (lista.length) produtos.push({ product: lista[0].product, prices: lista.map((x) => x.id) });
    }
    const c = await stripeApi("POST", "/billing_portal/configurations", {
      business_profile: { headline: "HelpVitae, um produto HelpDigital" },
      default_return_url: webhookUrl ? webhookUrl.replace(/\/api\/public\/stripe\/webhook$/, "/admin/configuracoes") : undefined,
      features: {
        customer_update: { enabled: "true", allowed_updates: ["email", "address", "tax_id"] },
        invoice_history: { enabled: "true" },
        payment_method_update: { enabled: "true" },
        subscription_cancel: { enabled: "true", mode: "at_period_end" },
        subscription_update: { enabled: "true", default_allowed_updates: ["price", "quantity"], proration_behavior: "create_prorations", products: produtos },
      },
      metadata: { helpclinic: "1" },
    });
    console.log(`criado  portal do cliente ${c.id}`);
  }
}

if (webhookUrl) {
  const eventos = [
    "checkout.session.completed",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "invoice.paid",
    "invoice.payment_failed",
  ];
  const lista = await stripeApi("GET", "/webhook_endpoints", { limit: 100 });
  const existente = (lista?.data || []).find((w) => w.url === webhookUrl);
  if (existente) {
    console.log(`ok      webhook ${existente.id} (${existente.status}). O segredo só aparece na criação; se perdeu, apague no painel e rode de novo.`);
  } else if (dryRun) {
    console.log(`criaria webhook ${webhookUrl}`);
  } else {
    if (!secretOut) {
      console.error("Informe --secret-out para guardar o segredo do webhook.");
      process.exit(1);
    }
    // Reserve um arquivo novo antes do POST. Nunca trunque um segredo existente.
    let fd;
    try {
      fd = openSync(secretOut, "wx", 0o600);
    } catch (err) {
      console.error(`Não foi possível criar ${secretOut} (${err.code}). Use um novo arquivo. Webhook não criado.`);
      process.exit(1);
    }
    try {
      const w = await stripeApi("POST", "/webhook_endpoints", {
        url: webhookUrl,
        enabled_events: eventos,
        api_version: STRIPE_API_VERSION,
        description: "HelpVitae: assinaturas",
      });
      writeFileSync(fd, `${w.secret}\n`);
      console.log(`criado  webhook ${w.id}. Segredo gravado em ${secretOut} (não foi impresso).`);
    } finally {
      closeSync(fd);
    }
  }
}
