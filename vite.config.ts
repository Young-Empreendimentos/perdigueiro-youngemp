import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import cesium from "vite-plugin-cesium";

// O plugin do Cesium põe no index.html, para toda página, o Cesium.js (5,7 MB) e a folha de estilo dele.
// A página do proprietário (/p/<identificador>, ver src/main.tsx) não tem mapa 3D e é aberta pelo dono da gleba,
// muitas vezes no celular: para ela esses dois arquivos deixam de ser pedidos.
// No app interno nada muda: continuam carregados antes do resto, na mesma ordem (document.write mantém o bloqueio).
function cesiumForaDaPaginaDoProprietario(): Plugin {
  return {
    name: "cesium-fora-da-pagina-do-proprietario",
    enforce: "post",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const folha = /<link rel="stylesheet" href="([^"]*cesium[^"]*widgets\.css)"\s*\/?>/i;
        const programa = /<script src="([^"]*cesium[^"]*Cesium\.js)"><\/script>/i;
        const f = html.match(folha);
        const p = html.match(programa);
        if (!f || !p) return html; // o plugin do Cesium mudou o que injeta: deixa como veio
        const carregador =
          `<script>if(!location.pathname.startsWith("/p/")){document.write('<link rel="stylesheet" href="${f[1]}">` +
          `<script src="${p[1]}"><\\/script>')}</script>`;
        return html.replace(folha, "").replace(programa, carregador);
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    cesium(),
    cesiumForaDaPaginaDoProprietario(),
    mode === "development" && componentTagger()
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  define: {
    // Cesium base URL configuration
    CESIUM_BASE_URL: JSON.stringify("/cesium"),
  },
}));
