import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Maximize, Minimize, RotateCcw, X } from "lucide-react";
import { PulsoLogo } from "../components/PulsoLogo";
import { api } from "../lib/api";
import { readVerComo } from "../lib/ver-como";
import { apresentacao } from "./cenas";
import { Simulacao } from "./DemoTarefa";
import "./apresentacao.css";

type Estado = "aguarde" | "revalidando" | "negado" | "aberto" | "encerrado";

// A aba compartilhada não monta o painel, não lê o progresso nem usa dados da conta nas cenas.
export default function Apresentacao() {
  const [estado, mudar] = useState<Estado>("aguarde");
  const [indice, definirIndice] = useState(0);
  const [cheia, ampliar] = useState(false);
  const [erro, avisar] = useState("");
  const cena = apresentacao[indice];
  const total = apresentacao.length;

  const pendente = useRef<AbortController | null>(null);
  const validar = useCallback(async (proximo?: number) => {
    pendente.current?.abort();
    const pedido = new AbortController();
    pendente.current = pedido;
    const limite = window.setTimeout(() => pedido.abort(), 10000);
    const resposta = await api.auth.apresentacao(pedido.signal).catch(() => null);
    window.clearTimeout(limite);
    if (pendente.current !== pedido) return;
    pendente.current = null;
    if (pedido.signal.aborted || resposta?.permitida !== true || readVerComo()) {
      mudar("negado");
      return;
    }
    if (proximo !== undefined) definirIndice(proximo);
    mudar("aberto");
  }, []);

  const sair = useCallback(() => {
    pendente.current?.abort();
    pendente.current = null;
    mudar("encerrado");
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, []);

  const encerrado = estado === "encerrado";
  useEffect(() => {
    document.title = "HelpVitae · Apresentação";
    if (encerrado) return;
    // A troca de aba pode disparar visibilitychange e focus em sequência.
    // O palco fica oculto e pausado até a nova confirmação do servidor.
    let retorno: number;
    const revalidar = () => {
      pendente.current?.abort();
      pendente.current = null;
      window.clearTimeout(retorno);
      mudar(atual => atual === "aberto" || atual === "revalidando" ? "revalidando" : "aguarde");
      if (!document.hidden) retorno = window.setTimeout(() => void validar(), 50);
    };
    const restaurar = (evento: PageTransitionEvent) => { if (evento.persisted) revalidar(); };
    const tela = () => ampliar(Boolean(document.fullscreenElement));
    if (!document.hidden) void validar();
    document.addEventListener("visibilitychange", revalidar);
    window.addEventListener("focus", revalidar);
    window.addEventListener("pageshow", restaurar);
    document.addEventListener("fullscreenchange", tela);
    return () => {
      window.clearTimeout(retorno);
      pendente.current?.abort();
      pendente.current = null;
      document.removeEventListener("visibilitychange", revalidar);
      window.removeEventListener("focus", revalidar);
      window.removeEventListener("pageshow", restaurar);
      document.removeEventListener("fullscreenchange", tela);
    };
  }, [encerrado, validar]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [indice]);

  useEffect(() => {
    if (estado !== "aberto" && estado !== "revalidando") return;
    function tecla(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "Escape") sair();
      if (estado !== "aberto" || event.repeat || pendente.current) return;
      if (event.key === "ArrowLeft" && indice > 0) void validar(indice - 1);
      if (event.key === "ArrowRight" && indice < total) void validar(indice + 1);
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [estado, sair, total, indice, validar]);

  async function telaCheia() {
    avisar("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { avisar("Tela cheia indisponível neste navegador."); }
  }

  const suspensa = estado === "revalidando";
  return <main className="mostra">
    <div className="mostra-topo">
      <strong><PulsoLogo size={24} />HelpVitae</strong>
      {suspensa && <span role="status">Verificando sessão…</span>}
      {estado === "aberto" && <>
        {document.fullscreenEnabled && <button type="button" onClick={telaCheia} aria-label={cheia ? "Sair da tela cheia" : "Tela cheia"}>
          {cheia ? <Minimize /> : <Maximize />}
        </button>}
        <button type="button" onClick={sair}><X />Encerrar</button>
      </>}
    </div>
    {erro && <span role="status">{erro}</span>}
    {estado === "aberto" || suspensa ? <>
      <div className="mostra-palco" style={{ visibility: suspensa ? "hidden" : "visible" }}>
        <div key={indice} className="mostra-texto" aria-live="polite">
          <small>{cena ? "A jornada de Ana" : "Sua rotina"} &nbsp; / &nbsp; {indice + 1} de {total + 1}</small>
          <h1>{cena ? cena[1] : "Qual etapa faria mais diferença na sua clínica?"}</h1>
          <p>{cena ? cena[2] : "Escolha uma tarefa para a equipe testar na demonstração. Vamos combinar quem participa e quando conferir o resultado."}</p>
        </div>
        {cena ? <Simulacao key={cena[0]} tarefa={cena[0]} suspensa={suspensa} /> :
          <div className="mostra-escolha">
            {apresentacao.map(([id, pergunta], i) =>
              <button type="button" key={id} onClick={() => void validar(i)}>{pergunta}<ArrowRight /></button>)}
          </div>}
      </div>
      <div className="mostra-rodape" style={{ visibility: suspensa ? "hidden" : "visible" }}>
        <img src="/helpdigital-logo-branca.png" alt="HelpDigital" />
        <button type="button" disabled={!indice} onClick={() => void validar(indice - 1)}><ArrowLeft />Voltar</button>
        <button type="button" className="mostra-avancar" onClick={() => void validar(cena ? indice + 1 : 0)}>
          {cena ? <>Avançar<ArrowRight /></> : <><RotateCcw />Recomeçar</>}
        </button>
      </div>
    </> : <>
      <h1 role="status">{estado === "aguarde" ? "Verificando sessão…" : estado === "negado" ?
        "Abra a apresentação a partir de uma sessão de demonstração ativa." :
        "Apresentação encerrada. Você pode parar de compartilhar esta aba."}</h1>
      <div className="mostra-rodape"><img src="/helpdigital-logo-branca.png" alt="HelpDigital" /></div>
    </>}
  </main>;
}
