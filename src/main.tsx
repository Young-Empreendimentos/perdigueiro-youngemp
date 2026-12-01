import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { enderecoCorrigido } from "./painel-proprietario/rotas";

// A página do proprietário é outro arquivo (p/index.html, endereço /p/?<identificador>) e não passa por aqui.
// Se alguém chegar com /p/<identificador>, sem o "?", é levado ao endereço certo em vez de ver o app interno.
const corrigido = enderecoCorrigido(window.location.pathname);
if (corrigido) window.location.replace(corrigido);
else createRoot(document.getElementById("root")!).render(<App />);
