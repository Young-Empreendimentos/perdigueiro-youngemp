/* Endereços da página do proprietário (pública, sem login) dentro do Perdigueiro.

   O link enviado ao dono da gleba é /p/?<identificador>. A página é um arquivo próprio (p/index.html), e o
   identificador vai depois do "?" de propósito: o Perdigueiro é publicado no GitHub Pages, onde um endereço como
   /p/<identificador> não existe como arquivo e só abriria depois de passar pelo 404.html (resposta de erro, que
   estraga a prévia do link e mostra o título do sistema interno). */
export const PREFIXO_PUBLICO = "/p/";
export const ROTA_PREVIA = PREFIXO_PUBLICO + "?_previa";    // moldura da prévia, dentro do painel
export const ROTA_EXEMPLO = PREFIXO_PUBLICO + "?_exemplo";  // só em desenvolvimento: página com dados fictícios

/* O painel do proprietário só existe para propostas de parceria ou mistas (permuta). */
export const temPainelProprietario = (tipo: string | null | undefined) => tipo === "parceria" || tipo === "mista";

export const linkDoProprietario = (identificador: string) => window.location.origin + PREFIXO_PUBLICO + "?" + encodeURIComponent(identificador);

/* O identificador é o primeiro pedaço depois do "?". O que vier depois de "&" é ignorado (aplicativos de mensagem
   e redes sociais costumam acrescentar parâmetros de rastreio ao link). */
export function identificadorDoEndereco(busca: string): string {
  const primeiro = busca.replace(/^\?/, "").split("&")[0] ?? "";
  try { return decodeURIComponent(primeiro.replace(/=.*$/, "")).trim(); } catch { return ""; }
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
