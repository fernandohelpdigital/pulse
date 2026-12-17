import assert from "node:assert/strict";
import test from "node:test";
import { destinoDemo, planosDoConvite } from "../src/lib/indicacao.ts";
import { resolverIndicacao } from "../server/indicacao.mjs";

const a = "hv_" + "A".repeat(43);
const b = "hv_" + "B".repeat(43);
const id = "dca1e780-c725-4c02-9985-f75f02c14274";
const config = { endpoint: "https://caf.test/resolve", key: "x".repeat(32) };

test("demo encaminha apenas o convite e o intervalo", () => {
  assert.equal(planosDoConvite("?demo=&ref=" + a + "&intervalo=ano&email=privado&assinar=clinica"),
    "/planos?ref=" + a + "&intervalo=ano");
  assert.equal(planosDoConvite("?demo"), "/planos");
});

test("convite explícito prevalece, demo direta recomeça sem indicação e reload conserva a aba", () => {
  const saved = () => "?ref=" + a;
  assert.equal(destinoDemo("?demo&ref=" + b, "/admin", saved), "/planos?ref=" + b);
  assert.equal(destinoDemo("?demo", "/admin", saved), "/planos");
  assert.equal(destinoDemo("", "/admin/agenda", saved), "/planos?ref=" + a);
  assert.equal(destinoDemo("", "/", saved), "/planos");
  assert.equal(destinoDemo("", "/admin", () => { throw new Error(); }), "/planos");
});

test("referência adulterada ou duplicada não vira venda direta ou de outra unidade", () => {
  for (const ref of ["", "a%20b", "ab%26admin", a + "&ref=" + b, "SP2", "x".repeat(61)]) {
    assert.equal(planosDoConvite("?ref=" + ref), "/planos?ref=invalido");
  }
});

test("só o CAF confirma a unidade e recebe exclusivamente o código", async () => {
  const result = await resolverIndicacao(a, { ...config, fetchImpl: async (url, init) => {
    assert.equal(url.href, config.endpoint);
    assert.equal(init.redirect, "error");
    assert.equal(init.headers["x-helpvitae-key"], config.key);
    assert.deepEqual(JSON.parse(init.body), { action: "resolve", code: a });
    return Response.json({ unitId: id });
  } });
  assert.equal(result, id);
});

test("venda direta independe do CAF, sigla, ID interno e código desconhecido são rejeitados", async () => {
  assert.equal(await resolverIndicacao(undefined), "");
  assert.equal(await resolverIndicacao(""), "");
  for (const code of [id, "SP2", a + "!", [a], null, b]) {
    await assert.rejects(resolverIndicacao(code, { ...config, fetchImpl: async () => new Response(null, { status: 404 }) }),
      { code: "INVALID_REFERRAL", status: 422 });
  }
});

test("indisponibilidade, resposta incorreta e configuração ausente não geram venda sem origem", async () => {
  for (const fetchImpl of [async () => Response.json({ unitId: "SP2" }), async () => new Response(null, { status: 401 }),
    async () => { throw new Error("timeout"); }]) {
    await assert.rejects(resolverIndicacao(a, { ...config, fetchImpl }), { code: "REFERRAL_UNAVAILABLE", status: 503 });
  }
  await assert.rejects(resolverIndicacao(a, { endpoint: "", key: "" }), { status: 503 });
});
