/* Endereços da página do proprietário (pública, sem login).

   O link enviado ao dono da gleba é https://proposta.youngempreendimentos.com.br/?<identificador>: um site à parte,
   para o endereço não mostrar o nome do sistema interno (pedido de Eduardo em 02/12/2026; ver proposta-site/LEIA-ME.md).
   Esse site carrega o programa daqui. Dentro do sistema, a mesma página existe em /p/?<identificador>: é o que a
   prévia do painel usa, e o que se usa em desenvolvimento.

   Sobre o /p/?<identificador>: A página é um arquivo próprio (p/index.html), e o
   identificador vai depois do "?" de propósito: o Perdigueiro é publicado no GitHub Pages, onde um endereço como
   /p/<identificador> não existe como arquivo e só abriria depois de passar pelo 404.html (resposta de erro, que
   estraga a prévia do link e mostra o título do sistema interno). */
export const PREFIXO_PUBLICO = "/p/";
export const ROTA_PREVIA = PREFIXO_PUBLICO + "?_previa";    // moldura da prévia, dentro do painel
export const ROTA_EXEMPLO = PREFIXO_PUBLICO + "?_exemplo";  // só em desenvolvimento: página com dados fictícios

/* O painel do proprietário só existe para propostas de parceria ou mistas (permuta). */
export const temPainelProprietario = (tipo: string | null | undefined) => tipo === "parceria" || tipo === "mista";

/* O site da proposta e o endereço do sistema em produção. */
export const SITE_DA_PROPOSTA = "https://proposta.youngempreendimentos.com.br";
export const SISTEMA_EM_PRODUCAO = "https://perdigueiro.youngempreendimentos.com.br";

/* Link para enviar ao proprietário. Em produção, o do site da proposta; fora dela (desenvolvimento), o da própria
   página dentro do sistema, que é a que existe ali. */
export const linkDoProprietario = (identificador: string, origem: string = window.location.origin) =>
  origem === SISTEMA_EM_PRODUCAO
    ? SITE_DA_PROPOSTA + "/?" + encodeURIComponent(identificador)
    : origem + PREFIXO_PUBLICO + "?" + encodeURIComponent(identificador);

/* Quem abre o endereço antigo (/p/?<identificador>, em produção) é levado ao site da proposta. Devolve o endereço
   novo, ou null quando não é o caso: prévia e exemplo (começam com "_"), página dentro de moldura, desenvolvimento. */
export function enderecoNoSiteDaProposta(origem: string, identificador: string, emMoldura: boolean): string | null {
  if (origem !== SISTEMA_EM_PRODUCAO || emMoldura || !identificador || identificador.startsWith("_")) return null;
  return SITE_DA_PROPOSTA + "/?" + encodeURIComponent(identificador);
}

/* O identificador é o primeiro pedaço depois do "?". O que vier depois de "&" é ignorado (aplicativos de mensagem
   e redes sociais costumam acrescentar parâmetros de rastreio ao link). */
export function identificadorDoEndereco(busca: string, caminho = ""): string {
  const primeiro = busca.replace(/^\?/, "").split("&")[0] ?? "";
  let id = "";
  try { id = decodeURIComponent(primeiro.replace(/=.*$/, "")).trim(); } catch { return ""; }
  if (id) return id;
  // No site da proposta, quem digita /<identificador> (sem o "?") cai na mesma página: vale o pedaço do caminho.
  const pedacos = caminho.split("/").filter(Boolean);
  return pedacos.length === 1 && /^[a-z0-9-]{4,64}$/.test(pedacos[0]) && pedacos[0] !== "p" ? pedacos[0] : "";
}

/* Alguém digitou ou colou /p/<identificador> (sem o "?")? Devolve o endereço certo, ou null se não for o caso.
   Quem usa é o src/main.tsx, que é onde esse endereço vai parar. */
export function enderecoCorrigido(caminho: string): string | null {
  if (!caminho.startsWith(PREFIXO_PUBLICO)) return null;
  const resto = caminho.slice(PREFIXO_PUBLICO.length).replace(/\/+$/, "");
  return resto && !resto.includes("/") ? PREFIXO_PUBLICO + "?" + resto : PREFIXO_PUBLICO;
}

/* Senha de 8 caracteres em dois grupos (ex.: k7mq-x4pd), sem letras e números que se confundem.
   Ao conferir, o servidor ignora maiúsculas, espaços e hifens. */
export function novaSenha(): string {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const v = new Uint32Array(8);
  crypto.getRandomValues(v);
  const s = Array.from(v, (x) => abc[x % abc.length]).join("");
  return s.slice(0, 4) + "-" + s.slice(4);
}
