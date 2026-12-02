/* Entrada da página do proprietário (o dono da gleba), pública e sem login: /p/?<identificador>.
   É carregada por p/index.html, um arquivo à parte do app interno, e não importa nada dele: nem o cliente do
   Supabase, nem as telas do Perdigueiro, nem o Tailwind. Recebe só o PacoteCliente, devolvido pelo servidor depois
   da senha. */
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { PacoteCliente } from "../proposta/tipos";
import { enderecoNoSiteDaProposta, identificadorDoEndereco } from "../rotas";
import { Pagina, type EdicaoDaPrevia } from "./Pagina";
import { Porta } from "./Porta";
import "./cliente.css";

const parte = identificadorDoEndereco(window.location.search, window.location.pathname);
// Link antigo, no endereço do sistema: leva ao site da proposta, que é o endereço que o proprietário deve ver.
const novo = enderecoNoSiteDaProposta(window.location.origin, parte, window.parent !== window);
if (novo) window.location.replace(novo);
/* Prévia: o painel abre esta página numa moldura e entrega o pacote por mensagem (mesma origem). Nada vai no endereço.
   Com `editavel`, a prévia deixa ocultar blocos e alterar textos, e avisa cada mudança ao painel, que é quem grava. */
const previa = parte === "_previa" && window.parent !== window;

const avisarPainel: EdicaoDaPrevia = {
  aoMudar: (mudanca) => window.parent.postMessage({ tipo: "previa-edicao", ...mudanca }, window.location.origin),
};

function Cliente() {
  const [pacote, setPacote] = useState<PacoteCliente | null>(null);
  const [editavel, setEditavel] = useState(false);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    if (!previa) return;
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.tipo !== "pacote-previa") return;
      setPacote(e.data.pacote as PacoteCliente);
      setEditavel(!!e.data.editavel);
      setVersao((k) => k + 1);
    };
    window.addEventListener("message", ouvir);
    window.parent.postMessage({ tipo: "previa-pronta" }, window.location.origin);
    return () => window.removeEventListener("message", ouvir);
  }, []);

  // Só em desenvolvimento: /p/?_exemplo mostra a página com a proposta fictícia, para conferir o visual sem servidor.
  useEffect(() => {
    if (import.meta.env.DEV && parte === "_exemplo") {
      Promise.all([import("../proposta/padrao"), import("../proposta/pacote")]).then(([padrao, pacotes]) =>
        setPacote(pacotes.montarPacote(padrao.propostaDeExemplo(), padrao.INSTITUCIONAL_PADRAO)));
    }
  }, []);

  if (previa && !pacote) return null;
  if (!pacote) return <Porta slug={parte.startsWith("_") ? null : parte || null} aoAbrir={setPacote} />;
  return <Pagina key={versao} pacote={pacote} previa={previa} edicao={previa && editavel ? avisarPainel : undefined} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Cliente />
  </StrictMode>,
);
