/**
 * Painel do proprietário: a tela em que se parametriza a página enviada ao dono da gleba (link com senha),
 * com réguas de simulação, visão de mercado e fluxo de recebimentos da permuta.
 *
 * O painel é outro sistema da Young (repositório `propostas-proprietarios`), aberto aqui dentro numa moldura.
 * Ele usa o mesmo login (cookie do SSO em .youngempreendimentos.com.br) e só entra quem é membro ativo do
 * Perdigueiro. Os dados ficam nas tabelas `perdigueiro.proposta_painel*`, ligadas a `perdigueiro.propostas`:
 * no máximo um painel por proposta, e o id do painel é o id da proposta.
 *
 * O painel só serve a propostas de parceria ou mistas (permuta).
 */
const PADRAO = "https://proposta.youngempreendimentos.com.br";

/** Endereço do sistema do painel. Em desenvolvimento, defina VITE_URL_PAINEL_PROPRIETARIO (ex.: http://localhost:8093). */
export const URL_PAINEL_PROPRIETARIO: string =
  ((import.meta.env.VITE_URL_PAINEL_PROPRIETARIO as string | undefined) || PADRAO).replace(/\/+$/, "");

export const urlDoPainel = (propostaId: string) =>
  `${URL_PAINEL_PROPRIETARIO}/gerador/?proposta=${encodeURIComponent(propostaId)}`;

export const temPainelProprietario = (tipo: string | null | undefined) => tipo === "parceria" || tipo === "mista";
