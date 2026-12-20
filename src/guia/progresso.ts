import type { Licao, Roteiro } from "./conteudo";
import type { Access } from "../lib/spaces";

export type Posicao = { roteiro: Roteiro; id: string };
export type Progresso = {
  ultimo: Roteiro;
  clinica: { atual: string; feitas: string[] };
  franqueado: { atual: string; feitas: string[] };
};
export type Trilhas = Record<Roteiro, Licao[]>;

export function paraEspaco(conteudo: Trilhas, space: Access): Trilhas {
  return {
    clinica: conteudo.clinica.filter(item => !item.espacos || item.espacos.includes(space)),
    franqueado: conteudo.franqueado,
  };
}

export function lerProgresso(raw: string | null, trilhas: Trilhas): Progresso {
  let valor: Partial<Progresso> | null;
  try { valor = JSON.parse(raw || "{}"); } catch { valor = {}; }
  function validar(roteiro: Roteiro) {
    const registro = valor?.[roteiro];
    const ids = trilhas[roteiro].map(item => item.id);
    return {
      atual: registro && ids.includes(registro.atual) ? registro.atual : ids[0],
      feitas: ids.filter(id => Array.isArray(registro?.feitas) && registro.feitas.includes(id)),
    };
  }
  return {
    ultimo: valor?.ultimo === "franqueado" ? "franqueado" : "clinica",
    clinica: validar("clinica"), franqueado: validar("franqueado"),
  };
}

export function localizar(hash: string, trilhas: Trilhas, progresso: Progresso): Posicao {
  const [, tipo, id] = /^#(clinica|franqueado)(?:\/([a-z0-9-]+))?$/.exec(hash) ?? [];
  const roteiro = tipo === "franqueado" || tipo === "clinica" ? tipo : progresso.ultimo;
  const encontrado = trilhas[roteiro].find(item => item.id === id);
  return { roteiro, id: encontrado?.id ?? progresso[roteiro].atual };
}

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function corresponde(item: Licao, busca: string) {
  const texto = normalizar([item.titulo, item.resumo, ...item.passos, item.resultado,
    item.duvida, item.resposta, item.acao].join(" "));
  return normalizar(busca).split(/\s+/).every(termo => texto.includes(termo));
}
