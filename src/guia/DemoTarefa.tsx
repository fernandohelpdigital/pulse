import { useEffect, useRef, useState } from "react";
import {
  CalendarDays, Check, ChevronLeft, ChevronRight, ClipboardList, MousePointer2,
  Pause, Play, Presentation, RotateCcw, X,
} from "lucide-react";
import { cenasPorId } from "./cenas";
import "./demonstracao.css";

// Três focos de 3,6 s. A troca de valor acompanha o toque do cursor.
const toque = 1050;
const intervalo = 3600;
const fim = 3 * intervalo;
const preferencia = () => window.matchMedia("(prefers-reduced-motion: reduce)");

export function Simulacao({ tarefa, suspensa = false }: { tarefa: string; suspensa?: boolean }) {
  const [reduzido, reduzir] = useState(() => preferencia().matches);
  const [rodando, tocar] = useState(() => !reduzido && !document.hidden);
  const [tempo, mostrar] = useState(reduzido ? toque : 0);
  const relogio = useRef(tempo);
  const salto = useRef(0);
  const passo = Math.min(2, Math.floor(tempo / intervalo));
  const aplicou = tempo - passo * intervalo >= toque;
  const terminou = tempo >= fim;
  const cena = cenasPorId[tarefa];

  useEffect(() => {
    if (suspensa) tocar(false);
  }, [suspensa]);

  useEffect(() => {
    const media = preferencia();
    const ocultou = () => { if (document.hidden) tocar(false); };
    const mudou = () => {
      reduzir(media.matches);
      if (media.matches) {
        tocar(false);
        salto.current++;
        const atual = Math.min(2, Math.floor(relogio.current / intervalo));
        relogio.current = atual * intervalo + toque;
        mostrar(relogio.current);
      }
    };
    media.addEventListener("change", mudou);
    document.addEventListener("visibilitychange", ocultou);
    return () => {
      media.removeEventListener("change", mudou);
      document.removeEventListener("visibilitychange", ocultou);
    };
  }, []);

  useEffect(() => {
    if (!rodando) return;
    const versao = salto.current;
    const inicio = performance.now() - relogio.current;
    let timer: number;
    function avancar() {
      const t = Math.min(fim, performance.now() - inicio);
      relogio.current = t;
      mostrar(t);
      if (t === fim) { tocar(false); return; }
      const posicao = t % intervalo;
      timer = window.setTimeout(avancar, Math.ceil((posicao < toque ? toque : intervalo) - posicao));
    }
    avancar();
    return () => {
      window.clearTimeout(timer);
      if (salto.current === versao && relogio.current < fim) relogio.current = Math.min(fim, performance.now() - inicio);
    };
  }, [rodando]);

  if (!cena) return null;
  function ir(indice: number, repetir = false) {
    salto.current++;
    tocar(repetir && !reduzido);
    relogio.current = intervalo * indice + (repetir && !reduzido ? 0 : toque);
    mostrar(relogio.current);
  }
  const Icone = ["agenda", "agendamento"].includes(tarefa) ? CalendarDays : ClipboardList;
  return (
    <section className="simulacao" aria-label={"Simulação de " + cena.tela} data-ativa={rodando}>
      <div className="sim-topo">
        <Icone size={21} aria-hidden="true" /><strong>{cena.tela}</strong><small>Exemplo fictício</small>
      </div>
      <div className="sim-quadro"><ol>
        {cena.passos.map(([campo, antes, depois], i) => {
          const feito = i < passo || (i === passo && aplicou);
          return <li key={campo} aria-current={i === passo ? "step" : undefined} data-feito={feito}>
            <span>{feito ? <Check size={16} aria-hidden="true" /> : i + 1}</span>
            <strong>{campo}{feito && reduzido && <small className="sim-antes">{antes}</small>}</strong>
            <b key={String(feito)}>{feito ? depois : antes}</b>
          </li>;
        })}
        </ol>
        {!reduzido && <div className="sim-cursor" style={{ transform: "translateY(" + passo * 100 + "%)" }} aria-hidden="true">
          <MousePointer2 size={25} fill="currentColor" />
          {aplicou && <i key={passo} />}
        </div>}
      </div>
      <div className="sim-legenda" aria-live="polite" aria-atomic="true">
        <strong>{passo + 1}/3</strong><span>{cena.passos[passo][3]}</span>
      </div>
      <div className="sim-botoes">
        <button type="button" disabled={passo === 0} onClick={() => ir(passo - 1)} aria-label="Ação anterior"><ChevronLeft /></button>
        {!reduzido && <button type="button" className="sim-play" onClick={() => terminou ? ir(0, true) : tocar(!rodando)}>
          {terminou ? <><RotateCcw />Repetir</> : rodando ? <><Pause />Pausar</> : <><Play />Continuar</>}
        </button>}
        {reduzido && <button type="button" onClick={() => ir(0)}><RotateCcw />Reiniciar</button>}
        <button type="button" disabled={passo === 2} onClick={() => ir(passo + 1)} aria-label="Próxima ação"><ChevronRight /></button>
      </div>
    </section>
  );
}

export function DemoTarefa({ tarefa, comercial }: { tarefa: string; comercial: boolean }) {
  const [aberta, abrir] = useState(false);
  return <>
    <div className="sim-opcoes">
      <button type="button" aria-expanded={aberta} onClick={() => abrir(!aberta)}>
        {aberta ? <><X size={18} />Fechar demonstração</> : <><Play size={16} fill="currentColor" />Ver demonstração</>}
      </button>
      {comercial && <a href="/admin/guia/apresentacao" target="_blank" rel="noopener noreferrer">
        <Presentation size={19} />Apresentar à clínica <span>(nova aba)</span>
      </a>}
    </div>
    {aberta && <Simulacao tarefa={tarefa} />}
  </>;
}
