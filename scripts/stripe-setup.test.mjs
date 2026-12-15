// node --test scripts/stripe-setup.test.mjs
// Exercita a CLI em outro processo. Todas as respostas do Stripe são locais.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

function fakeStripe() {
  let products = 0;
  globalThis.fetch = async (url, init) => {
    const path = url.pathname;
    const body = new URLSearchParams(init.body);
    if (init.method === "GET") {
      // Busca sem resultados, como antes da indexação de um novo produto.
      return Response.json({ data: [] });
    }
    if (path === "/v1/products") return Response.json({ id: "prod_" + ++products });
    if (path === "/v1/prices") {
      console.log("PRICE", body.get("product"), body.get("recurring[interval]"));
      return Response.json({ id: "price_test" });
    }
    if (path === "/v1/billing_portal/configurations") return Response.json({ id: "portal_test" });
    if (path === "/v1/webhook_endpoints") {
      console.log("POST_WEBHOOK");
      return Response.json({ id: "endpoint_test", secret: "valor-ficticio" });
    }
    throw Error("Chamada inesperada " + path);
  };
}

function run(t, existing) {
  const dir = mkdtempSync(join(tmpdir(), "helpvitae-setup-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dest = join(dir, "webhook.txt");
  if (existing) writeFileSync(dest, existing);
  const stub = "data:text/javascript," + encodeURIComponent("(" + fakeStripe.toString() + ")()");
  const cli = fileURLToPath(new URL("./stripe-setup.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [
    "--import", stub, cli, "--webhook-url", "https://example.invalid/webhook", "--secret-out", dest,
  ], { encoding: "utf8", env: { STRIPE_SECRET_KEY: "ficticia" } });
  return { ...result, saved: readFileSync(dest, "utf8") };
}

test("preserva o arquivo existente e não envia a criação do webhook", (t) => {
  const result = run(t, "anterior");
  assert.equal(result.saved, "anterior");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /EEXIST/);
  assert.doesNotMatch(result.stdout, /POST_WEBHOOK/);
});

test("mensal e anual compartilham um produto por item e o segredo fica só no arquivo", (t) => {
  const result = run(t);
  assert.equal(result.status, 0, result.stderr);
  const rows = result.stdout.split(/\r?\n/).filter((line) => line.startsWith("PRICE "));
  assert.deepEqual(rows, [1, 2, 3, 4].flatMap((id) => ["month", "year"].map((interval) =>
    "PRICE prod_" + id + " " + interval)));
  assert.equal(result.saved.trim(), "valor-ficticio");
  assert.doesNotMatch(result.stdout + result.stderr, /valor-ficticio/);
});
