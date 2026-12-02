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

// A proposta enviada ao proprietário abre em proposta.youngempreendimentos.com.br, que é outro site (repositório
// Young-Empreendimentos/proposta): uma página fixa, que carrega o programa daqui. Como o nome dos arquivos do
// programa muda a cada build, este plugin gera um arquivo de nome fixo, p/carregar.js, que sabe quais são os
// arquivos da vez: carrega as folhas de estilo e, depois, o programa da página do proprietário.
// Ver proposta-site/LEIA-ME.md.
function carregadorDaProposta(): Plugin {
  return {
    name: "carregador-da-proposta",
    apply: "build",
    enforce: "post",
    generateBundle(_opcoes, bundle) {
      const pedacos = Object.values(bundle).filter((x): x is Extract<typeof x, { type: "chunk" }> => x.type === "chunk");
      const entrada = pedacos.find((c) => c.isEntry && c.name === "proprietario");
      if (!entrada) { this.error("carregador-da-proposta: não achei a entrada da página do proprietário."); return; }
      // Folhas de estilo da entrada e de tudo o que ela importa de saída (não as dos pedaços carregados sob demanda).
      const estilos = new Set<string>(), vistos = new Set<string>();
      const andar = (nome: string) => {
        if (vistos.has(nome)) return;
        vistos.add(nome);
        const c = pedacos.find((x) => x.fileName === nome);
        if (!c) return;
        for (const css of (c as unknown as { viteMetadata?: { importedCss?: Set<string> } }).viteMetadata?.importedCss ?? []) estilos.add(css);
        c.imports.forEach(andar);
      };
      andar(entrada.fileName);
      this.emitFile({
        type: "asset",
        fileName: "p/carregar.js",
        source:
          "// Gerado no build (vite.config.ts, carregadorDaProposta). Carrega a página do proprietário a partir de outro site.\n" +
          'const raiz = new URL("../", import.meta.url);\n' +
          `const estilos = ${JSON.stringify([...estilos])};\n` +
          "await Promise.all(estilos.map((arquivo) => new Promise((pronto) => {\n" +
          '  const folha = document.createElement("link");\n' +
          '  folha.rel = "stylesheet";\n' +
          "  folha.href = new URL(arquivo, raiz).href;\n" +
          "  folha.onload = folha.onerror = () => pronto();\n" +
          "  document.head.appendChild(folha);\n" +
          "})));\n" +
          `await import(new URL(${JSON.stringify(entrada.fileName)}, raiz).href);\n`,
      });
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
    carregadorDaProposta(),
    mode === "development" && componentTagger()
  ].filter(Boolean),
  // Os pedaços carregados sob demanda (mapa) são buscados em relação ao arquivo que os pede, e não à raiz do site
  // aberto: é o que deixa a página do proprietário funcionar a partir de proposta.youngempreendimentos.com.br.
  experimental: {
    renderBuiltUrl(_arquivo, { hostType }) {
      return hostType === "js" ? { relative: true } : undefined;
    },
  },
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
