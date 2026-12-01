/* Cálculo da proposta. A conta de vendas, financiamento e parte do proprietário é a do motor de viabilidade
   (../motor, copiado do sistema de Viabilidade): aqui só se montam as premissas a partir da proposta e se
   organiza a saída para a página. Tudo em reais de hoje; a correção pelo IPCA é uma camada opcional por cima.

   Linha do tempo: mês 0 = mês da proposta. As vendas da primeira fase começam depois do licenciamento
   (soma do cronograma); as fases seguintes, alguns meses depois.

   Preço: a régua é o valor por m² de lote. O valor do lote é tamanho × valor por m²: se o proprietário simula um
   lote maior, o lote fica mais caro na mesma proporção (pedido de Eduardo em 01/12/2026).
   Juros: sempre taxa efetiva (12% ao ano = 0,949% ao mês), como na carta-proposta. */
import { calcular, mesDeIndice, indiceMes, parcelar, resolver, taxaMensal } from "../motor/motor";
import type { Parametros, Premissas, PremissasCenario } from "../motor/tipos";
import type { Aderencia, Ajustes, Amostra, CenarioVenda, Deducoes, Etapa, Faixa, Impostos, PacoteCliente } from "./tipos";

/* Campos que o cálculo usa: existem com o mesmo nome na Proposta e no PacoteCliente. */
export type BaseCalculo = Pick<
  PacoteCliente,
  "tipo" | "permutaPct" | "areaGlebaM2" | "aproveitamento" | "tamanhoLote" | "valorM2" | "fases" | "deducoes" | "cronograma" | "dataProposta"
>;

const PARAMETROS: Parametros = { taxaDescontoAno: 0, overheadMensal: 0, vgvDemaisEmObra: 0 };
const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);

export const somaDosImpostos = (i: Impostos) => i.pis + i.cofins + i.csll + i.irpj + i.irpjAdicional;
/* Imposto sobre o recebido: no RET, a alíquota única; no lucro presumido, a soma da composição. */
export const impostoTotal = (d: Deducoes) => (d.regime === "ret" ? d.retPct : somaDosImpostos(d.impostos));
export const NOME_REGIME = { presumido: "Lucro presumido", ret: "RET (Regime Especial de Tributação)" } as const;
/* Para o meio de uma frase ou entre parênteses. */
export const REGIME_CURTO = { presumido: "lucro presumido", ret: "RET" } as const;
export const jurosMensal = (jurosAno: number) => taxaMensal(jurosAno);
/* Etapa do cronograma que autoriza o início das obras (a de número 8 na carta-proposta). */
export const ETAPA_OBRAS = "Alvará de Construção";
export const mesesLicenciamento = (cronograma: Etapa[]) => soma(cronograma.map((e) => Math.max(0, Math.round(e.meses || 0))));
export const limitar = (f: Faixa, v: number) => Math.min(f.max, Math.max(f.min, v));
export const referencia = (p: BaseCalculo): Ajustes => ({
  aproveitamento: p.aproveitamento.ref, tamanhoLote: p.tamanhoLote.ref, valorM2: p.valorM2.ref,
});
export const naReferencia = (p: BaseCalculo, a: Ajustes) =>
  a.aproveitamento === p.aproveitamento.ref && a.tamanhoLote === p.tamanhoLote.ref && a.valorM2 === p.valorM2.ref;
export const valorDoLote = (a: Ajustes) => a.tamanhoLote * a.valorM2;

/* Partes da área por fase, normalizadas. Sem fase cadastrada, vale uma fase única. */
export function partesDasFases(p: BaseCalculo) {
  const fases = p.fases.length ? p.fases : [{ nome: "Fase única", parte: 1, mesesAposPrimeira: 0 }];
  const total = soma(fases.map((f) => Math.max(0, f.parte || 0)));
  return fases.map((f) => ({
    nome: f.nome,
    parte: total > 0 ? Math.max(0, f.parte || 0) / total : 1 / fases.length,
    defasagem: Math.max(0, Math.round(f.mesesAposPrimeira || 0)),
  }));
}

export function premissas(p: BaseCalculo, a: Ajustes, parte: number, modo: "financeira" | "fisica", mes: string): Premissas {
  return {
    produtoModo: "estimado", lotes: 0, areaVendavel: 0,
    areaTotalHa: (p.areaGlebaM2 / 10000) * parte, aproveitamento: a.aproveitamento, tamanhoLote: a.tamanhoLote,
    precoModo: "lote", precoLote: valorDoLote(a), precoM2: 0,
    mesLancamento: mes, mesInicioObra: mes, obraMeses: 1,
    obraCustoModo: "total", obraTotal: 0, obraPorLote: 0, obraPorM2: 0, obraItens: [], obraModo: "linear", cronograma: [],
    terrenistaModo: modo, parceiroPct: p.permutaPct, terrenistaTaxaAdm: p.deducoes.taxaAdm,
    investidorPct: 0, investidorAporte: 0, investidorTaxaAdm: 0, investidorMesEntrada: 0,
    comissaoPct: p.deducoes.comissao, marketingPct: 0, marketingMeses1: 0, marketingParte1: 0, marketingMeses2: 0,
    impostoPct: impostoTotal(p.deducoes), ret: p.deducoes.regime === "ret",
    taxaEstoqueMes: 0, taxaEstoqueInicio: "fim_obra", custoFixoModo: "manual", custoFixoMensal: 0,
    cenarios: {},
  };
}

export function cenarioDoMotor(c: CenarioVenda): PremissasCenario {
  return {
    lancPct: c.lancPct, lancMeses: 1, modoRitmo: c.modoRitmo, vendasMes: c.vendasMes, prazoMeses: c.prazoMeses, vendasManuais: [],
    vistaPct: c.vistaPct,
    fluxos: c.financiamentos.slice(0, 3).map((f) => ({ pct: f.pct, entrada: f.entrada, parcelas: f.parcelas, jurosMes: jurosMensal(f.jurosAno) })),
  };
}

export interface Produto {
  areaVendavel: number;       // m²
  lotes: number;
  lotesProprietario: number;  // arredondado, por fase
  valorM2: number;
  valorLote: number;          // tamanho × valor por m²
  vgv: number;                // todos os lotes × valor do lote
  vgvProprietario: number;    // lotes do proprietário × valor do lote
  porHectare: number;         // vgvProprietario ÷ hectares da gleba
  fases: { nome: string; lotes: number; lotesProprietario: number; defasagem: number }[];
}

/* Quadro do produto: lotes, lotes do proprietário (permuta física) e valores. */
export function produto(p: BaseCalculo, a: Ajustes): Produto {
  const fases = partesDasFases(p).map((f) => {
    const b = resolver(premissas(p, a, f.parte, "fisica", "2000-01"));
    return { nome: f.nome, lotes: b.lotes, lotesProprietario: b.lotesTerrenista, defasagem: f.defasagem };
  });
  const lotes = soma(fases.map((f) => f.lotes));
  const lotesProprietario = soma(fases.map((f) => f.lotesProprietario));
  const ha = p.areaGlebaM2 / 10000;
  const valorLote = valorDoLote(a);
  return {
    areaVendavel: p.areaGlebaM2 * a.aproveitamento,
    lotes, lotesProprietario,
    valorM2: a.valorM2,
    valorLote,
    vgv: lotes * valorLote,
    vgvProprietario: lotesProprietario * valorLote,
    porHectare: ha > 0 ? (lotesProprietario * valorLote) / ha : 0,
    fases,
  };
}

export interface FluxoFinanceira {
  mesBase: string;            // "AAAA-MM" do mês 0
  licenciamento: number;      // meses até o início das vendas
  mensal: number[];           // o que o proprietário recebe em cada mês, líquido
  lotesMes: number[];         // lotes vendidos em cada mês
  total: number;
  anual: number[];            // ano 1 = meses 0 a 11 a partir da proposta
  primeiroMes: number | null; // primeiro mês com recebimento
  ultimoMes: number | null;
  mesesDeVenda: number;       // do primeiro ao último lote vendido
  /* Da receita do empreendimento até a parte do proprietário, mês a mês (mesmos meses de `mensal`):
     receita total − impostos − comissão − taxa de administração = receita líquida;
     receita líquida × participação = distribuição ao proprietário (= `mensal`). */
  linhas: LinhasDoFluxo;
  /* As mesmas linhas, somadas no período. */
  receita: number;            // tudo o que os compradores pagam ao empreendimento
  imposto: number;            // sobre o recebido
  comissao: number;           // sobre o valor do lote, no mês da venda
  taxaAdm: number;            // sobre o recebido, depois de impostos e comissão
  liquida: number;            // receita − impostos − comissão − taxa de administração
  participacao: number;       // parte do proprietário na receita líquida (a taxa de permuta)
}
export interface LinhasDoFluxo { receita: number[]; imposto: number[]; comissao: number[]; taxaAdm: number[]; liquida: number[] }

/* Permuta financeira: recebimentos do proprietário num cenário de vendas. */
export function fluxoFinanceira(p: BaseCalculo, a: Ajustes, c: CenarioVenda): FluxoFinanceira {
  const lic = mesesLicenciamento(p.cronograma);
  const base = indiceMes(p.dataProposta.slice(0, 7));
  const cen = cenarioDoMotor(c);
  const mensal: number[] = [], lotesMes: number[] = [];
  const linhas: LinhasDoFluxo = { receita: [], imposto: [], comissao: [], taxaAdm: [], liquida: [] };
  const mais = (v: number[], t: number, x: number) => { v[t] = (v[t] ?? 0) + x; };
  let participacao = p.permutaPct;
  const imp = impostoTotal(p.deducoes);
  for (const f of partesDasFases(p)) {
    const ini = lic + f.defasagem;
    const r = calcular(premissas(p, a, f.parte, "financeira", mesDeIndice(base + ini)), cen, PARAMETROS);
    participacao = r.base.pctFinanceira;
    r.series.fluxoTerrenista.forEach((x, k) => {
      const t = ini + k;
      mais(mensal, t, x);
      mais(lotesMes, t, r.series.lotes[k]);
      const rec = r.series.recebido[k] ?? 0, vendido = r.series.vendasVista[k] ?? 0;
      const i = rec * imp, c0 = vendido * p.deducoes.comissao, adm = (rec - i - c0) * p.deducoes.taxaAdm;
      mais(linhas.receita, t, rec);
      mais(linhas.imposto, t, i);
      mais(linhas.comissao, t, c0);
      mais(linhas.taxaAdm, t, adm);
      mais(linhas.liquida, t, rec - i - c0 - adm);
    });
  }
  const series = [mensal, lotesMes, linhas.receita, linhas.imposto, linhas.comissao, linhas.taxaAdm, linhas.liquida];
  for (let t = 0; t < mensal.length; t++) for (const v of series) v[t] ??= 0;
  while (mensal.length && Math.abs(mensal[mensal.length - 1]) < 1e-6 && Math.abs(linhas.receita[mensal.length - 1]) < 1e-6) for (const v of series) v.pop();
  const com = mensal.map((x, t) => (x > 1e-6 ? t : -1)).filter((t) => t >= 0);
  const vend = lotesMes.map((x, t) => (x > 1e-9 ? t : -1)).filter((t) => t >= 0);
  return {
    mesBase: mesDeIndice(base), licenciamento: lic, mensal, lotesMes, total: soma(mensal), anual: porAno(mensal),
    primeiroMes: com.length ? com[0] : null, ultimoMes: com.length ? com[com.length - 1] : null,
    mesesDeVenda: vend.length ? vend[vend.length - 1] - vend[0] + 1 : 0,
    linhas,
    receita: soma(linhas.receita), imposto: soma(linhas.imposto), comissao: soma(linhas.comissao), taxaAdm: soma(linhas.taxaAdm), liquida: soma(linhas.liquida),
    participacao,
  };
}

/* Soma uma série mensal em períodos: 1 = mês a mês, 12 = ano a ano (ano 1 = meses 0 a 11 a partir da proposta). */
export function agrupar(mensal: number[], tamanho: number): number[] {
  const v: number[] = [];
  mensal.forEach((x, t) => { const i = Math.floor(t / tamanho); v[i] = (v[i] ?? 0) + x; });
  return v;
}

export function porAno(mensal: number[]): number[] {
  const v: number[] = [];
  mensal.forEach((x, t) => { const i = Math.floor(t / 12); v[i] = (v[i] ?? 0) + x; });
  return v;
}

/* Correção estimada pelo IPCA: o valor de cada mês, em reais de hoje, levado ao mês em que é recebido. */
export const corrigirPeloIpca = (mensal: number[], ipcaAno: number) => mensal.map((x, t) => x * Math.pow(1 + ipcaAno, t / 12));
export const fatorIpca = (ipcaAno: number, meses: number) => Math.pow(1 + ipcaAno, meses / 12);

/* ── Velocidade de venda ─────────────────────────────────────────────────────────────────────────────── */

/* Lotes por mês e prazo depois do lançamento, qualquer que seja o modo do cenário. */
export function ritmo(c: CenarioVenda, lotes: number) {
  const resto = Math.max(0, lotes * (1 - Math.min(1, c.lancPct)));
  if (c.modoRitmo === "ritmo") {
    const vm = Math.max(0, c.vendasMes);
    return { vendasMes: vm, prazoMeses: vm > 0 ? Math.ceil(resto / vm - 1e-9) : 0 };
  }
  const prazo = Math.max(1, Math.round(c.prazoMeses));
  return { vendasMes: resto / prazo, prazoMeses: prazo };
}

/* Limites da régua de velocidade: do cenário mais lento ao mais rápido cadastrados pela Young. */
export function limitesDeVelocidade(cenarios: Record<string, CenarioVenda>, lotes: number) {
  const lista = Object.values(cenarios);
  const lanc = lista.map((c) => c.lancPct), rit = lista.map((c) => ritmo(c, lotes).vendasMes);
  return { lancMin: Math.min(...lanc), lancMax: Math.max(...lanc), ritmoMin: Math.min(...rit), ritmoMax: Math.max(...rit) };
}

/* Muda o percentual vendido no lançamento e mantém o prazo de venda do resto: os lotes por mês se ajustam. */
export function comLancamento(c: CenarioVenda, lancPct: number, lotes: number): CenarioVenda {
  return { ...c, lancPct, modoRitmo: "prazo", prazoMeses: ritmo(c, lotes).prazoMeses || 1 };
}
/* Muda os lotes por mês e mantém o lançamento: o prazo se ajusta. */
export function comRitmo(c: CenarioVenda, vendasMes: number): CenarioVenda {
  return { ...c, modoRitmo: "ritmo", vendasMes };
}

/* ── Mercado ─────────────────────────────────────────────────────────────────────────────────────────── */

export interface Termometro { n: number; piso: number; teto: number; mediana: number; posicao: number; situacao: "abaixo" | "dentro" | "acima" }

/* Onde o valor por m² da proposta fica entre o menor e o maior valor por m² da pesquisa. */
export function termometro(amostras: Amostra[], valorM2: number): Termometro | null {
  const v = amostras.filter((x) => x.preco > 0 && x.tamanhoM2 > 0).map((x) => x.preco / x.tamanhoM2).sort((x, y) => x - y);
  if (!v.length) return null;
  const piso = v[0], teto = v[v.length - 1];
  const mediana = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  const posicao = teto > piso ? Math.min(1, Math.max(0, (valorM2 - piso) / (teto - piso))) : 0.5;
  return { n: v.length, piso, teto, mediana, posicao, situacao: valorM2 < piso ? "abaixo" : valorM2 > teto ? "acima" : "dentro" };
}

export interface ResultadoAderencia { financiado: number; parcela: number; rendaMinima: number; classes: string[]; classeParcial: string | null }

/* Parcela do financiamento → renda familiar mínima → classes que alcançam o lote.
   Classe "inteira": a renda de referência da classe cobre a renda mínima. A classe logo abaixo entra em parte. */
export function aderencia(valorLote: number, par: Aderencia): ResultadoAderencia {
  const financiado = valorLote * (1 - par.entradaPct);
  const parcela = parcelar(financiado, 0, par.prazoMeses, jurosMensal(par.jurosAno)).pm;
  const rendaMinima = par.comprometimento > 0 ? parcela / par.comprometimento : 0;
  const ordem = [...par.classes].sort((x, y) => y.rendaRef - x.rendaRef);
  const inteiras = ordem.filter((c) => c.rendaRef >= rendaMinima);
  const parcial = ordem.find((c) => c.rendaRef < rendaMinima) ?? null;
  return { financiado, parcela, rendaMinima, classes: inteiras.map((c) => c.nome), classeParcial: parcial ? parcial.nome : null };
}

/* ── Bloco opcional de custos de obra ────────────────────────────────────────────────────────────────── */

export function custosDeObra(c: NonNullable<PacoteCliente["custos"]>, pr: Produto) {
  const infraestrutura = c.porM2 !== null ? c.porM2 * pr.areaVendavel : (c.porLote ?? 0) * pr.lotes;
  const total = infraestrutura + c.obrasEspeciais;
  return { infraestrutura, obrasEspeciais: c.obrasEspeciais, total, porLote: pr.lotes > 0 ? total / pr.lotes : 0 };
}
