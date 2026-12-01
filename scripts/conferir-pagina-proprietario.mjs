// Confere, depois do build, o que a página do proprietário (/p/?<identificador>) faz o dono da gleba baixar.
// Ela não pode levar nada do app interno: nem o cliente do Supabase, nem o cadastro do painel, nem o custo base
// de implantação e as notas internas, nem o Cesium. E a prévia do link não pode mostrar o nome do sistema interno.
// Uso: npm run build && npm run conferir:pagina-proprietario
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const dist = "dist";
const pagina = join(dist, "p", "index.html");
if (!existsSync(pagina)) {
  console.error("ERRO: o build não gerou dist/p/index.html (a página do proprietário). Ver build.rollupOptions.input no vite.config.ts.");
  process.exit(1);
}
const html = readFileSync(pagina, "utf8").replace(/<!--[\s\S]*?-->/g, ""); // sem os comentários
let ruim = 0;
const erro = (m) => { console.error("ERRO: " + m); ruim++; };

if (/cesium/i.test(html)) erro("dist/p/index.html carrega o Cesium.");
if (/perdigueiro(?!\.youngempreendimentos\.com\.br\/marca\/)/i.test(html)) {
  erro('dist/p/index.html mostra "Perdigueiro" (título, descrição ou prévia do link).');
}
if (/lovable/i.test(html)) erro("dist/p/index.html cita o Lovable.");

const proibidos = [
  "custoBase", "loteamentoPorM2", "condominioPorLote", "notasInternas", "origemId", "margemSobrePreco(", "Conferência interna",
  "createBrowserClient", "signInWithOAuth", "eyJhbGciOi", "/rest/v1", "proposta_painel", "perdigueiro_membros", "Cesium",
];

// A partir do que o HTML carrega, segue as importações estáticas e dinâmicas.
const vistos = new Set();
const fila = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
if (!fila.length) erro("não achei o programa da página do proprietário em dist/p/index.html.");
while (fila.length) {
  const f = fila.pop();
  if (vistos.has(f)) continue;
  vistos.add(f);
  const txt = readFileSync(join(dist, f), "utf8");
  for (const m of txt.matchAll(/["'`](\.{1,2}\/[^"'`]+\.js)["'`]/g)) fila.push(join(dirname(f), m[1]).replaceAll("\\", "/"));
}

let bytes = 0;
for (const f of vistos) {
  const txt = readFileSync(join(dist, f), "utf8");
  bytes += txt.length;
  for (const p of proibidos) if (txt.includes(p)) erro(`"${p}" aparece em ${f}, que a página do proprietário baixa.`);
}
console.log(`Página do proprietário: ${vistos.size} arquivos JS, ${Math.round(bytes / 1024)} kB sem compressão (${[...vistos].join(", ")}).`);
if (ruim) process.exit(1);
console.log("Nada do app interno no que o proprietário baixa, e nada do nome do sistema interno na prévia do link.");
