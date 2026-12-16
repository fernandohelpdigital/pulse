// A navegação entre módulos da demo substitui a query. Mantenha o convite
// desta aba separado de outros links que o visitante possa abrir em paralelo.
export function planosDoConvite(search: string): string {
  const entrada = new URLSearchParams(search);
  const destino = new URLSearchParams();
  const ref = entrada.get("ref");
  if (ref && /^[\w.-]{1,60}$/.test(ref)) destino.set("ref", ref);
  if (entrada.get("intervalo") === "ano") destino.set("intervalo", "ano");
  return destino.size ? `/planos?${destino}` : "/planos";
}

export const planosDemo = planosDoConvite(typeof window === "undefined" ? "" : window.location.search);

// A clínica pode voltar a /planos depois, inclusive após recarregar a agenda.
// Só registre a indicação após abrir uma sessão de demonstração.
export function registrarIndicacaoDemo() {
  const ref = new URL(planosDemo, window.location.origin).searchParams.get("ref");
  if (!ref) return;
  try {
    localStorage.setItem("hc_ref", JSON.stringify({ v: ref, t: Date.now() }));
  } catch {
    // Os links continuam levando a indicação nesta aba.
  }
}
