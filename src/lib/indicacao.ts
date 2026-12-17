// A navegação entre módulos da demo substitui a query. Mantenha o convite
// desta aba separado de outros links que o visitante possa abrir em paralelo.
export function planosDoConvite(search: string): string {
  const entrada = new URLSearchParams(search);
  const destino = new URLSearchParams();
  const ref = entrada.get("ref");
  if (ref !== null) {
    const valido = entrada.getAll("ref").length === 1 && /^hv_[A-Za-z0-9_-]{43}$/.test(ref);
    destino.set("ref", valido ? ref : "invalido");
  }
  if (entrada.get("intervalo") === "ano") destino.set("intervalo", "ano");
  return destino.size ? `/planos?${destino}` : "/planos";
}

// Não use localStorage compartilhado entre abas. Só uma navegação interna
// da mesma demo pode recuperar a indicação depois de um recarregamento.
const chave = "hv_demo_convite";
export function destinoDemo(search: string, pathname: string, recuperar: () => string | null): string {
  const q = new URLSearchParams(search);
  if (q.has("demo") || q.has("ref") || !/^\/admin(?:\/|$)/.test(pathname)) return planosDoConvite(search);
  try {
    return planosDoConvite(recuperar() || search);
  } catch {
    return planosDoConvite(search);
  }
}

export const planosDemo = typeof window === "undefined" ? "/planos"
  : destinoDemo(window.location.search, window.location.pathname, () => sessionStorage.getItem(chave));

// A clínica pode voltar a /planos depois, inclusive após recarregar a agenda.
// Só registre a indicação após abrir uma sessão de demonstração.
export function registrarIndicacaoDemo() {
  try {
    const search = new URL(planosDemo, window.location.origin).search;
    if (search) sessionStorage.setItem(chave, search);
    else sessionStorage.removeItem(chave);
  } catch {
    // Os links continuam levando a indicação nesta aba.
  }
}
