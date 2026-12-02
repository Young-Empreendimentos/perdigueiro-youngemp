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
import type { Aderencia, Ajustes, Amostra, CenarioVenda, Deducoes, Distratos, Etapa, Faixa, Impostos, OutraDeducao, PacoteCliente } from "./tipos";

/* Campos que o cálculo usa: existem com o mesmo nome na Proposta e no PacoteCliente. */
export type BaseCalculo = Pick<
  PacoteCliente,
  "tipo" | "permutaPct" | "areaGlebaM2" | "aproveitamento" | "tamanhoLote" | "valorM2" | "fases" | "deducoes" | "cronograma" | "dataProposta" | "distratos"
>;

const PARAMETROS: Parametros = { taxaDescontoAno: 0, overheadMensal: 0, vgvDemaisEmObra: 0 };
const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);

export const somaDosImpostos = (i: Impostos) => i.pis + i.cofins + i.csll + i.irpj + i.irpjAdicional;
/* Imposto sobre o recebido: no RET, a alíquota única; no lucro presumido, a soma da composição. */
export const impostoTotal = (d: Deducoes) => (d.regime === "ret" ? d.retPct : somaDosImpostos(d.impostos));
/* As outras deduções que entram na conta: com nome e percentual maior que zero. */
export const outrasDeducoes = (d: Deducoes): OutraDeducao[] => (d.outras ?? []).filter((o) => o.pct !== null && o.pct > 0 && o.nome.trim() !== "");
/* As que só constam nas condições: com nome e sem percentual. Não descontam nada nas projeções. */
export const deducoesSemPercentual = (d: Deducoes): OutraDeducao[] => (d.outras ?? []).filter((o) => o.pct === null && o.nome.trim() !== "");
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
  ultimoMes: number | null;   // último mês com recebimento (com distratos: até 99,5% do total)
  mesesDeVenda: number;       // do primeiro ao último lote vendido (com distratos: até 99% dos contratos)
  /* Da receita do empreendimento até a parte do proprietário, mês a mês (mesmos meses de `mensal`):
     receita total − impostos − comissão − taxa de administração = receita líquida;
     receita líquida × participação = distribuição ao proprietário (= `mensal`). */
  linhas: LinhasDoFluxo;
  /* As mesmas linhas, somadas no período. */
  receita: number;            // tudo o que os compradores pagam ao empreendimento
  imposto: number;            // sobre o recebido
  comissao: number;           // sobre o valor do lote, no mês da venda
  taxaAdm: number;            // sobre o recebido, depois de impostos e comissão
  outras: number[];           // cada uma das outras deduções (marketing etc.), na ordem de outrasDeducoes(p.deducoes)
  liquida: number;            // receita − devoluções − impostos − comissão − custos de distrato − outras deduções − taxa de administração
  participacao: number;       // parte do proprietário na receita líquida (a taxa de permuta)
  /* Distratos (só quando ligados na proposta; senão tudo zero e razão 1). */
  razaoVenda: number;         // contratos assinados ÷ lotes, usada no cálculo
  distratosMes: number[];     // lotes distratados em cada mês
  distratos: number;          // lotes distratados no período
  devolucao: number;          // devolvido aos compradores que distrataram
  custoDistrato: number;      // tabelionato, registro, leiloeiro etc.
}
export interface LinhasDoFluxo {
  receita: number[]; devolucao: number[]; imposto: number[]; comissao: number[]; custoDistrato: number[]; outras: number[][]; taxaAdm: number[]; liquida: number[];
}

/* Os distratos valem para este cálculo? Só se estiverem ligados na proposta e a razão de venda do cenário passar de 1. */
export function distratosDoCenario(p: BaseCalculo, c: CenarioVenda): { d: Distratos; razao: number } | null {
  const d = p.distratos;
  const razao = c.razaoVenda ?? 1;
  return d && d.ativo !== false && razao > 1 + 1e-9 ? { d, razao: Math.min(razao, 3) } : null;
}

/* Vendas com distratos. `plano` são os lotes vendidos por mês sem distratos (do motor). O ritmo de venda é o mesmo,
   agora de vendas brutas: de cada venda, a fração 1 − 1/razão é desfeita `ateDistrato` meses depois, o lote volta ao
   estoque `ateRevenda` meses depois disso e é vendido de novo, no ritmo do cenário. Assim o total de contratos tende
   a lotes × razão e o prazo para vender tudo estica. Quando resta menos de meio lote por vender, as vendas deixam de
   ser desfeitas, para a conta terminar. */
export function vendasComDistratos(plano: number[], ritmoDepois: number, razao: number, ateDistrato: number, ateRevenda: number) {
  const fracao = 1 - 1 / razao;
  const m = Math.max(1, Math.round(ateDistrato)), volta = m + Math.max(0, Math.round(ateRevenda));
  const brutas: number[] = [], desfeitas: number[] = [], retorno: number[] = [];
  const ritmo = ritmoDepois > 0 ? ritmoDepois : Math.max(...plano, 1);
  let estoque = soma(plano), aguardando = 0;
  for (let t = 0; t < 720; t++) {
    const chegou = retorno[t] ?? 0;
    estoque += chegou;
    aguardando -= chegou;
    if (estoque + aguardando < 1e-6) break;
    const venda = Math.min(t < plano.length ? Math.max(0, plano[t]) : ritmo, estoque);
    const desfeita = estoque + aguardando < 0.5 ? 0 : venda * fracao;
    estoque -= venda;
    brutas[t] = venda;
    desfeitas[t] = desfeita;          // vendidas no mês t que serão desfeitas em t + m
    if (desfeita > 0) { retorno[t + volta] = (retorno[t + volta] ?? 0) + desfeita; aguardando += desfeita; }
  }
  return { brutas, desfeitas, mesesAteDistrato: m };
}

/* Permuta financeira: recebimentos do proprietário num cenário de vendas.
   Sem distratos, é o resultado do motor de viabilidade. Com distratos (opcional), o motor calcula os contratos que
   ficam, com as vendas mês a mês vindas de vendasComDistratos, e os contratos desfeitos entram por cima: o comprador
   paga `recebidoPct` do lote, em parcelas iguais, da venda até o distrato; no distrato devolve-se a parte não retida
   e pagam-se os custos; da comissão de uma venda desfeita só se paga a parte `comissaoPagaPct` (o resto é cancelado). */
export function fluxoFinanceira(p: BaseCalculo, a: Ajustes, c: CenarioVenda): FluxoFinanceira {
  const lic = mesesLicenciamento(p.cronograma);
  const base = indiceMes(p.dataProposta.slice(0, 7));
  const cen = cenarioDoMotor(c);
  const dz = distratosDoCenario(p, c);
  const mensal: number[] = [], lotesMes: number[] = [], distratosMes: number[] = [];
  const extras = outrasDeducoes(p.deducoes);
  const linhas: LinhasDoFluxo = { receita: [], devolucao: [], imposto: [], comissao: [], custoDistrato: [], outras: extras.map(() => []), taxaAdm: [], liquida: [] };
  const mais = (v: number[], t: number, x: number) => { v[t] = (v[t] ?? 0) + x; };
  let participacao = p.permutaPct;
  const imp = impostoTotal(p.deducoes), com = p.deducoes.comissao, adm = p.deducoes.taxaAdm;
  const lote = valorDoLote(a);
  // Uma linha da planilha a partir do que entrou e saiu no mês; devolve a receita líquida.
  // `comissionado`: valor de venda sobre o qual se paga comissão. `vgv`: valor de venda dos contratos que ficam, base
  // das outras deduções "sobre a venda" (marketing): venda desfeita não conta, para a soma dar o VGV.
  const lancar = (t: number, rec: number, dev: number, comissionado: number, custo: number, vgv: number) => {
    const i = (rec - dev) * imp, c0 = comissionado * com;
    let o = 0;
    extras.forEach((x, n) => { const v = (x.base === "venda" ? vgv : rec - dev) * (x.pct ?? 0); mais(linhas.outras[n], t, v); o += v; });
    const tx = (rec - dev - i - c0 - custo - o) * adm;
    mais(linhas.receita, t, rec);
    mais(linhas.devolucao, t, dev);
    mais(linhas.imposto, t, i);
    mais(linhas.comissao, t, c0);
    mais(linhas.custoDistrato, t, custo);
    mais(linhas.taxaAdm, t, tx);
    mais(linhas.liquida, t, rec - dev - i - c0 - custo - o - tx);
    return rec - dev - i - c0 - custo - o - tx;
  };
  for (const f of partesDasFases(p)) {
    const ini = lic + f.defasagem;
    const prem = premissas(p, a, f.parte, "financeira", mesDeIndice(base + ini));
    let r = calcular(prem, cen, PARAMETROS);
    participacao = r.base.pctFinanceira;
    let brutas = r.series.lotes, desfeitas: number[] = [], m = 0;
    if (dz) {
      const plano = r.series.lotes.slice(0, r.series.lotes.reduce((u, x, k) => (x > 1e-9 ? k + 1 : u), 0));
      const v = vendasComDistratos(plano, ritmo(c, soma(plano)).vendasMes, dz.razao, dz.d.mesesAteDistrato, dz.d.mesesAteRevenda);
      brutas = v.brutas; desfeitas = v.desfeitas; m = v.mesesAteDistrato;
      // O motor calcula só os contratos que ficam.
      r = calcular(prem, { ...cen, modoRitmo: "manual", vendasManuais: brutas.map((x, k) => x - (desfeitas[k] ?? 0)) }, PARAMETROS);
    }
    r.series.fluxoTerrenista.forEach((x, k) => {
      const vendido = r.series.vendasVista[k] ?? 0;
      const liquida = lancar(ini + k, r.series.recebido[k] ?? 0, 0, vendido, 0, vendido);
      // Sem outras deduções, vale o número do motor; com elas, a parte do proprietário sobre a receita líquida.
      mais(mensal, ini + k, extras.length ? participacao * liquida : x);
    });
    brutas.forEach((x, k) => mais(lotesMes, ini + k, x));
    if (dz) {
      desfeitas.forEach((q, k) => {
        if (!(q > 0)) return;
        const valor = q * lote, pago = valor * dz.d.recebidoPct;
        // Na venda: a parte da comissão que chega a ser paga. Da venda ao distrato: o que o comprador paga.
        // No distrato: devolução e custos.
        const comissionado = valor * Math.min(1, Math.max(0, dz.d.comissaoPagaPct ?? 1));
        for (let j = 0; j < m; j++) mais(mensal, ini + k + j, participacao * lancar(ini + k + j, pago / m, 0, j === 0 ? comissionado : 0, 0, 0));
        mais(mensal, ini + k + m, participacao * lancar(ini + k + m, 0, pago * (1 - dz.d.retencaoPct), 0, valor * dz.d.custoPct, 0));
        mais(distratosMes, ini + k + m, q);
      });
    }
  }
  const series = [mensal, lotesMes, distratosMes, linhas.receita, linhas.devolucao, linhas.imposto, linhas.comissao, linhas.custoDistrato, ...linhas.outras, linhas.taxaAdm, linhas.liquida];
  const n = Math.max(...series.map((v) => v.length));
  for (let t = 0; t < n; t++) for (const v of series) v[t] ??= 0;
  const vazio = (t: number) => Math.abs(mensal[t]) < 1e-6 && Math.abs(linhas.receita[t]) < 1e-6 && Math.abs(linhas.devolucao[t]) < 1e-6 && lotesMes[t] < 1e-9 && distratosMes[t] < 1e-9;
  while (mensal.length && vazio(mensal.length - 1)) for (const v of series) v.pop();
  const comValor = mensal.map((x, t) => (x > 1e-6 ? t : -1)).filter((t) => t >= 0);
  const vend = lotesMes.map((x, t) => (x > 1e-6 ? t : -1)).filter((t) => t >= 0);
  // Com distratos, as revendas se arrastam em quantidades cada vez menores: o prazo de venda conta até 99% dos contratos.
  // O último repasse, do mesmo jeito, conta até 99,5% do total a receber.
  let fimVendas = vend.length ? vend[vend.length - 1] : 0;
  let ultimoMes = comValor.length ? comValor[comValor.length - 1] : null;
  if (dz && vend.length) {
    const ate = (serie: number[], parte: number) => { const alvo = parte * soma(serie); let ac = 0; return serie.findIndex((x) => (ac += x) >= alvo - 1e-9); };
    fimVendas = ate(lotesMes, 0.99);
    if (ultimoMes !== null && soma(mensal) > 0) ultimoMes = ate(mensal, 0.995);
  }
  return {
    mesBase: mesDeIndice(base), licenciamento: lic, mensal, lotesMes, total: soma(mensal), anual: porAno(mensal),
    primeiroMes: comValor.length ? comValor[0] : null, ultimoMes,
    mesesDeVenda: vend.length ? fimVendas - vend[0] + 1 : 0,
    linhas,
    receita: soma(linhas.receita), imposto: soma(linhas.imposto), comissao: soma(linhas.comissao), taxaAdm: soma(linhas.taxaAdm), liquida: soma(linhas.liquida),
    outras: linhas.outras.map(soma),
    participacao,
    razaoVenda: dz ? dz.razao : 1, distratosMes, distratos: soma(distratosMes), devolucao: soma(linhas.devolucao), custoDistrato: soma(linhas.custoDistrato),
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
