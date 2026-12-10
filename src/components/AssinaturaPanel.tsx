import React, { useCallback, useEffect, useState } from "react";
import { Check, CreditCard, ExternalLink, Loader2 } from "lucide-react";
import { api, ApiError, type BillingInfo } from "../lib/api";

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");

const STATUS: Record<string, string> = {
  trialing: "Em teste grátis",
  active: "Ativa",
  past_due: "Pagamento atrasado",
  unpaid: "Sem pagamento",
  canceled: "Cancelada",
  incomplete: "Pagamento pendente",
  incomplete_expired: "Pagamento não concluído",
  paused: "Pausada",
};

/** Assinatura do HelpClinic: escolher plano (Stripe Checkout) e gerenciar (Portal do cliente). */
export const AssinaturaPanel: React.FC<{ onNotice: (tone: "ok" | "err", text: string) => void }> = ({ onNotice }) => {
  const [info, setInfo] = useState<BillingInfo | null>(null);
  const [intervalo, setIntervalo] = useState<"mes" | "ano">("mes");
  const [extras, setExtras] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setInfo(await api.billing.get());
    } catch (err) {
      onNotice("err", err instanceof ApiError ? err.message : "Não foi possível carregar a assinatura.");
    }
  }, [onNotice]);

  useEffect(() => {
    void load();
    const q = new URLSearchParams(window.location.search);
    if (q.get("assinatura") === "ok") onNotice("ok", "Pagamento recebido. A assinatura aparece aqui em alguns segundos.");
    if (q.get("assinatura") === "cancelada") onNotice("err", "Pagamento não concluído. Você pode tentar de novo quando quiser.");
  }, [load, onNotice]);

  const assinar = async (plan: string) => {
    setBusy(plan);
    try {
      const { url } = await api.billing.checkout({ plan, interval: intervalo, extras });
      window.location.href = url;
    } catch (err) {
      onNotice("err", err instanceof ApiError ? err.message : "Não foi possível abrir o pagamento.");
      setBusy(null);
    }
  };

  const gerenciar = async () => {
    setBusy("portal");
    try {
      const { url } = await api.billing.portal();
      window.location.href = url;
    } catch (err) {
      onNotice("err", err instanceof ApiError ? err.message : "Não foi possível abrir o portal.");
      setBusy(null);
    }
  };

  if (!info) return <p className="cfg-muted"><Loader2 size={14} className="spin" /> Carregando…</p>;

  const sub = info.subscription;
  const ativa = sub && ["active", "trialing", "past_due"].includes(sub.status);
  const nomePlano = info.plans.find((p) => p.id === sub?.plan)?.name || sub?.plan;

  return (
    <div className="assin">
      {info.mode === "test" && <p className="assin-aviso">Modo de teste do Stripe: nenhum cartão é cobrado de verdade.</p>}
      {!info.enabled && <p className="assin-aviso">A cobrança online ainda não está ligada nesta instalação.</p>}

      {sub && (
        <div className="assin-atual">
          <div>
            <strong>Plano {nomePlano}</strong> {sub.interval === "ano" ? "anual" : "mensal"}
            {sub.extras > 0 && <> + {sub.extras} profissional(is) adicional(is)</>}
            <div className="cfg-muted">
              {STATUS[sub.status] || sub.status}
              {sub.status === "trialing" && sub.trialEnd && <> até {data(sub.trialEnd)}</>}
              {sub.status !== "trialing" && sub.periodEnd && <> · {sub.cancelAtPeriodEnd ? "termina em" : "renova em"} {data(sub.periodEnd)}</>}
            </div>
          </div>
          {sub.canManage && (
            <button type="button" className="btn btn-secondary" onClick={() => void gerenciar()} disabled={busy !== null}>
              {busy === "portal" ? <Loader2 size={16} className="spin" /> : <ExternalLink size={16} />} Gerenciar assinatura
            </button>
          )}
        </div>
      )}

      {!ativa && (
        <>
          <div className="assin-controles">
            <div className="assin-toggle" role="group" aria-label="Forma de cobrança">
              <button type="button" className={intervalo === "mes" ? "is-on" : ""} onClick={() => setIntervalo("mes")}>Mensal</button>
              <button type="button" className={intervalo === "ano" ? "is-on" : ""} onClick={() => setIntervalo("ano")}>Anual ({info.yearlyDiscountPct}% off)</button>
            </div>
            <label className="assin-extras">
              Profissionais além do plano
              <input type="number" min={0} max={50} value={extras} onChange={(e) => setExtras(Math.max(0, Math.min(50, Number(e.target.value) || 0)))} />
              <span className="cfg-muted">{brl(intervalo === "ano" ? info.extraYearlyCents : info.extraMonthlyCents)} cada</span>
            </label>
          </div>
          <div className="assin-planos">
            {info.plans.map((p) => (
              <div key={p.id} className="assin-plano">
                <h4>{p.name}</h4>
                <p className="assin-preco">
                  {brl(intervalo === "ano" ? p.yearlyCents : p.monthlyCents)}
                  <span>/{intervalo === "ano" ? "ano" : "mês"}</span>
                </p>
                {intervalo === "ano" && (
                  <p className="cfg-muted">equivale a {brl(Math.round(p.yearlyCents / 12))}/mês, pago de uma vez</p>
                )}
                <p className="cfg-muted"><Check size={14} /> Até {p.professionals} profissionais</p>
                <button type="button" className="btn btn-primary" disabled={!info.enabled || busy !== null} onClick={() => void assinar(p.id)}>
                  {busy === p.id ? <Loader2 size={16} className="spin" /> : <CreditCard size={16} />}
                  {sub ? "Assinar" : `Começar ${info.trialDays} dias grátis`}
                </button>
              </div>
            ))}
          </div>
          <p className="cfg-muted">Hoje a clínica tem {info.professionals} profissional(is) cadastrado(s). O pagamento é feito no ambiente seguro do Stripe.</p>
        </>
      )}
    </div>
  );
};
