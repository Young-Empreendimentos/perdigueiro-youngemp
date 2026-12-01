/* Endereços da página do proprietário (pública, sem login) dentro do Perdigueiro.
   Tudo o que começa com /p/ é servido pela entrada pública (src/painel-proprietario/cliente/entrada.tsx), que não
   carrega o app interno: ver src/main.tsx. */
export const PREFIXO_PUBLICO = "/p/";
export const ROTA_PREVIA = PREFIXO_PUBLICO + "_previa";    // moldura da prévia, dentro do painel
export const ROTA_EXEMPLO = PREFIXO_PUBLICO + "_exemplo";  // só em desenvolvimento: página com dados fictícios

/* O painel do proprietário só existe para propostas de parceria ou mistas (permuta). */
export const temPainelProprietario = (tipo: string | null | undefined) => tipo === "parceria" || tipo === "mista";

export const ehRotaPublica = (caminho: string) => caminho.startsWith(PREFIXO_PUBLICO);
export const linkDoProprietario = (identificador: string) => window.location.origin + PREFIXO_PUBLICO + encodeURIComponent(identificador);

/* Senha de 8 caracteres em dois grupos (ex.: k7mq-x4pd), sem letras e números que se confundem.
   Ao conferir, o servidor ignora maiúsculas, espaços e hifens. */
export function novaSenha(): string {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const v = new Uint32Array(8);
  crypto.getRandomValues(v);
  const s = Array.from(v, (x) => abc[x % abc.length]).join("");
  return s.slice(0, 4) + "-" + s.slice(4);
}
