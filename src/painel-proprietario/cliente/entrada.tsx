/* Entrada da página do proprietário (o dono da gleba), pública e sem login: /p/<identificador>.
   É montada por src/main.tsx no lugar do app interno, e não importa nada dele: nem o cliente do Supabase, nem as
   telas do Perdigueiro, nem o Tailwind. Recebe só o PacoteCliente, devolvido pelo servidor depois da senha. */
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { PacoteCliente } from "../proposta/tipos";
import { PREFIXO_PUBLICO } from "../rotas";
import { Pagina } from "./Pagina";
import { Porta } from "./Porta";
import "./cliente.css";

const parte = decodeURIComponent(window.location.pathname.slice(PREFIXO_PUBLICO.length).replace(/\/+$/, ""));
/* Prévia: o painel abre esta página numa moldura e entrega o pacote por mensagem (mesma origem). Nada vai no endereço. */
const previa = parte === "_previa" && window.parent !== window;

function Cliente() {
  const [pacote, setPacote] = useState<PacoteCliente | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    if (!previa) return;
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.tipo !== "pacote-previa") return;
      setPacote(e.data.pacote as PacoteCliente);
      setVersao((k) => k + 1);
    };
    window.addEventListener("message", ouvir);
    window.parent.postMessage({ tipo: "previa-pronta" }, window.location.origin);
    return () => window.removeEventListener("message", ouvir);
  }, []);

  // Só em desenvolvimento: /p/_exemplo mostra a página com a proposta fictícia, para conferir o visual sem servidor.
  useEffect(() => {
    if (import.meta.env.DEV && parte === "_exemplo") {
      Promise.all([import("../proposta/padrao"), import("../proposta/pacote")]).then(([padrao, pacotes]) =>
        setPacote(pacotes.montarPacote(padrao.propostaDeExemplo(), padrao.INSTITUCIONAL_PADRAO)));
    }
  }, []);

  if (previa && !pacote) return null;
  if (!pacote) return <Porta slug={parte.startsWith("_") ? null : parte || null} aoAbrir={setPacote} />;
  return <Pagina key={versao} pacote={pacote} previa={previa} />;
}

export function montar(raiz: HTMLElement) {
  document.title = "Proposta | Young Empreendimentos";
  const robos = document.createElement("meta");
  robos.name = "robots";
  robos.content = "noindex, nofollow";
  document.head.appendChild(robos);
  document.documentElement.lang = "pt-BR";
  createRoot(raiz).render(
    <StrictMode>
      <Cliente />
    </StrictMode>,
  );
}
