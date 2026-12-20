import assert from "node:assert/strict";
import test from "node:test";
import { roteiros } from "../src/guia/conteudo.ts";
import { corresponde, lerProgresso, localizar, paraEspaco } from "../src/guia/progresso.ts";

for (const space of ["gestao", "recepcao", "enfermagem", "profissional"]) {
  test("guia disponível e sem atalhos de outro espaço em " + space, () => {
    const trilhas = paraEspaco(roteiros, space);
    assert.equal(trilhas.clinica[0].id, "agenda");
    assert.equal(trilhas.franqueado[0].id, "demonstracao");
    for (const item of trilhas.clinica) {
      assert.ok(item.acao);
      assert.ok(["agenda", "atendimentos", ...(space === "gestao" ? ["servicos", "configuracoes"] : [])].includes(item.secao));
      if (item.id === "agendamento") assert.ok(["gestao", "recepcao"].includes(space));
    }
    assert.ok(trilhas.franqueado.every(item => !item.secao));
    for (const itens of Object.values(trilhas)) {
      assert.equal(new Set(itens.map(item => item.id)).size, itens.length);
      assert.ok(itens.every(item => /^[a-z0-9-]+$/.test(item.id) && item.passos.length > 1 && item.resultado && item.duvida && item.resposta));
    }
  });
}
test("busca inclui instruções e dúvidas e tolera acentos", () => {
  const clinica = roteiros.clinica;
  assert.ok(corresponde(clinica[0], "  PROFISSIONAL   horario  "));
  assert.ok(corresponde(clinica[0], "vazia"));
  assert.ok(!corresponde(clinica[0], "semresultados"));
  assert.ok(clinica.every(item => corresponde(item, "")));
});
test("progresso legado, duplicado, malformado ou de outra equipe não libera tópicos", () => {
  const trilhas = paraEspaco(roteiros, "recepcao");
  const inicio = lerProgresso(null, trilhas);
  for (const raw of ["null", "{", "false", "[]", '{"clinica":{"feitas":{}}}']) {
    assert.deepEqual(lerProgresso(raw, trilhas), inicio);
  }
  const dados = lerProgresso(JSON.stringify({
    ultimo: "franqueado",
    clinica: { atual: "equipe", feitas: ["agenda", "agenda", "equipe"] },
    franqueado: { atual: "entrega", feitas: ["plano"] },
  }), trilhas);
  assert.deepEqual(dados.clinica, { atual: "agenda", feitas: ["agenda"] });
  assert.deepEqual(localizar("", trilhas, dados), { roteiro: "franqueado", id: "entrega" });
  assert.deepEqual(localizar("#clinica/equipe", trilhas, dados), { roteiro: "clinica", id: "agenda" });
  assert.equal(localizar("#clinica/chegada", trilhas, dados).id, "chegada");
  assert.equal(localizar("#constructor/__proto__", trilhas, dados).id, "entrega");
});
