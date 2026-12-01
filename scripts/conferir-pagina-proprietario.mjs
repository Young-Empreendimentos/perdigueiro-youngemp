// Confere, depois do build, o que a página do proprietário (/p/<identificador>) faz o dono da gleba baixar.
// Ela não pode levar nada do app interno: nem o cliente do Supabase, nem o cadastro do painel, nem o custo base
// de implantação e as notas internas, nem o Cesium. Uso: npm run build && npm run conferir:pagina-proprietario
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

const dist = "dist";
const proibidos = [
  "custoBase", "loteamentoPorM2", "condominioPorLote", "notasInternas", "origemId", "margemSobrePreco(", "Conferência interna",
  "createBrowserClient", "signInWithOAuth", "eyJhbGciOi", "/rest/v1", "proposta_painel", "perdigueiro_membros", "Cesium",
];

const html = readFileSync(join(dist, "index.html"), "utf8");
if (!/if\(!location\.pathname\.startsWith\("\/p\/"\)\)\{document\.write\(/.test(html)) {
  console.error("ERRO: o index.html carrega o Cesium em toda página (falta o carregador condicional do vite.config.ts).");
  process.exit(1);
}

const assets = readdirSync(join(dist, "assets"));
const entrada = assets.find((f) => /^entrada-.*\.js$/.test(f));
const principal = [...html.matchAll(/<script type="module"[^>]*src="\/assets\/([^"]+\.js)"/g)].map((m) => m[1]);
if (!entrada || !principal.length) {
  console.error("ERRO: não achei a entrada da página do proprietário no build (assets/entrada-*.js).");
  process.exit(1);
}

// A partir do que o index.html e a entrada pública carregam, segue as importações estáticas e dinâmicas,
// menos a do app interno (App-*.js), que a página do proprietário nunca pede.
const vistos = new Set();
const fila = [...principal.map((f) => "/assets/" + f), "/assets/" + entrada];
while (fila.length) {
  const f = fila.pop();
  if (vistos.has(f) || /\/App-[^/]*\.js$/.test(f)) continue;
  vistos.add(f);
  const txt = readFileSync(join(dist, f), "utf8");
  for (const m of txt.matchAll(/["'`](\.{1,2}\/[^"'`]+\.js)["'`]/g)) fila.push(join(dirname(f), m[1]).replaceAll("\\", "/"));
}

let ruim = 0, bytes = 0;
for (const f of vistos) {
  const txt = readFileSync(join(dist, f), "utf8");
  bytes += txt.length;
  for (const p of proibidos) {
    if (txt.includes(p)) { console.error(`ERRO: "${p}" aparece em ${f}, que a página do proprietário baixa.`); ruim++; }
  }
}
console.log(`Página do proprietário: ${vistos.size} arquivos JS, ${Math.round(bytes / 1024)} kB sem compressão (${[...vistos].join(", ")}).`);
if (ruim) process.exit(1);
console.log("Nada do app interno no que o proprietário baixa.");
