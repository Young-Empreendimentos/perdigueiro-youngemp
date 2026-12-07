/* Premissas de uma viabilidade do Perdigueiro e o cálculo dela. Só funções puras (sem banco), para serem testadas.

   As premissas ficam no MESMO formato do sistema de Viabilidade de empreendimentos (tipo Premissas do motor), para
   uma viabilidade criada aqui poder ser importada lá. `premissasVazias`, `cenarioVazio` e `normalizarPremissas`
   repetem o que o sistema de Viabilidade faz em src/dados/banco.ts: se o formato mudar lá, muda aqui junto. */
import { calcular, resolver } from "@/painel-proprietario/motor/motor";
import { avaliar, type Avaliacao, type Criterio } from "@/painel-proprietario/motor/criterios";
import { CENARIOS, MAX_FLUXOS, type Cenario, type Desembolso, type FluxoPagamento, type Parametros, type Premissas, type PremissasCenario, type Resultado } from "@/painel-proprietario/motor/tipos";

export type Resultados = Partial<Record<Cenario, Resultado>>;
export type Checklist = Record<string, boolean>;

const mesAtual = () => {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
};

const fluxoVazio = (pct: number): FluxoPagamento => ({ pct, entrada: 0, parcelas: 0, jurosMes: 0 });

export function cenarioVazio(): PremissasCenario {
  return {
    lancPct: 0, lancMeses: 1, modoRitmo: "prazo", vendasMes: 0, prazoMeses: 0, vendasManuais: [], vistaPct: 0,
    fluxos: [fluxoVazio(1), fluxoVazio(0), fluxoVazio(0)],
  };
}

export function premissasVazias(): Premissas {
  return {
    produtoModo: "quadro", lotes: 0, areaVendavel: 0, areaTotalHa: 0, aproveitamento: 0, tamanhoLote: 0,
    precoModo: "lote", precoLote: 0, precoM2: 0,
    mesLancamento: mesAtual(), mesInicioObra: mesAtual(), obraMeses: 0,
    obraCustoModo: "total", obraTotal: 0, obraPorLote: 0, obraPorM2: 0, obraItens: [], obraModo: "linear", cronograma: [],
    terrenistaModo: "financeira", parceiroPct: 0, terrenistaTaxaAdm: 0,
    investidorPct: 0, investidorAporte: 0, investidorTaxaAdm: 0, investidorMesEntrada: 0,
    // curva do marketing: a mesma do sistema de Viabilidade (metade em 6 meses, metade nos 12 seguintes)
    comissaoPct: 0, marketingPct: 0, marketingMeses1: 6, marketingParte1: 0.5, marketingMeses2: 12, impostoPct: 0, ret: false,
    taxaEstoqueMes: 0, taxaEstoqueInicio: "fim_obra", custoFixoModo: "rateio", custoFixoMensal: 0, desembolsos: [],
    cenarios: { realista: cenarioVazio() },
  };
}

const objeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const lista = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);

/* Premissas lidas do banco: completa o que faltar com o padrão, sem mudar o resultado do que veio. */
export function normalizarPremissas(bruto: unknown): Premissas {
  const p = objeto(bruto) ? (bruto as Partial<Premissas>) : {};
  const out: Premissas = { ...premissasVazias(), ...p };
  out.obraItens = lista<Premissas["obraItens"][number]>(out.obraItens).map((i) => ({ nome: String(i?.nome ?? ""), valor: Number(i?.valor) || 0 }));
  out.cronograma = lista<number>(out.cronograma).map((x) => Number(x) || 0);
  out.desembolsos = lista<Desembolso>(out.desembolsos).map((x) => ({
    nome: String(x?.nome ?? ""), valor: Number(x?.valor) || 0, mes: /^\d{4}-\d{2}$/.test(String(x?.mes)) ? String(x.mes) : out.mesInicioObra,
    parcelas: Math.max(1, Math.round(Number(x?.parcelas) || 1)), intervalo: Math.max(1, Math.round(Number(x?.intervalo) || 1)),
  }));
  const cenarios: Premissas["cenarios"] = {};
  const gravados = objeto(p.cenarios) ? (p.cenarios as Premissas["cenarios"]) : premissasVazias().cenarios;
  for (const c of CENARIOS) {
    const pc = gravados[c];
    if (!objeto(pc)) continue;
    const fl = lista<FluxoPagamento>(pc.fluxos).slice(0, MAX_FLUXOS).map((f) => ({ ...fluxoVazio(0), ...f }));
    while (fl.length < MAX_FLUXOS) fl.push(fluxoVazio(fl.length === 0 ? 1 : 0));
    cenarios[c] = { ...cenarioVazio(), ...pc, vendasManuais: lista<number>(pc.vendasManuais).map((x) => Number(x) || 0), fluxos: fl };
  }
  out.cenarios = cenarios;
  return out;
}

/* ── O que vem da gleba ────────────────────────────────────────────────────────────────────────────────── */

/* O que a viabilidade aproveita do cadastro da gleba (colunas de perdigueiro.glebas). */
export interface GlebaDaViabilidade {
  id: string;
  numero: number | null;
  apelido: string;
  cidadeId: string | null;
  cidade: string;
  tamanho: number | null;            // glebas.tamanho_m2: na prática, hectares (ver areaDaGlebaHa)
  percentualPermuta: number | null;  // glebas.percentual_permuta, em pontos percentuais (30 = 30%)
  loteMinimoM2: number | null;       // glebas.tamanho_lote_minimo, em m²
}

/* Área da gleba em hectares, a partir de glebas.tamanho_m2.
   Apesar do nome, as telas da gleba pedem e mostram esta coluna em HECTARES ("Tamanho (ha)"), e é assim que quase
   todos os cadastros estão (conferido no banco em 03/12/2026: 1.128 de 1.158 valores abaixo de 1.000). Uns poucos
   cadastros antigos trazem metros quadrados (60.000 ou mais). Regra: de 10.000 para cima é m²; abaixo disso, hectares.
   É só o valor inicial da premissa: aparece na criação da viabilidade e pode ser corrigido. */
export function areaDaGlebaHa(tamanho: number | string | null | undefined): number {
  const v = Number(tamanho);
  if (!Number.isFinite(v) || v <= 0) return 0;
  return v >= 10000 ? v / 10000 : v;
}

export interface PremissasIniciais { areaTotalHa: number; parceiroPct: number; tamanhoLote: number }

/* Área, percentual de permuta e tamanho mínimo de lote como constam na gleba, já nas unidades das premissas. */
export function iniciaisDaGleba(g: Pick<GlebaDaViabilidade, "tamanho" | "percentualPermuta" | "loteMinimoM2">): PremissasIniciais {
  const permuta = Number(g.percentualPermuta);
  const lote = Number(g.loteMinimoM2);
  return {
    areaTotalHa: areaDaGlebaHa(g.tamanho),
    parceiroPct: Number.isFinite(permuta) && permuta > 0 && permuta <= 100 ? permuta / 100 : 0,
    tamanhoLote: Number.isFinite(lote) && lote > 0 ? lote : 0,
  };
}

/* Premissas de uma viabilidade nova. Com a área da gleba informada, o produto começa estimado pelo aproveitamento
   (ainda não há quadro de áreas); aproveitamento, preço, obra e cenários ficam em branco, para quem estuda preencher. */
export function premissasIniciais(i: PremissasIniciais): Premissas {
  const p = premissasVazias();
  p.areaTotalHa = Math.max(0, i.areaTotalHa || 0);
  p.parceiroPct = Math.min(1, Math.max(0, i.parceiroPct || 0));
  p.tamanhoLote = Math.max(0, i.tamanhoLote || 0);
  if (p.areaTotalHa > 0) p.produtoModo = "estimado";
  return p;
}

/* ── Cálculo ───────────────────────────────────────────────────────────────────────────────────────────── */

/* Sem os parâmetros do sistema de Viabilidade (conta sem acesso), o cálculo roda sem desconto e sem rateio de custo
   fixo; a tela esconde o que depende deles (ver INDICADORES_SEM_PARAMETROS). */
export const PARAMETROS_AUSENTES: Parametros = { taxaDescontoAno: 0, overheadMensal: 0, vgvDemaisEmObra: 0 };

/* Indicadores que não dependem da taxa de desconto nem do rateio do custo fixo. */
export const INDICADORES_SEM_PARAMETROS = ["margemBruta", "exposicao", "payback", "tir", "roi", "curtoPrazo"];

/* Um resultado por cenário preenchido. Vazio enquanto faltar lote à venda ou preço (a mesma regra do sistema de Viabilidade). */
export function calcularCenarios(p: Premissas, par: Parametros): Resultados {
  const out: Resultados = {};
  const base = resolver(p);
  if (!(base.lotesVenda > 0) || !(base.precoLote > 0)) return out;
  for (const c of CENARIOS) {
    const pc = p.cenarios[c];
    if (pc) out[c] = calcular(p, pc, par);
  }
  return out;
}

/* O que falta para haver resultado, em palavras. */
export function pendenciasDoCalculo(p: Premissas): string[] {
  const b = resolver(p);
  const falta: string[] = [];
  if (!(b.lotes > 0)) {
    falta.push(p.produtoModo === "estimado" ? "área da gleba, aproveitamento e tamanho do lote (aba Premissas)" : "número de lotes (aba Premissas)");
  } else if (!(b.lotesVenda > 0)) falta.push("lotes à venda: a permuta física ficou com todos os lotes");
  if (!(b.precoLote > 0)) falta.push(p.precoModo === "m2" ? "preço por m² e área vendável (aba Premissas)" : "preço por lote (aba Premissas)");
  if (!CENARIOS.some((c) => p.cenarios[c])) falta.push("ao menos um cenário (aba Cenários)");
  return falta;
}

/* Cenário mostrado nos resumos: o realista, ou o primeiro que houver. */
export function cenarioDeReferencia(res: Resultados): Cenario | null {
  if (res.realista) return "realista";
  return CENARIOS.find((c) => res[c]) ?? null;
}

export interface ResumoCriterios { atendem: number; naoAtendem: number; pendentes: number; total: number }

export function avaliarCriterios(criterios: Criterio[], res: Resultados, checklist: Checklist): Avaliacao[] {
  const ind = Object.fromEntries(CENARIOS.filter((c) => res[c]).map((c) => [c, res[c]!.ind]));
  return avaliar(criterios, ind, checklist);
}

/* Atendidos, não atendidos e pendentes (sem limite definido, sem dado ou pergunta não respondida). */
export function resumirCriterios(av: Avaliacao[]): ResumoCriterios {
  const atendem = av.filter((a) => a.situacao === "atende").length;
  const naoAtendem = av.filter((a) => a.situacao === "nao_atende").length;
  return { atendem, naoAtendem, pendentes: av.length - atendem - naoAtendem, total: av.length };
}

export interface ResumoViabilidade {
  cenario: Cenario | null;
  lotes: number;
  vgv: number;                    // VGV à vista de todos os lotes
  margemBruta: number | null;
  exposicao: number | null;
  payback: number | null;         // nulo com cenário calculado = não retorna
  retorna: boolean;
  tir: number | null;
  vpl: number | null;             // nulo sem os parâmetros do sistema de Viabilidade
  criterios: ResumoCriterios | null; // nulo sem os critérios do sistema de Viabilidade
}

/* Os números que aparecem na lista de viabilidades e no detalhe da gleba. `parametros` e `criterios` nulos = a conta
   não lê o sistema de Viabilidade: sai o que não depende deles. */
export function resumirViabilidade(p: Premissas, checklist: Checklist, parametros: Parametros | null, criterios: Criterio[] | null): ResumoViabilidade {
  const res = calcularCenarios(p, parametros ?? PARAMETROS_AUSENTES);
  const c = cenarioDeReferencia(res);
  const b = resolver(p);
  const ind = c ? res[c]!.ind : null;
  return {
    cenario: c,
    lotes: b.lotes,
    vgv: b.vgvTotal,
    margemBruta: ind ? ind.margemBruta : null,
    exposicao: ind ? ind.exposicao : null,
    payback: ind ? ind.payback : null,
    retorna: !!ind && ind.payback !== null,
    tir: ind ? ind.tir : null,
    vpl: ind && parametros ? ind.vpl : null,
    criterios: criterios && parametros ? resumirCriterios(avaliarCriterios(criterios, res, checklist)) : null,
  };
}
