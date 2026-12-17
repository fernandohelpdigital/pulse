// A referência do convite é pública. Só o CAF pode informar qual unidade
// comercial está ativa. Não são enviados dados da clínica ou do comprador.
const codePattern = /^hv_[A-Za-z0-9_-]{43}$/;
const unitPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export async function resolverIndicacao(code, {
  endpoint = process.env.CAF_HELPVITAE_URL,
  key = process.env.HELPVITAE_RESOLVE_KEY,
  fetchImpl = fetch,
} = {}) {
  if (code === undefined || code === "") return "";
  const invalid = () => Object.assign(new Error("Convite inválido ou inativo. Peça um novo link à unidade que indicou o HelpVitae."), {
    code: "INVALID_REFERRAL", status: 422,
  });
  if (typeof code !== "string" || !codePattern.test(code)) throw invalid();
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || !key || key.length < 32) throw new Error();
    const res = await fetchImpl(url, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { "Content-Type": "application/json", "x-helpvitae-key": key },
      body: JSON.stringify({ action: "resolve", code }),
    });
    if (res.status === 404) throw invalid();
    if (res.ok) {
      const { unitId } = await res.json();
      if (typeof unitId === "string" && unitPattern.test(unitId)) return unitId.toLowerCase();
    }
  } catch (error) {
    if (error.code === "INVALID_REFERRAL") throw error;
  }
  throw Object.assign(new Error("Não foi possível validar seu convite agora. Tente novamente em instantes."), {
    code: "REFERRAL_UNAVAILABLE", status: 503,
  });
}
