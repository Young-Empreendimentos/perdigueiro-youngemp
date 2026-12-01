/* Peças de interface da página do proprietário. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Faixa } from "../proposta/tipos";

export function Logo({ className = "" }: { className?: string }) {
  return <span className={"logo " + className} role="img" aria-label="Young Empreendimentos" />;
}

export function Secao({ id, numero, titulo, resumo, children }: { id: string; numero: string; titulo: string; resumo?: string; children: ReactNode }) {
  return (
    <section id={id} className="secao" aria-labelledby={id + "-t"}>
      <header className="secao-cab">
        <span className="secao-num">{numero}</span>
        <h2 id={id + "-t"}>{titulo}</h2>
        {resumo && <p className="secao-resumo">{resumo}</p>}
      </header>
      {children}
    </section>
  );
}

export function Numero({ rotulo, valor, nota, destaque }: { rotulo: string; valor: string; nota?: string; destaque?: boolean }) {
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

export function Segmentado<T extends string>({ opcoes, valor, onChange, rotulo }: { opcoes: { id: T; nome: string }[]; valor: T; onChange: (v: T) => void; rotulo: string }) {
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
  onChange: (v: number) => void; ajuda?: string;
}) {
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
        <p className="regua-fixa">Valor definido na proposta.</p>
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
            <span className="regua-ref-rotulo">Referência: {pe(faixa.ref)}</span>
            <span>{pe(faixa.max)}</span>
          </div>
        </>
      )}
      {ajuda && <p className="regua-ajuda">{ajuda}</p>}
    </div>
  );
}

/* Largura do elemento, para desenhar gráficos na medida real da tela. */
export function useLargura<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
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
