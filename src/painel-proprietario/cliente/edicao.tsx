/* Textos editáveis e blocos que ligam e desligam, na página do proprietário.

   Para o proprietário, isto só escolhe o que aparece: texto alterado ou padrão, bloco visível ou não.
   Na prévia aberta dentro do painel (edição ativa), cada bloco ganha uma barra "Ocultar/Mostrar" e cada texto pode
   ser alterado com um clique. As mudanças são avisadas ao painel, que grava; a página não grava nada. */
import { createContext, useContext, useState, type ElementType, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { rotuloDoBloco } from "../proposta/blocos";
import { molde, preencher, TAMANHO_MAXIMO } from "../proposta/textos";

export interface Edicao {
  ativa: boolean;                               // prévia do painel, com edição liberada
  ocultas: string[];
  alternar: (id: string) => void;
  textos: Record<string, string>;               // textos alterados (padrão da Young + desta proposta)
  mudarTexto: (chave: string, valor: string) => void;
  vars: Record<string, string | number>;        // variáveis gerais da proposta: {permuta}, {cidade}…
}

export const EdicaoCtx = createContext<Edicao>({ ativa: false, ocultas: [], alternar: () => {}, textos: {}, mudarTexto: () => {}, vars: {} });
export const useEdicao = () => useContext(EdicaoCtx);

/* O texto pronto para exibir: molde (alterado ou padrão) com as variáveis trocadas. */
export function useTexto() {
  const e = useEdicao();
  return (chave: string, vars?: Record<string, string | number>) => preencher(molde(e.textos, chave), { ...e.vars, ...vars });
}

/* Um texto da página. Na edição: clique para alterar; ao clicar aparece o molde, com as variáveis entre chaves. */
export function T({ k, v, como: Tag = "span", className }: { k: string; v?: Record<string, string | number>; como?: ElementType; className?: string }) {
  const e = useEdicao();
  const [volta, setVolta] = useState(0); // remonta o elemento depois de editar, para o texto voltar com as variáveis trocadas
  const pronto = preencher(molde(e.textos, k), { ...e.vars, ...v });
  if (!e.ativa) return <Tag className={className}>{pronto}</Tag>;
  return (
    <Tag
      key={volta}
      className={(className ? className + " " : "") + "texto-editavel"}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      title="Clique para alterar este texto. O que está entre chaves é trocado pelo valor da proposta."
      onFocus={(ev: React.FocusEvent<HTMLElement>) => { ev.currentTarget.textContent = molde(e.textos, k); }}
      onBlur={(ev: React.FocusEvent<HTMLElement>) => {
        const novo = (ev.currentTarget.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, TAMANHO_MAXIMO);
        if (novo && novo !== molde(e.textos, k)) e.mudarTexto(k, novo);
        setVolta((n) => n + 1);
      }}
      onKeyDown={(ev: React.KeyboardEvent<HTMLElement>) => {
        if (ev.key === "Enter") { ev.preventDefault(); ev.currentTarget.blur(); }
        if (ev.key === "Escape") { ev.currentTarget.textContent = molde(e.textos, k); ev.currentTarget.blur(); }
      }}
      onPaste={(ev: React.ClipboardEvent<HTMLElement>) => {
        ev.preventDefault();
        document.execCommand("insertText", false, ev.clipboardData.getData("text/plain").replace(/\s+/g, " "));
      }}
    >
      {pronto}
    </Tag>
  );
}

/* Um bloco que pode ser ocultado. Fora da edição, bloco oculto simplesmente não existe na página. */
export function Bloco({ id, children, className = "", como: Tag = "div" }: { id: string; children: ReactNode; className?: string; como?: ElementType }) {
  const e = useEdicao();
  const oculto = e.ocultas.includes(id);
  if (!e.ativa) return oculto ? null : <Tag className={className}>{children}</Tag>;
  return (
    <Tag className={(oculto ? "bloco-oculto" : className) + " bloco-editavel"} data-bloco={id}>
      <span className="bloco-barra" contentEditable={false}>
        <b>{rotuloDoBloco(id)}</b>
        <button type="button" onClick={() => e.alternar(id)} aria-pressed={oculto}>
          {oculto ? <><Eye size={14} aria-hidden="true" /> Mostrar</> : <><EyeOff size={14} aria-hidden="true" /> Ocultar</>}
        </button>
      </span>
      {oculto ? <p className="bloco-oculto-nota">Oculto: o proprietário não vê este bloco.</p> : children}
    </Tag>
  );
}
