import assert from "node:assert/strict";
import test from "node:test";
import { apresentacao, cenas } from "../src/guia/cenas.ts";
import { roteiros } from "../src/guia/conteudo.ts";
import { paraEspaco } from "../src/guia/progresso.ts";

test("cada tarefa tem sua própria simulação de três ações completas", () => {
  const tarefas = [...roteiros.clinica, ...roteiros.franqueado].map(item => item.id);
  assert.deepEqual(Object.keys(cenas).sort(), tarefas.sort());
  for (const [id, { tela, passos }] of Object.entries(cenas)) {
    assert.ok(tela.trim(), id);
    assert.equal(passos.length, 3, id);
    assert.equal(new Set(passos.map(([campo]) => campo)).size, 3, id);
    for (const passo of passos) {
      assert.equal(passo.length, 4, id);
      assert.ok(passo.every(texto => texto.trim().length > 0), id);
      assert.notEqual(passo[1], passo[2], id);
    }
  }
});

test("o espaço do usuário determina as tarefas disponíveis, inclusive na demo", () => {
  for (const espaco of ["gestao", "recepcao", "enfermagem", "profissional"]) {
    const permitidos = paraEspaco(roteiros, espaco);
    for (const item of [...permitidos.clinica, ...permitidos.franqueado]) assert.ok(cenas[item.id]);
    if (espaco !== "gestao") assert.ok(!permitidos.clinica.some(item => item.id === "implantacao" || item.id === "equipe"));
  }
});

test("a apresentação usa somente a jornada fictícia na clínica", () => {
  const ids = apresentacao.map(([id]) => id);
  assert.deepEqual(ids, ["agendamento", "agenda", "chegada", "consultorio"]);
  for (const id of ids) {
    assert.ok(roteiros.clinica.some(item => item.id === id));
    assert.doesNotMatch(JSON.stringify(cenas[id]), /CAF|comissão|implantação|franqueado/i);
  }
  assert.equal(cenas.chegada.passos.at(-1)[2], "Aguardando");
  assert.equal(cenas.consultorio.passos.at(-1)[2], "Em atendimento");
});
