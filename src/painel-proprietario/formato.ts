/* Formatação em português do Brasil. */
const nf = (min: number, max: number) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: min, maximumFractionDigits: max });
const n0 = nf(0, 0), n1 = nf(1, 1), n01 = nf(0, 1), n2 = nf(2, 2), n02 = nf(0, 2);

export const inteiro = (v: number) => n0.format(v);
export const decimal = (v: number) => n01.format(v);
export const reais = (v: number) => "R$ " + n0.format(v);
export const reaisCentavos = (v: number) => "R$ " + n2.format(v);
/* R$ 12,3 milhões / R$ 850 mil: para cartões */
export function reaisCurto(v: number): string {
  const a = Math.abs(v);
  if (a >= 999500) return "R$ " + n1.format(v / 1e6) + (a >= 1950000 ? " milhões" : " milhão");
  if (a >= 1000) return "R$ " + n0.format(v / 1e3) + " mil";
  return "R$ " + n0.format(v);
}
/* R$ 12,3 mi: para tabelas estreitas */
export const reaisMi = (v: number) => (Math.abs(v) >= 1e6 ? "R$ " + n1.format(v / 1e6) + " mi" : reaisCurto(v));
export function reaisEixo(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e6) return n01.format(v / 1e6) + " mi";
  if (a >= 1e3) return n0.format(v / 1e3) + " mil";
  return n0.format(v);
}
export const pct = (v: number, casas = 1) => nf(0, casas).format(v * 100) + "%";
export const pct2 = (v: number) => n02.format(v * 100) + "%";
export const m2 = (v: number) => n0.format(v) + " m²";
export const hectares = (areaM2: number) => n01.format(areaM2 / 10000) + " ha";
export const meses = (v: number) => n0.format(v) + (Math.round(v) === 1 ? " mês" : " meses");
export const lotes = (v: number) => n0.format(v) + (Math.round(v) === 1 ? " lote" : " lotes");

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const mesCurto = (m: string) => MESES[Number(m.slice(5, 7)) - 1] + "/" + m.slice(0, 4);
export const dataBr = (iso: string) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : "");
export const dataHora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
export const hojeIso = () => {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};
/* Código que identifica a proposta para o proprietário: o identificador do link, em maiúsculas e em grupos de 5. */
export const codigoDaProposta = (slug: string) => slug.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().replace(/(.{5})(?=.)/g, "$1-");
export const NOME_CENARIO = { pessimista: "Pessimista", realista: "Realista", otimista: "Otimista" } as const;
/* "A, B1 e B2" */
export const enumerar = (v: string[]) => (v.length <= 1 ? v.join("") : v.slice(0, -1).join(", ") + " e " + v[v.length - 1]);
