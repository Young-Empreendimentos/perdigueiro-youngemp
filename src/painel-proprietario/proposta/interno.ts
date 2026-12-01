/* Conferência interna da Young. Só o gerador importa este arquivo: nada daqui entra na página do proprietário. */
import { margemSobrePreco } from "../motor/motor";
import { premissas, produto } from "./calculo";
import type { Ajustes, Proposta } from "./tipos";

/* Margem estimada da Young sobre o VGV, a preços à vista, com o custo base de implantação como obra.
   Antes de marketing, custo fixo e taxa de estoque: serve para ver se a faixa das réguas se sustenta. */
export function margemInterna(p: Proposta, a: Ajustes, modo: "financeira" | "fisica") {
  const pr = produto(p, a);
  const obra = p.tipo === "loteamento" ? p.custoBase.loteamentoPorM2 * pr.areaVendavel : p.custoBase.condominioPorLote * pr.lotes;
  const prem = { ...premissas(p, a, 1, modo, "2000-01"), obraTotal: obra };
  return { obra, obraPorLote: pr.lotes > 0 ? obra / pr.lotes : 0, margem: margemSobrePreco(prem) };
}
