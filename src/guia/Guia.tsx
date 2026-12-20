import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, Check, ChevronDown,
  CircleCheck, CircleHelp, Hospital, Link2, ListOrdered, Search, X,
} from "lucide-react";
import { HelpDigitalSelo } from "../components/HelpDigitalSelo";
import { PulsoLogo } from "../components/PulsoLogo";
import { adminPathFor, navigate } from "../lib/router";
import { sectionAllowed, SPACES, type Access } from "../lib/spaces";
import { roteiros, type Roteiro } from "./conteudo";
import { DemoTarefa } from "./DemoTarefa";
import { Exercicio } from "./Exercicio";
import { corresponde, lerProgresso, localizar, paraEspaco } from "./progresso";
import "./guia.css";

type Props = {
  space: Access;
  scope: string;
  demo: boolean;
  visitor: boolean;
  theme: "light" | "dark";
};

const ancorar = (tipo: Roteiro, id: string) => "#" + tipo + "/" + id;

export default function Guia({ scope, space, demo, visitor, theme }: Props) {
  const trilhas = paraEspaco(roteiros, space);
  const chave = "helpvitae.guia.v1." + scope;
  const [dados, guardar] = useState(() => {
    let raw = null;
    try { raw = localStorage.getItem(chave); } catch { /* leitura em memória */ }
    const progresso = lerProgresso(raw, trilhas);
    const { roteiro, id } = localizar(location.hash, trilhas, progresso);
    progresso.ultimo = roteiro;
    progresso[roteiro].atual = id;
    return progresso;
  });
  const [gravou, sinalizar] = useState(true);
  const [busca, buscar] = useState("");
  const [menu, expandir] = useState(false);
  const [indisponivel, sinalizarLink] = useState(() => Boolean(location.hash && location.hash !== ancorar(dados.ultimo, dados[dados.ultimo].atual)));
  const [aviso, avisar] = useState("");
  const [celebrar, animar] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const tipo = dados.ultimo;
  const { atual, feitas } = dados[tipo];
  const itens = trilhas[tipo];
  const indice = itens.findIndex(item => item.id === atual);
  const licao = itens[indice];
  const concluida = feitas.includes(atual);
  const completo = feitas.length === itens.length;
  const proximas = itens.slice(indice + 1).concat(itens.slice(0, indice));
  const proxima = proximas.find(item => !feitas.includes(item.id)) ?? itens[indice + 1];
  const resultados = itens.filter(item => corresponde(item, busca));
  const turma = SPACES[space];
  const destino = tipo === "clinica" && licao.secao && sectionAllowed([space], licao.secao)
    ? adminPathFor(licao.secao) : null;
  const agenda = space === "profissional" ? "Minha agenda" : space === "enfermagem" ? "Agenda do dia" : "Agenda Blindada";
  const acesso = visitor ? "Modo visitante" : demo ? "Demonstração" : "Clínica real";

  useEffect(() => {
    const anterior = document.title;
    document.title = licao.titulo + " · Guia de uso · HelpVitae";
    return () => { document.title = anterior; };
  }, [licao.titulo]);

  useEffect(() => {
    try { localStorage.setItem(chave, JSON.stringify(dados)); sinalizar(true); }
    catch { sinalizar(false); }
  }, [chave, dados]);

  useEffect(() => {
    const abrir = () => {
      const hash = location.hash;
      const permitidas = paraEspaco(roteiros, space);
      const valido = (["clinica", "franqueado"] as const).some(r => permitidas[r].some(topico => ancorar(r, topico.id) === hash));
      sinalizarLink(Boolean(hash && !valido));
      guardar(estado => {
        const { roteiro, id } = localizar(hash, permitidas, estado);
        return { ...estado, ultimo: roteiro, [roteiro]: { ...estado[roteiro], atual: id } };
      });
      buscar("");
      expandir(false);
      animar(false);
      avisar("");
      requestAnimationFrame(() => {
        titulo.current?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      });
    };
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, [space]);

  useEffect(() => {
    if (!aviso) return;
    const timer = window.setTimeout(() => avisar(""), 3500);
    return () => window.clearTimeout(timer);
  }, [aviso]);

  const trocar = (roteiro: Roteiro, id: string) => {
    const hash = ancorar(roteiro, id);
    if (location.hash !== hash) {
      // Preserva a etapa anterior também na primeira entrada pelo menu.
      if (!location.hash) history.replaceState(history.state, "", ancorar(tipo, atual));
      location.hash = hash;
    } else {
      buscar(""); expandir(false);
      titulo.current?.focus();
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(location.origin + "/admin/guia" + ancorar(tipo, atual));
      avisar("Link da etapa copiado. É preciso entrar no painel para abrir.");
    } catch {
      sinalizarLink(false);
      history.replaceState(history.state, "", ancorar(tipo, atual));
      avisar("Copie o endereço desta etapa na barra do navegador.");
    }
  };
  const marcar = () => {
    const lista = concluida ? feitas.filter(id => id !== atual) : [...feitas, atual];
    guardar({ ...dados, [tipo]: { atual, feitas: lista } });
    animar(!concluida);
  };

  return (
    <div className="guia">
      <a className="guia-skip" href="#leitura" onClick={e => { e.preventDefault(); titulo.current?.focus(); }}>Pular para a etapa</a>
      <header className="guia-topo">
        <div>
          <div className="guia-marca"><PulsoLogo size={25} /><b>HelpVitae</b><span>Guia de uso</span></div>
          <button type="button" onClick={() => navigate(adminPathFor(turma.home))}>
            <ArrowLeft size={18} aria-hidden="true" /> Voltar ao painel
          </button>
        </div>
      </header>
      <div className="guia-layout">
        <aside aria-label="Roteiro de aprendizagem">
          <div className="guia-publicos" role="group" aria-label="Escolha seu roteiro">
            {(["clinica", "franqueado"] as const).map(key => {
              const Icone = key === "clinica" ? Hospital : BriefcaseBusiness;
              return <button type="button" key={key} aria-pressed={tipo === key}
                onClick={() => trocar(key, dados[key].atual)}>
                <Icone size={17} aria-hidden="true" />{key === "clinica" ? "Clínica" : "Franqueado"}
              </button>;
            })}
          </div>
          <div className="guia-andamento">
            <div><b>{tipo === "clinica" ? turma.label : "Implantação"}</b>
              <span aria-live="polite">{feitas.length} de {itens.length} concluídas</span>
            </div>
            <progress value={feitas.length} max={itens.length} aria-label="Progresso no roteiro" />
          </div>
          <button type="button" className="guia-indice" aria-expanded={menu} aria-controls="guia-lista" onClick={() => expandir(!menu)}>
            <ListOrdered size={19} aria-hidden="true" />Etapas e busca<ChevronDown size={18} aria-hidden="true"/>
          </button>
          <nav id="guia-lista" className={menu ? "aberto" : ""} aria-label="Etapas do roteiro">
            <div className="guia-busca">
              <Search size={18} aria-hidden="true" />
              <input type="text" aria-label="Buscar neste roteiro" placeholder="Buscar neste roteiro…" value={busca}
                onChange={e => buscar(e.target.value)} onKeyDown={e => {
                  if (e.key === "Escape") buscar("");
                  if (e.key === "Enter" && resultados.length === 1) trocar(tipo, resultados[0].id);
                }} />
              {busca && <button type="button" onClick={e => { e.currentTarget.parentElement?.querySelector("input")?.focus(); buscar(""); }} aria-label="Limpar busca"><X size={17} /></button>}
            </div>
            <div role="status" className="guia-vazio">{!resultados.length && "Nenhuma etapa encontrada. Tente outra palavra ou limpe a busca."}</div>
            <ol>{resultados.map(item => (
              <li key={item.id}>
                <a href={ancorar(tipo, item.id)} aria-current={atual === item.id ? "step" : undefined}
                  onClick={event => {
                    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                    event.preventDefault(); trocar(tipo, item.id);
                  }}>
                  {feitas.includes(item.id)
                    ? <span className="guia-feita" role="img" aria-label="Concluída"><Check size={15} aria-hidden="true" /></span>
                    : <span>{itens.indexOf(item) + 1}</span>}
                  {item.titulo}
                </a>
              </li>
            ))}</ol>
          </nav>
          <p className="guia-local" data-salvo={gravou} role="status">{gravou ? "Progresso salvo neste navegador." : "Armazenamento indisponível. O progresso vale enquanto o guia estiver aberto."}</p>
        </aside>
        <main id="leitura">
          <div className="guia-contexto">
            <span><BookOpen size={16} aria-hidden="true" />Etapa {indice + 1} de {itens.length}</span>
            <span className="guia-sessao">{acesso}</span>
            <button type="button" className="guia-copiar" onClick={copiar} aria-label="Copiar link desta etapa" title="Copiar link desta etapa">
              <Link2 size={18} aria-hidden="true" /><span>Copiar link</span>
            </button>
          </div>
          <div role="status" className="guia-aviso">{aviso}</div>
          {indisponivel && <p className="guia-cuidado" role="status">Essa etapa não está disponível aqui. Confira o link e o espaço selecionado no painel ou peça ajuda à gestão.</p>}
          <h1 ref={titulo} tabIndex={-1}>{licao.titulo}</h1>
          <p className="guia-resumo">{licao.resumo}</p>
          {tipo === "franqueado" && (!demo || visitor) && <p className="guia-cuidado">Você está fora da demonstração. Não compartilhe este painel com a clínica.</p>}
          <div key={tipo + atual}>
            <DemoTarefa tarefa={atual} comercial={tipo === "franqueado" && demo && !visitor} />
            {indice === 0 && <Exercicio roteiro={tipo} />}
            <section className="guia-passos">
              <h2>{tipo === "clinica" ? "No painel" : "Na prática"}</h2>
              <ol>{licao.passos.map((passo, i) => <li key={passo}><b aria-hidden="true">{i + 1}</b><span>{passo}</span></li>)}</ol>
              {destino && <a href={destino} onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                navigate(destino);
              }}>{licao.secao === "agenda" ? "Abrir " + agenda : licao.acao} <ArrowUpRight size={17} aria-hidden="true" /></a>}
            </section>
            <div className="guia-resultado"><CircleCheck size={21} aria-hidden="true" /><div><h2>Como conferir</h2><p>{licao.resultado}</p></div></div>
            <details><summary><CircleHelp size={20} aria-hidden="true" />{licao.duvida}<ChevronDown size={18} aria-hidden="true" /></summary>
              <p>{licao.resposta}</p>
            </details>
          </div>
          <div className="guia-acoes">
            <button className={concluida ? "guia-rever" : "guia-principal"} type="button" onClick={marcar}>
              <Check size={18} aria-hidden="true"/>{concluida ? "Desmarcar etapa" : "Concluir etapa"}
            </button>
            {proxima && <button type="button" className={concluida ? "guia-principal" : ""} onClick={() => trocar(tipo, proxima.id)}>
              {itens.indexOf(proxima) < indice ? "Etapa pendente" : "Próxima etapa"}<ArrowRight size={18} aria-hidden="true" />
            </button>}
          </div>
          <div className="guia-check" role="status">{concluida && <>
            <span className={celebrar ? "guia-animar" : ""} aria-hidden="true"><svg viewBox="0 0 32 32" width="28" height="28"><path d="M8 16.5l5 5L24 10" pathLength="100" /></svg></span>
            {completo ? "Roteiro concluído! Você pode rever as etapas quando precisar." : "Etapa concluída. O painel não foi alterado."}
          </>}</div>
          <footer><HelpDigitalSelo variante={theme === "dark" ? "branca" : "escura"} /></footer>
        </main>
      </div>
    </div>
  );
}
