import assert from "node:assert/strict";
import test from "node:test";
import { planosDoConvite } from "../src/lib/indicacao.ts";

test("demo mantém indicação e pagamento anual, sem encaminhar outros parâmetros", () => {
  assert.equal(
    planosDoConvite("?demo=&ref=GO_01.a-2&intervalo=ano&email=privado&assinar=clinica"),
    "/planos?ref=GO_01.a-2&intervalo=ano",
  );
});

test("demo comum não atribui venda e a mensal mantém o código original", () => {
  assert.equal(planosDoConvite("?demo"), "/planos");
  assert.equal(planosDoConvite("?demo=medico&ref=abc&intervalo=mes"), "/planos?ref=abc");
});

test("um código malformado não é convertido no de outra unidade", () => {
  for (const ref of ["", "a%20b", "ab%26admin", "x".repeat(61)]) {
    assert.equal(planosDoConvite("?ref=" + ref + "&intervalo=anual"), "/planos");
  }
});
