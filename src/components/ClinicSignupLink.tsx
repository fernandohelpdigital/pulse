import React, { useRef, useState } from "react";
import { Building2, Check, Copy } from "lucide-react";
import "../styles/clinic-signup.css";

export function ClinicSignupLink() {
  const [plan, setPlan] = useState("profissional");
  const [interval, setInterval] = useState("mes");
  const [referral, setReferral] = useState("");
  const [feedback, setFeedback] = useState<"copied" | "manual" | null>(null);
  const linkField = useRef<HTMLInputElement>(null);
  // A agência pode usar o mesmo convite da unidade sem digitar uma sigla.
  let code = "";
  if (referral) {
    try {
      const invite = new URL(referral);
      const refs = invite.searchParams.getAll("ref");
      if (invite.origin === window.location.origin && invite.pathname === "/planos" &&
          refs.length === 1 && /^hv_[A-Za-z0-9_-]{43}$/.test(refs[0])) code = refs[0];
    } catch { /* o campo exibe a orientação abaixo */ }
  }
  const valid = !referral || Boolean(code);
  const url = new URL("/planos", window.location.origin);
  url.searchParams.set("assinar", plan);
  url.searchParams.set("intervalo", interval);
  if (code) url.searchParams.set("ref", code);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url.href);
      if (linkField.current?.value === url.href) setFeedback("copied");
    } catch {
      linkField.current?.select();
      setFeedback("manual");
    }
  }

  return (
    <section className="panel clinic-signup" aria-labelledby="signup-title" onChange={() => setFeedback(null)}>
      <h2 id="signup-title"><Building2 size={20} aria-hidden="true" /> Cadastrar nova clínica</h2>
      <p>Envie o link ao proprietário. Ele informa os dados da clínica, cria a própria senha e confirma a assinatura.</p>
      <div className="signup-options">
        <label>Plano
          <select className="input" value={plan} onChange={e => setPlan(e.target.value)}>
            <option value="essencial">Essencial · até 2 profissionais</option>
            <option value="profissional">Profissional · até 5 profissionais</option>
            <option value="clinica">Clínica+ · até 10 profissionais</option>
          </select>
        </label>
        <label>Pagamento
          <select className="input" value={interval} onChange={e => setInterval(e.target.value)}>
            <option value="mes">Mensal</option>
            <option value="ano">Anual · 40% de desconto</option>
          </select>
        </label>
        <label>Convite do CAF (opcional)
          <input className="input" value={referral} placeholder="Cole o link da unidade" maxLength={512}
            autoComplete="off" spellCheck={false} aria-invalid={!valid} aria-describedby="ref-help"
            onChange={e => setReferral(e.target.value.trim())} />
        </label>
      </div>
      <p id="ref-help" role="status">{!valid && "Cole o link completo de planos enviado pelo CAF ou deixe em branco para venda direta."}</p>
      <div className="signup-copy">
        <input className="input" ref={linkField} readOnly aria-label="Link de cadastro" value={valid ? url.href : ""} onFocus={e => e.target.select()} />
        <button className="btn btn-primary" type="button" disabled={!valid} onClick={copyLink}>
          {feedback === "copied" ? <Check size={16} /> : <Copy size={16} />}
          {feedback === "copied" ? "Link copiado" : "Copiar link"}
        </button>
      </div>
      <p role="status">{feedback === "manual" ? "Selecione e copie o link acima." : feedback === "copied"
        ? "Link pronto para enviar ao proprietário." : "A clínica só será criada quando o proprietário concluir o cadastro."}</p>
    </section>
  );
}
