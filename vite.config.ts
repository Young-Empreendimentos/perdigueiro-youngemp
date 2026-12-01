import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import cesium from "vite-plugin-cesium";

// O plugin do Cesium põe em todo HTML o Cesium.js (5,7 MB) e a folha de estilo dele.
// A página do proprietário (p/index.html) não tem mapa 3D e é aberta pelo dono da gleba, muitas vezes no celular:
// dela essas duas linhas são tiradas. O index.html do app interno não é tocado.
function paginaDoProprietarioSemCesium(): Plugin {
  return {
    name: "pagina-do-proprietario-sem-cesium",
    enforce: "post",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.path.startsWith("/p/")) return html;
        return html
          .replace(/\s*<link rel="stylesheet" href="[^"]*cesium[^"]*"\s*\/?>/gi, "")
          .replace(/\s*<script src="[^"]*cesium[^"]*"><\/script>/gi, "");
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
    paginaDoProprietarioSemCesium(),
    mode === "development" && componentTagger()
  ].filter(Boolean),
  build: {
    rollupOptions: {
      // Duas páginas: o app interno e a página do proprietário (p/index.html), que não carrega o app interno.
      input: {
        main: path.resolve(__dirname, "index.html"),
        proprietario: path.resolve(__dirname, "p/index.html"),
      },
    },
  },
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
