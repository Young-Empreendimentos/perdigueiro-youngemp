/* Peças de interface da página do proprietário. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { Faixa } from "../proposta/tipos";
import { T, useEdicao, useTexto } from "./edicao";

export function Logo({ className = "" }: { className?: string }) {
  return <span className={"logo " + className} role="img" aria-label="Young Empreendimentos" />;
}

/* Seção da página. O título e o resumo são textos editáveis (chaves "<id>.titulo" e "<id>.resumo").
   Seção oculta não aparece para o proprietário; na prévia com edição, aparece recolhida, com o botão de mostrar. */
export function Secao({ id, numero, comResumo = true, children }: { id: string; numero: string; comResumo?: boolean; children: ReactNode }) {
  const e = useEdicao();
  const oculta = e.ocultas.includes(id);
  if (oculta && !e.ativa) return null;
  return (
    <section id={id} className={"secao" + (oculta ? " secao-oculta" : "")} aria-labelledby={id + "-t"}>
      <header className="secao-cab">
        <span className="secao-num">{numero}</span>
        <T k={id + ".titulo"} como="h2" />
        {comResumo && !oculta && <T k={id + ".resumo"} como="p" className="secao-resumo" />}
        {e.ativa && (
          <button type="button" className="secao-olho" onClick={() => e.alternar(id)} aria-pressed={oculta}>
            {oculta ? <><Eye size={15} aria-hidden="true" /> Mostrar a seção</> : <><EyeOff size={15} aria-hidden="true" /> Ocultar a seção inteira</>}
          </button>
        )}
      </header>
      {oculta ? <p className="bloco-oculto-nota">Seção oculta: o proprietário não vê nada daqui.</p> : children}
    </section>
  );
}

export function Numero({ rotulo, valor, nota, destaque }: { rotulo: ReactNode; valor: string; nota?: ReactNode; destaque?: boolean }) {
  return (
    <div className={"numero" + (destaque ? " destaque" : "")}>
      <span className="numero-rotulo">{rotulo}</span>
      <strong className="numero-valor">{valor}</strong>
      {nota && <span className="numero-nota">{nota}</span>}
    </div>
  );
}

export function Aviso({ children, tom = "neutro" }: { children: ReactNode; tom?: "neutro" | "simulacao" }) {
  return <p className={"aviso " + tom}>{children}</p>;
}

export function Segmentado<V extends string>({ opcoes, valor, onChange, rotulo }: { opcoes: { id: V; nome: string }[]; valor: V; onChange: (v: V) => void; rotulo: string }) {
  return (
    <div className="segmentado" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === valor} className={o.id === valor ? "ativo" : ""} onClick={() => onChange(o.id)}>
          {o.nome}
        </button>
      ))}
    </div>
  );
}

/* Régua limitada à faixa definida pela Young, com a marca do valor de referência. */
export function Regua({ rotulo, valor, faixa, passo, formato, formatoPe, onChange, ajuda }: {
  rotulo: string; valor: number; faixa: Faixa; passo: number; formato: (v: number) => string; formatoPe?: (v: number) => string;
  onChange: (v: number) => void; ajuda?: ReactNode;
}) {
  const tx = useTexto();
  const pe = formatoPe ?? formato;
  const fixa = !(faixa.max > faixa.min);
  const pos = fixa ? 0.5 : (faixa.ref - faixa.min) / (faixa.max - faixa.min);
  const fora = valor !== faixa.ref;
  const mudar = (bruto: number) => {
    // perto da referência, encaixa nela: o proprietário consegue voltar ao padrão arrastando
    // (menos de meio passo: o ponto vizinho do outro lado nunca encaixa, então o teclado não fica preso)
    const v = Math.abs(bruto - faixa.ref) < passo * 0.5 ? faixa.ref : Math.min(faixa.max, Math.max(faixa.min, bruto));
    onChange(v);
  };
  return (
    <div className={"regua" + (fora ? " fora" : "")}>
      <div className="regua-topo">
        <label>{rotulo}</label>
        <output>{formato(valor)}</output>
      </div>
      {fixa ? (
        <T k="regua.fixa" como="p" className="regua-fixa" />
      ) : (
        <>
          <div className="regua-trilho">
            <input
              type="range" min={faixa.min} max={faixa.max} step={passo} value={valor} aria-label={rotulo}
              aria-valuetext={formato(valor)}
              onChange={(e) => mudar(Math.round(Number(e.target.value) * 1e6) / 1e6)}
            />
            <span className="regua-ref" style={{ left: `calc(${pos * 100}% + ${(0.5 - pos) * 28}px)` }} aria-hidden="true" />
          </div>
          <div className="regua-pes">
            <span>{pe(faixa.min)}</span>
            <span className="regua-ref-rotulo">{tx("regua.referencia", { valor: pe(faixa.ref) })}</span>
            <span>{pe(faixa.max)}</span>
          </div>
        </>
      )}
      {ajuda && <p className="regua-ajuda">{ajuda}</p>}
    </div>
  );
}

/* Largura do elemento, para desenhar gráficos na medida real da tela. */
export function useLargura<E extends HTMLElement>(): [React.RefObject<E>, number] {
  const ref = useRef<E>(null);
  const [l, setL] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setL(el.clientWidth);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, l];
}
