/* Motor de viabilidade de uma fase, num cenário. Mensal, em reais de hoje.
   Mês 0 = o mais cedo entre o lançamento e o início da obra.
   Convenções (as mesmas do planejamento estratégico):
   - parceiro: fração do recebido; imposto sobre a parte da Young; comissão e marketing no mês da venda,
     sobre o valor à vista, na parte da Young;
   - payback: meses do início da obra até o acumulado voltar a zero, contando o mês de retorno;
   - margem sobre o preço à vista (de tabela), não sobre o valor de contrato. */
import type { Base, Indicadores, Parametros, Premissas, PremissasCenario, Resultado, Series, VisaoInvestidor, VisaoTerrenista } from "./tipos";

const MAX_MESES = 1200;

export function indiceMes(m: string): number {
  const [a, b] = m.split("-").map(Number);
  return a * 12 + (b - 1);
}
export function mesDeIndice(i: number): string {
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
}
export function taxaMensal(taxaAno: number): number {
  return Math.pow(1 + taxaAno, 1 / 12) - 1;
}

/* Um fluxo de pagamento aplicado a uma venda de valor S à vista. */
export function parcelar(S: number, entrada: number, parcelas: number, jurosMes: number) {
  const n = Math.round(parcelas);
  if (n < 1) return { ent: S, pm: 0, n: 0, nominal: S };
  const ent = S * entrada;
  const fin = S - ent;
  const pm = jurosMes > 0 ? (fin * jurosMes) / (1 - Math.pow(1 + jurosMes, -n)) : fin / n;
  return { ent, pm, n, nominal: ent + n * pm };
}

/* Parte das vendas em cada tipo de financiamento, normalizada pela soma informada. */
export function partes(c: PremissasCenario): number[] {
  const w = c.fluxos.map((f) => Math.max(0, f.pct || 0));
  const s = w.reduce((a, b) => a + b, 0);
  return s > 0 ? w.map((x) => x / s) : w.map((_, i) => (i === 0 ? 1 : 0));
}

/* Grandezas derivadas das premissas: lotes, área, preço, parte do terrenista e custo de obra. */
export function resolver(p: Premissas): Base {
  const estimado = p.produtoModo === "estimado";
  const areaVendavel = estimado ? p.areaTotalHa * 10000 * p.aproveitamento : p.areaVendavel;
  const lotes = Math.max(0, estimado ? (p.tamanhoLote > 0 ? Math.floor(areaVendavel / p.tamanhoLote + 1e-9) : 0) : p.lotes);
  const areaLote = lotes > 0 ? areaVendavel / lotes : 0;
  const precoLote = p.precoModo === "m2" ? p.precoM2 * areaLote : p.precoLote;
  const fisica = p.terrenistaModo === "fisica";
  const lotesTerrenista = fisica ? Math.min(lotes, Math.round(lotes * p.parceiroPct)) : 0;
  const lotesVenda = lotes - lotesTerrenista;
  const obraTotal =
    p.obraCustoModo === "lote" ? p.obraPorLote * lotes
    : p.obraCustoModo === "m2" ? p.obraPorM2 * areaVendavel
    : p.obraCustoModo === "itens" ? p.obraItens.reduce((a, i) => a + (i.valor || 0), 0)
    : p.obraTotal;
  const lim = (x: number) => Math.min(1, Math.max(0, x || 0));
  const pctFinanceira = fisica ? 0 : lim(p.parceiroPct);
  const pctInvestidor = Math.min(lim(p.investidorPct), 1 - pctFinanceira);
  const pctYoung = 1 - pctFinanceira - pctInvestidor;
  return {
    lotes, lotesTerrenista, lotesVenda, areaVendavel, areaLote, precoLote,
    precoM2: areaLote > 0 ? precoLote / areaLote : 0,
    vgvTotal: lotes * precoLote, vgvVenda: lotesVenda * precoLote,
    pctFinanceira, pctInvestidor, pctYoung,
    fatorYoung: pctYoung + pctFinanceira * lim(p.terrenistaTaxaAdm) + pctInvestidor * lim(p.investidorTaxaAdm),
    areaGlebaHa: Math.max(0, p.areaTotalHa || 0),
    marketingTotal: Math.max(0, p.marketingPct || 0) * lotes * precoLote,
    desembolsosTotal: (p.desembolsos ?? []).reduce((a, x) => a + Math.max(0, x.valor || 0), 0),
    obraTotal,
  };
}

/* Lotes vendidos em cada mês, contados a partir do mês de início das vendas. */
export function cronogramaDeVendas(lotesVenda: number, c: PremissasCenario): number[] {
  const v: number[] = [];
  let resto = lotesVenda;
  if (c.modoRitmo === "manual") {
    for (const x of c.vendasManuais ?? []) {
      const q = Math.min(Math.max(0, x || 0), resto);
      v.push(q);
      resto -= q;
    }
    while (v.length && v[v.length - 1] === 0) v.pop();
    return v;
  }
  let L = 0;
  if (c.lancPct > 0) {
    L = Math.max(1, Math.round(c.lancMeses));
    const q = (lotesVenda * Math.min(1, c.lancPct)) / L;
    for (let k = 0; k < L; k++) v.push(q);
    resto -= q * L;
  }
  const ritmo = c.modoRitmo === "prazo" ? resto / Math.max(1, Math.round(c.prazoMeses)) : c.vendasMes;
  while (resto > 1e-9 && ritmo > 0 && v.length < MAX_MESES) {
    const q = Math.min(ritmo, resto);
    v.push(q);
    resto -= q;
  }
  return v;
}

/* Pesos do desembolso da obra por mês (somam 1). */
export function pesosDaObra(p: Premissas): number[] {
  const d = Math.max(1, Math.round(p.obraMeses));
  if (p.obraModo === "cronograma") {
    const w = Array.from({ length: d }, (_, i) => Math.max(0, p.cronograma[i] ?? 0));
    const soma = w.reduce((a, b) => a + b, 0);
    if (soma > 0) return w.map((x) => x / soma);
  }
  return Array.from({ length: d }, () => 1 / d);
}

const zeros = (n: number) => new Array<number>(n).fill(0);
const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);
function acumular(v: number[]): number[] {
  let x = 0;
  return v.map((y) => (x += y));
}

export function vpl(f: number[], d: number): number {
  let x = 0;
  for (let t = 0; t < f.length; t++) x += f[t] / Math.pow(1 + d, t);
  return x;
}

/* TIR mensal por bisseção; null quando o fluxo não troca de sinal. */
export function tirMensal(f: number[]): number | null {
  if (!f.some((x) => x < 0) || !f.some((x) => x > 0)) return null;
  // Com taxa negativa, 1/(1+r)^t estoura o limite numérico em fluxo longo (0,05^-237 já é infinito) e a
  // soma vira "infinito menos infinito". Para r < 0 soma-se f[t]·(1+r)^(n−t), que tem o mesmo sinal do
  // VPL (é o VPL multiplicado por (1+r)^n) e só usa potências de um número menor que 1.
  const n = f.length - 1;
  const g = (r: number) => {
    if (r >= 0) return vpl(f, r);
    const x = 1 + r;
    let s = 0;
    for (let t = 0; t <= n; t++) s = s * x + f[t]; // Horner: f[0]·x^n + f[1]·x^(n−1) + … + f[n]
    return s;
  };
  let lo = -0.95, hi = 1;
  let flo = g(lo), fhi = g(hi);
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || flo * fhi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = g(mid);
    if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}

/* Exposição (ponto mais baixo do acumulado) e payback desde o início da obra. */
function exposicaoEPayback(ac: number[], mesObra: number) {
  let tmin = 0;
  for (let t = 1; t < ac.length; t++) if (ac[t] < ac[tmin]) tmin = t;
  if (!ac.length || ac[tmin] >= 0) return { exposicao: 0, mes: null as number | null, payback: 0 as number | null };
  let payback: number | null = null;
  for (let u = tmin; u < ac.length; u++) if (ac[u] >= 0) { payback = u - mesObra + 1; break; }
  return { exposicao: -ac[tmin], mes: tmin, payback };
}

export function indicadoresDoFluxo(f: number[], mesObra: number, d: number) {
  const nominal = exposicaoEPayback(acumular(f), mesObra);
  const desc = exposicaoEPayback(acumular(f.map((x, t) => x / Math.pow(1 + d, t))), mesObra);
  const valor = vpl(f, d);
  const tm = tirMensal(f);
  const lucro = soma(f);
  return {
    exposicao: nominal.exposicao,
    mesExposicao: nominal.mes,
    payback: nominal.payback,
    paybackDescontado: desc.payback,
    vpl: valor,
    tir: tm === null ? null : Math.pow(1 + tm, 12) - 1,
    roi: nominal.exposicao > 0 ? lucro / nominal.exposicao : null,
    roiVP: desc.exposicao > 0 ? valor / desc.exposicao : null,
  };
}

export function calcular(p: Premissas, c: PremissasCenario, par: Parametros): Resultado {
  // Mês 0: o mais cedo entre o lançamento, o início da obra e o primeiro desembolso planejado (ex.: parcela da área)
  const outros = (p.desembolsos ?? []).filter((x) => x.valor > 0 && /^\d{4}-\d{2}$/.test(x.mes));
  const base = Math.min(indiceMes(p.mesLancamento), indiceMes(p.mesInicioObra), ...outros.map((x) => indiceMes(x.mes)));
  const tL = indiceMes(p.mesLancamento) - base;
  const tO = indiceMes(p.mesInicioObra) - base;
  const d = taxaMensal(par.taxaDescontoAno);
  const b = resolver(p);
  const vendas = cronogramaDeVendas(b.lotesVenda, c);
  const pesos = pesosDaObra(p);
  const pcts = partes(c);
  const vista = Math.min(1, Math.max(0, c.vistaPct || 0));
  const maiorPrazo = vista < 1 ? Math.max(0, ...c.fluxos.map((f, k) => (pcts[k] > 0 ? Math.round(f.parcelas) : 0))) : 0;
  const mk1 = Math.max(0, Math.round(p.marketingMeses1 || 0)), mk2 = Math.max(0, Math.round(p.marketingMeses2 || 0));
  const tE = tO + Math.max(0, Math.round(p.investidorMesEntrada || 0));
  const N = Math.min(MAX_MESES, Math.max(tL + vendas.length + maiorPrazo, tO + pesos.length + 1, tL + mk1 + mk2, tE + 1,
    ...outros.map((x) => indiceMes(x.mes) - base + (Math.max(1, Math.round(x.parcelas || 1)) - 1) * Math.max(1, Math.round(x.intervalo || 1)) + 1)) + 1);

  const s: Series = {
    lotes: zeros(N), vendasVista: zeros(N), vendasNominal: zeros(N), vendasVP: zeros(N), recebido: zeros(N),
    parceiro: zeros(N), imposto: zeros(N), comissao: zeros(N), investidor: zeros(N), taxaAdm: zeros(N), liquidoVendas: zeros(N),
    marketing: zeros(N), obra: zeros(N), aporte: zeros(N), desembolsos: zeros(N), estoque: zeros(N), fluxoTerrenista: zeros(N), fluxoInvestidor: zeros(N),
    overhead: zeros(N), fluxo: zeros(N), fluxoLiquido: zeros(N), acumulado: [], acumuladoLiquido: [],
  };
  const add = (v: number[], t: number, x: number) => { if (t >= 0 && t < N) v[t] += x; };

  vendas.forEach((q, k) => {
    const t = tL + k;
    if (q <= 0 || t >= N) return;
    const S = q * b.precoLote;
    s.lotes[t] += q;
    s.vendasVista[t] += S;
    // parte paga à vista: entra inteira no mês da venda
    s.vendasNominal[t] += S * vista;
    s.vendasVP[t] += S * vista;
    s.recebido[t] += S * vista;
    c.fluxos.forEach((f, i) => {
      if (!(pcts[i] > 0) || vista >= 1) return;
      const r = parcelar(S * (1 - vista) * pcts[i], f.entrada, f.parcelas, f.jurosMes);
      s.vendasNominal[t] += r.nominal;
      s.vendasVP[t] += r.ent + (d > 0 ? (r.pm * (1 - Math.pow(1 + d, -r.n))) / d : r.pm * r.n);
      add(s.recebido, t, r.ent);
      for (let j = 1; j <= r.n; j++) add(s.recebido, t + j, r.pm);
    });
  });

  pesos.forEach((w, j) => add(s.obra, tO + j, b.obraTotal * w));

  // Outros desembolsos planejados: parcelas iguais a partir do mês informado. Saem só do caixa da Young.
  for (const x of outros) {
    const n = Math.max(1, Math.round(x.parcelas || 1)), passo = Math.max(1, Math.round(x.intervalo || 1));
    for (let k = 0; k < n; k++) add(s.desembolsos, indiceMes(x.mes) - base + k * passo, x.valor / n);
  }

  // Marketing: orçamento sobre o VGV de todos os lotes, pago pela Young, gasto em duas etapas a partir do
  // início das vendas (na planilha da Aurora: metade em 6 meses, metade nos 12 seguintes).
  if (b.marketingTotal > 0) {
    const parte1 = mk1 > 0 ? (mk2 > 0 ? Math.min(1, Math.max(0, p.marketingParte1 || 0)) : 1) : 0;
    for (let j = 0; j < mk1; j++) add(s.marketing, tL + j, (b.marketingTotal * parte1) / mk1);
    if (mk2 > 0) for (let j = 0; j < mk2; j++) add(s.marketing, tL + mk1 + j, (b.marketingTotal * (1 - parte1)) / mk2);
    if (mk1 === 0 && mk2 === 0) add(s.marketing, tL, b.marketingTotal);
  }

  // Investidor: o aporte paga a obra a partir do mês de entrada; o que sobrar depois do fim da obra fica no caixa
  // do projeto. Em troca, ele recebe a sua parte da entrada líquida, menos a taxa de administração.
  const aporteTotal = b.pctInvestidor > 0 || p.investidorAporte > 0 ? Math.max(0, p.investidorAporte || 0) : 0;
  if (aporteTotal > 0) {
    let saldo = 0;
    const fimObra = tO + pesos.length;
    for (let t = tE; t < N && (saldo > 0 || t === tE); t++) {
      if (t === tE) saldo = aporteTotal;
      const uso = t >= fimObra ? saldo : Math.min(saldo, s.obra[t]);
      s.aporte[t] = uso;
      saldo -= uso;
    }
    add(s.fluxoInvestidor, tE, -aporteTotal);
  }

  // Taxa de condomínio ou associação dos lotes da Young ainda em estoque, pelo estoque no fim de cada mês.
  // Vai do início escolhido (conclusão da obra ou início das vendas) até o último lote vendido; se o ritmo
  // informado não vende tudo, a taxa dos lotes que sobram segue até o fim do horizonte calculado.
  if (p.taxaEstoqueMes > 0) {
    const ini = p.taxaEstoqueInicio === "lancamento" ? tL : tO + pesos.length;
    const vendeTudo = soma(vendas) >= b.lotesVenda - 1e-9;
    let vendidos = 0;
    for (let t = 0; t < (vendeTudo ? Math.min(N, tL + vendas.length) : N); t++) {
      vendidos += s.lotes[t];
      if (t >= ini) s.estoque[t] = Math.max(0, b.lotesVenda - vendidos) * p.taxaEstoqueMes;
    }
  }

  // Custo fixo da matriz, do mês 0 ao fim da obra. Rateio: mesmo critério da contabilidade gerencial,
  // VGV de tabela entre os empreendimentos com obra não concluída. Manual: valor mensal informado na fase.
  const fatia = b.vgvTotal > 0 ? b.vgvTotal / (b.vgvTotal + Math.max(0, par.vgvDemaisEmObra)) : 0;
  const fixoMes = p.custoFixoModo === "manual" ? p.custoFixoMensal : par.overheadMensal * fatia;
  for (let t = 0; t < Math.min(N, tO + pesos.length); t++) s.overhead[t] = fixoMes;

  // Entrada líquida do mês = recebido − imposto − comissão. Ela é repartida entre Young, terrenista (permuta
  // financeira) e investidor; a Young retém a taxa de administração da parte de cada um.
  const admT = Math.min(1, Math.max(0, p.terrenistaTaxaAdm || 0)), admI = Math.min(1, Math.max(0, p.investidorTaxaAdm || 0));
  for (let t = 0; t < N; t++) {
    const R = s.recebido[t], S = s.vendasVista[t];
    const el = R * (1 - p.impostoPct) - S * p.comissaoPct;
    s.parceiro[t] = R * b.pctFinanceira;
    s.investidor[t] = R * b.pctInvestidor;
    s.imposto[t] = R * b.pctYoung * p.impostoPct;
    s.comissao[t] = S * b.pctYoung * p.comissaoPct;
    s.taxaAdm[t] = el * (b.pctFinanceira * admT + b.pctInvestidor * admI);
    s.liquidoVendas[t] = R - s.parceiro[t] - s.investidor[t] - s.imposto[t] - s.comissao[t] + s.taxaAdm[t];
    s.fluxoTerrenista[t] = el * b.pctFinanceira * (1 - admT);
    s.fluxoInvestidor[t] += el * b.pctInvestidor * (1 - admI);
    s.fluxo[t] = s.liquidoVendas[t] - s.marketing[t] - s.obra[t] + s.aporte[t] - s.desembolsos[t] - s.estoque[t];
    s.fluxoLiquido[t] = s.fluxo[t] - s.overhead[t];
  }
  s.acumulado = acumular(s.fluxo);
  s.acumuladoLiquido = acumular(s.fluxoLiquido);

  const lotesVendidos = soma(s.lotes);
  const totais = {
    lotesVendidos,
    lotesNaoVendidos: Math.max(0, b.lotesVenda - lotesVendidos),
    vgvVista: soma(s.vendasVista),
    vgvNominal: soma(s.vendasNominal),
    vgvVP: soma(s.vendasVP),
    recebido: soma(s.recebido),
    parceiro: soma(s.parceiro),
    imposto: soma(s.imposto),
    comissao: soma(s.comissao),
    investidor: soma(s.investidor),
    taxaAdm: soma(s.taxaAdm),
    marketing: soma(s.marketing),
    obra: soma(s.obra),
    aporte: soma(s.aporte),
    desembolsos: soma(s.desembolsos),
    estoque: soma(s.estoque),
    lucroBruto: soma(s.fluxo),
    overhead: soma(s.overhead),
    lucroLiquido: soma(s.fluxoLiquido),
  };

  const bruto = indicadoresDoFluxo(s.fluxo, tO, d);
  const liq = indicadoresDoFluxo(s.fluxoLiquido, tO, d);
  // A taxa do estoque depende do ritmo de venda, então a margem passa a variar por cenário quando ela existe.
  const margemBruta = margemSobrePreco(p) - (b.vgvTotal > 0 ? totais.estoque / b.vgvTotal : 0);
  let contrato = b.precoLote * vista, ate36 = b.precoLote * vista;
  c.fluxos.forEach((f, i) => {
    if (!(pcts[i] > 0) || vista >= 1) return;
    const r = parcelar(b.precoLote * (1 - vista) * pcts[i], f.entrada, f.parcelas, f.jurosMes);
    contrato += r.nominal;
    ate36 += r.ent + r.pm * Math.min(r.n, 36);
  });

  const ind: Indicadores = {
    margemBruta,
    margemLiquida: b.vgvTotal > 0 ? margemBruta - totais.overhead / b.vgvTotal : null,
    exposicao: bruto.exposicao,
    payback: bruto.payback,
    paybackDescontado: bruto.paybackDescontado,
    vpl: bruto.vpl,
    tir: bruto.tir,
    roi: bruto.roi,
    roiVP: bruto.roiVP,
    curtoPrazo: contrato > 0 ? ate36 / contrato : null,
    exposicaoLiq: liq.exposicao,
    paybackLiq: liq.payback,
    paybackDescontadoLiq: liq.paybackDescontado,
    vplLiq: liq.vpl,
    tirLiq: liq.tir,
    roiLiq: liq.roi,
    roiVPLiq: liq.roiVP,
    mesExposicao: bruto.mesExposicao,
  };

  // Visão do terrenista: na permuta financeira, o que ele recebe; na física, o valor à vista dos lotes dele.
  const fisica = p.terrenistaModo === "fisica";
  const resTerr = fisica ? b.lotesTerrenista * b.precoLote : soma(s.fluxoTerrenista);
  const terrenista: VisaoTerrenista = {
    modo: p.terrenistaModo,
    resultado: resTerr,
    vpl: fisica ? null : vpl(s.fluxoTerrenista, d),
    porHectare: b.areaGlebaHa > 0 ? resTerr / b.areaGlebaHa : null,
    lotes: b.lotesTerrenista,
  };
  let investidor: VisaoInvestidor | null = null;
  if (aporteTotal > 0 || b.pctInvestidor > 0) {
    const i = indicadoresDoFluxo(s.fluxoInvestidor, tE, d);
    investidor = { aporte: aporteTotal, resultado: soma(s.fluxoInvestidor), vpl: i.vpl, tir: i.tir, payback: i.payback, roi: i.roi };
  }

  return { meses: Array.from({ length: N }, (_, t) => mesDeIndice(base + t)), mesObra: tO, base: b, series: s, totais, ind, terrenista, investidor };
}

/* Margem bruta sobre o preço do lote, antes da taxa do estoque, a preços à vista: entrada líquida das vendas
   (menos comissão e imposto) na parte que fica com a Young, incluídas as taxas de administração que ela retém,
   menos o orçamento de marketing e a obra, mais o aporte do investidor. A base é sempre o VGV de todos os lotes
   da fase, para que permuta física e financeira de mesmo percentual deem a mesma margem. */
export function margemSobrePreco(p: Premissas): number {
  const b = resolver(p);
  if (!(b.vgvTotal > 0)) return 0;
  const aporte = b.pctInvestidor > 0 || p.investidorAporte > 0 ? Math.max(0, p.investidorAporte || 0) : 0;
  return ((1 - p.comissaoPct - p.impostoPct) * b.fatorYoung * b.vgvVenda - b.marketingTotal - b.obraTotal - b.desembolsosTotal + aporte) / b.vgvTotal;
}
