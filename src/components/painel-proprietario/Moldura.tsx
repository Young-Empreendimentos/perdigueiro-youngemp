/* Prévia: a própria página do proprietário, numa moldura, recebendo o pacote por mensagem (mesma origem).
   Com `editavel`, a página deixa ocultar e mostrar blocos e alterar textos com um clique; cada mudança volta por
   mensagem (`aoEditar`) e quem usa a moldura decide onde gravar: na proposta (painel) ou no padrão da Young. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Monitor, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { limparOcultas } from "@/painel-proprietario/proposta/blocos";
import { TAMANHO_MAXIMO, textoPadrao } from "@/painel-proprietario/proposta/textos";
import type { PacoteCliente } from "@/painel-proprietario/proposta/tipos";
import { ROTA_PREVIA } from "@/painel-proprietario/rotas";

export interface EdicaoNaPrevia { ocultas?: string[]; texto?: { chave: string; valor: string } }

export function Moldura({ pacote, editavel, aoEditar, children }: {
  pacote: PacoteCliente; editavel: boolean; aoEditar?: (m: EdicaoNaPrevia) => void; children?: ReactNode;
}) {
  const moldura = useRef<HTMLIFrameElement>(null);
  const [celular, setCelular] = useState(true);
  const atual = useRef({ pacote, editavel, aoEditar });
  atual.current = { pacote, editavel, aoEditar };
  const pronta = useRef(false);
  const enviar = () => moldura.current?.contentWindow?.postMessage({ tipo: "pacote-previa", pacote: atual.current.pacote, editavel: atual.current.editavel }, window.location.origin);

  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== moldura.current?.contentWindow) return;
      if (e.data?.tipo === "previa-pronta") { pronta.current = true; enviar(); return; }
      if (e.data?.tipo !== "previa-edicao" || !atual.current.editavel) return;
      // Só passa o que é conhecido: identificadores de bloco e chaves de texto que existem, com o tamanho limitado.
      const m: EdicaoNaPrevia = {};
      if (Array.isArray(e.data.ocultas)) m.ocultas = limparOcultas(e.data.ocultas);
      const t = e.data.texto;
      if (t && typeof t.chave === "string" && typeof t.valor === "string" && textoPadrao(t.chave)) {
        m.texto = { chave: t.chave, valor: t.valor.replace(/\s+/g, " ").trim().slice(0, TAMANHO_MAXIMO) };
      }
      if (m.ocultas || m.texto) atual.current.aoEditar?.(m);
    };
    window.addEventListener("message", ouvir);
    return () => window.removeEventListener("message", ouvir);
  }, []);
  // Trocar de modo reenvia o pacote (com ou sem os blocos ocultos). Edição feita dentro da prévia não reenvia nada:
  // a moldura já se atualizou sozinha.
  useEffect(() => { if (pronta.current) enviar(); }, [editavel]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant={celular ? "default" : "outline"} onClick={() => setCelular(true)}><Smartphone className="mr-1 h-4 w-4" />Celular</Button>
        <Button type="button" size="sm" variant={!celular ? "default" : "outline"} onClick={() => setCelular(false)}><Monitor className="mr-1 h-4 w-4" />Computador</Button>
        {children}
      </div>
      <iframe
        ref={moldura} title="Prévia da página do proprietário" src={ROTA_PREVIA}
        className={cn("block h-[calc(100vh-16rem)] min-h-[520px] bg-white", celular ? "mx-auto w-[390px] max-w-full rounded-3xl border-[6px] border-foreground" : "w-full rounded-lg border")}
      />
    </div>
  );
}
