// Confere se a cópia do motor de viabilidade que vive no Perdigueiro (src/painel-proprietario/motor) continua
// igual à do sistema de Viabilidade de empreendimentos (repositório Young-Empreendimentos/viabilidade-empreendimentos,
// pasta src/motor, ramo main). O motor é mantido LÁ; aqui só se copia.
//
// Uso:
//   npm run conferir:motor                 compara com o ramo main no GitHub (precisa do `gh` com login)
//   npm run conferir:motor -- --repo "C:\caminho\Viabilidade de empreendimentos Young"
//                                          compara com origin/main de uma pasta local (faz `git fetch` nela; não altera arquivos)
//   npm run conferir:motor -- --atualizar  copia de lá para cá o que divergiu e regrava ORIGEM.json
//
// A variável VIABILIDADE_REPO vale como --repo. Sai com código 1 quando há divergência.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PASTA = join("src", "painel-proprietario", "motor");
const MANIFESTO = join(PASTA, "ORIGEM.json");
const args = process.argv.slice(2);
const atualizar = args.includes("--atualizar");
const iRepo = args.indexOf("--repo");
const repoLocal = iRepo >= 0 ? args[iRepo + 1] : process.env.VIABILIDADE_REPO;

const manifesto = JSON.parse(readFileSync(MANIFESTO, "utf8"));
// Fim de linha e marca de início de arquivo não contam como diferença (o Git do Windows troca o fim de linha).
const normal = (t) => t.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const hash = (t) => createHash("sha256").update(normal(t), "utf8").digest("hex");
const git = (...a) => execFileSync("git", ["-C", repoLocal, ...a], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });

let commit = "";
let ler;
if (repoLocal) {
  git("fetch", "--quiet", "origin");
  commit = git("rev-parse", `origin/${manifesto.ramo}`).trim();
  ler = (arquivo) => git("show", `origin/${manifesto.ramo}:src/motor/${arquivo}`);
} else {
  const gh = (...a) => execFileSync("gh", a, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  try {
    commit = gh("api", `repos/${manifesto.repositorio}/commits/${manifesto.ramo}`, "--jq", ".sha").trim();
  } catch (e) {
    console.error(`ERRO: não consegui ler ${manifesto.repositorio} no GitHub (o gh está instalado e com login?). Ou informe a pasta local com --repo.\n${e.message}`);
    process.exit(2);
  }
  ler = (arquivo) => gh("api", `repos/${manifesto.repositorio}/contents/src/motor/${arquivo}?ref=${commit}`, "-H", "Accept: application/vnd.github.raw");
}

const divergentes = [];
for (const arquivo of Object.keys(manifesto.arquivos)) {
  const la = ler(arquivo);
  const ca = readFileSync(join(PASTA, arquivo), "utf8");
  if (hash(la) === hash(ca)) continue;
  divergentes.push(arquivo);
  if (atualizar) writeFileSync(join(PASTA, arquivo), la);
}

if (!divergentes.length) {
  console.log(`Motor igual ao do sistema de Viabilidade (${manifesto.repositorio}, ${manifesto.ramo}, commit ${commit.slice(0, 7)}): ${Object.keys(manifesto.arquivos).join(", ")}.`);
  process.exit(0);
}
if (atualizar) {
  for (const arquivo of Object.keys(manifesto.arquivos)) manifesto.arquivos[arquivo] = hash(readFileSync(join(PASTA, arquivo), "utf8"));
  manifesto.commit = commit;
  manifesto.conferidoEm = new Date().toISOString().slice(0, 10);
  writeFileSync(MANIFESTO, JSON.stringify(manifesto, null, 2) + "\n");
  console.log(`Copiado do sistema de Viabilidade (commit ${commit.slice(0, 7)}): ${divergentes.join(", ")}. ORIGEM.json regravado.`);
  console.log("Agora rode `npm test`: os testes do painel do proprietário e da viabilidade dizem se algum resultado mudou.");
  process.exit(0);
}
console.error(`DIVERGÊNCIA: a cópia do motor no Perdigueiro está diferente da do sistema de Viabilidade (commit ${commit.slice(0, 7)}) em: ${divergentes.join(", ")}.`);
console.error("O motor é mantido no sistema de Viabilidade. Para trazer a versão de lá: npm run conferir:motor -- --atualizar (e depois npm test).");
process.exit(1);
