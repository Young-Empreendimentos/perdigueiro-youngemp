/* Formatação da viabilidade, igual à do sistema de Viabilidade de empreendimentos (valor negativo com sinal próprio,
   "R$ 12,3 mi" nos resumos), para o mesmo número aparecer do mesmo jeito nos dois sistemas. */
import type { Unidade } from "@/painel-proprietario/motor/criterios";

const nf = (min: number, max: number) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: min, maximumFractionDigits: max });
const n0 = nf(0, 0), n1 = nf(1, 1), n2 = nf(0, 2);

const sinal = (v: number) => (v < 0 && Math.round(v) !== 0 ? "−" : "");
export const reais = (v: number) => sinal(v) + "R$ " + n0.format(Math.abs(v));
export const reaisCentavos = (v: number) => sinal(v) + "R$ " + nf(2, 2).format(Math.abs(v));
/* R$ 12,3 mi / R$ 850 mil: para cartões, tabelas estreitas e eixos */
export function reaisCurto(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e6) return sinal(v) + "R$ " + n1.format(a / 1e6) + " mi";
  if (a >= 1e3) return sinal(v) + "R$ " + n0.format(a / 1e3) + " mil";
  return sinal(v) + "R$ " + n0.format(a);
}
export const pct = (v: number) => n1.format(v * 100) + "%";
export const num = (v: number) => n2.format(v);
export const inteiro = (v: number) => n0.format(v);

/* Valor de um indicador na unidade dele. Nulo ou infinito = travessão. */
export function valor(v: number | null | undefined, u: Unidade): string {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  if (u === "pct") return pct(v);
  if (u === "meses") return inteiro(v) + (v === 1 ? " mês" : " meses");
  if (u === "reais") return reaisCurto(v);
  return num(v) + "×";
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const mesCurto = (m: string) => (MESES[Number(m.slice(5, 7)) - 1] ?? "") + "/" + m.slice(2, 4);
export const dataBr = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");
export const NOME_CENARIO = { pessimista: "Pessimista", realista: "Realista", otimista: "Otimista" } as const;
/* Cor segue o cenário, nunca a ordem: as mesmas do sistema de Viabilidade. */
export const COR_CENARIO = { realista: "#2563B0", pessimista: "#F2540A", otimista: "#1baf7a" } as const;
