import { createRoot } from "react-dom/client";
import { ehRotaPublica } from "./painel-proprietario/rotas";

const raiz = document.getElementById("root")!;

// A página do proprietário (/p/<identificador>) é aberta pelo dono da gleba, muitas vezes no celular e sem login.
// Ela é carregada sozinha: não baixa o app interno, o cliente do Supabase nem os estilos do Perdigueiro.
// Todo o resto é o Perdigueiro de sempre, agora carregado como um bloco à parte (com o index.css dele).
if (ehRotaPublica(window.location.pathname)) {
  import("./painel-proprietario/cliente/entrada").then((m) => m.montar(raiz));
} else {
  Promise.all([import("./App.tsx"), import("./index.css")]).then(([{ default: App }]) => createRoot(raiz).render(<App />));
}
