import { useState } from "react";
import { CalendarDays, Check, Clock3, LockKeyhole, MonitorPlay, ShieldCheck } from "lucide-react";
import type { Roteiro } from "./conteudo";

const horarios = [
  { texto: "09h00", estado: "Ocupado", icone: Clock3, dica: "Já existe uma consulta às 9h. Procure uma faixa livre." },
  { texto: "09h30", estado: "Livre", icone: Check, dica: "Isso! Às 9h30 há espaço para os 30 minutos da consulta." },
  { texto: "10h00", estado: "Bloqueado", icone: LockKeyhole, dica: "Esse horário está bloqueado. Escolha outra faixa." },
];
const ambientes = [
  { texto: "Painel da clínica", estado: "Conta real", icone: LockKeyhole, dica: "A conta real pode exibir dados de pacientes. Pare antes de compartilhar a tela." },
  { texto: "Demo HelpVitae", estado: "Exemplo", icone: ShieldCheck, dica: "Isso! Confirme a faixa de demonstração e use só exemplos fictícios." },
];

export function Exercicio({ roteiro }: { roteiro: Roteiro }) {
  const [escolha, selecionar] = useState<number | null>(null);
  const clinica = roteiro === "clinica";
  const itens = clinica ? horarios : ambientes;
  const Icone = clinica ? CalendarDays : MonitorPlay;
  return (
    <section className="guia-treino" aria-labelledby="desafio">
      <div>
        <span><Icone size={18} aria-hidden="true" /> Simulação</span>
        <h2 id="desafio">{clinica ? "Qual horário comporta uma consulta de 30 minutos?" : "Qual tela é segura para apresentar à clínica?"}</h2>
        <p aria-live="polite">{escolha === null
          ? "Escolha uma opção. Este exercício não altera o painel."
          : itens[escolha].dica}</p>
      </div>
      <div className="guia-amostra">
        <strong>{clinica ? "Agenda de exemplo" : "Escolha o ambiente"}</strong>
        {itens.map(({ texto, icone: Icon, estado }, index) => (
          <button type="button" key={texto} onClick={() => selecionar(index)}
            aria-pressed={escolha === index} data-certa={index === 1}>
            <b>{texto}</b><span><Icon size={14} aria-hidden="true" />{estado}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
