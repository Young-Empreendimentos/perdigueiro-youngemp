/* Testes do motor. Os números aqui são fictícios, só para testar a mecânica: não são premissas de empreendimento. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calcular, cronogramaDeVendas, margemSobrePreco, parcelar, partes, resolver, taxaMensal, tirMensal, vpl } from "./motor";
import { avaliar, CRITERIOS_PADRAO } from "./criterios";
import type { Parametros, Premissas, PremissasCenario } from "./tipos";

const cen: PremissasCenario = {
  lancPct: 0.3, lancMeses: 12, modoRitmo: "prazo", vendasMes: 0, prazoMeses: 27, vendasManuais: [], vistaPct: 0,
  fluxos: [
    { pct: 0.6, entrada: 0.2, parcelas: 60, jurosMes: 0 },
    { pct: 0.4, entrada: 0.1, parcelas: 100, jurosMes: 0.008 },
  ],
};
const prem: Premissas = {
  produtoModo: "quadro", lotes: 200, areaVendavel: 60000, areaTotalHa: 0, aproveitamento: 0, tamanhoLote: 0,
  precoModo: "lote", precoLote: 180000, precoM2: 0,
  mesLancamento: "2027-07", mesInicioObra: "2027-07", obraMeses: 30,
  obraCustoModo: "total", obraTotal: 14000000, obraPorLote: 0, obraPorM2: 0, obraItens: [], obraModo: "linear", cronograma: [],
  terrenistaModo: "financeira", parceiroPct: 0.25, terrenistaTaxaAdm: 0,
  investidorPct: 0, investidorAporte: 0, investidorTaxaAdm: 0, investidorMesEntrada: 0,
  comissaoPct: 0.08, marketingPct: 0, marketingMeses1: 6, marketingParte1: 0.5, marketingMeses2: 12, impostoPct: 0.06, ret: false,
  taxaEstoqueMes: 0, taxaEstoqueInicio: "fim_obra", custoFixoModo: "rateio", custoFixoMensal: 0,
  cenarios: { realista: cen },
};
const par: Parametros = { taxaDescontoAno: 0.07, overheadMensal: 0, vgvDemaisEmObra: 0 };

/* Saídas do modelo de caixa do planejamento estratégico (funções linha, fluxo, gates, margem e formato)
   para este mesmo caso fictício, gravadas em 17/11/2026. O modelo em si não fica no repositório, porque
   carrega números do planejamento; o que está aqui são só os resultados do caso de teste. */
const esperado: { liquido: number[]; obra: number[]; lotes: number[]; expo: number; payback: number; margem: number; ate36: number; contrato: number } =
  JSON.parse(readFileSync(new URL("./caso-de-referencia.json", import.meta.url), "utf8"));

describe("contra o modelo de referência do planejamento", () => {
  const r = calcular(prem, cen, par);

  it("caixa líquido das vendas e obra batem mês a mês", () => {
    expect(esperado.liquido.length).toBe(234);
    for (let t = 0; t < 234; t++) {
      expect(r.series.liquidoVendas[t] ?? 0).toBeCloseTo(esperado.liquido[t], 4);
      expect(r.series.obra[t] ?? 0).toBeCloseTo(esperado.obra[t], 4);
      expect(r.series.lotes[t] ?? 0).toBeCloseTo(esperado.lotes[t], 8);
    }
  });
  it("exposição, payback e margem batem", () => {
    expect(r.ind.exposicao).toBeCloseTo(-esperado.expo, 2);
    expect(r.ind.payback).toBe(esperado.payback);
    expect(r.ind.margemBruta).toBeCloseTo(esperado.margem, 10);
    expect(r.ind.margemBruta).toBeCloseTo(margemSobrePreco(prem), 12);
  });
  it("caixa de curto prazo e valor de contrato batem", () => {
    expect(r.ind.curtoPrazo).toBeCloseTo(esperado.ate36, 10);
    expect(r.totais.vgvNominal / prem.lotes).toBeCloseTo(esperado.contrato, 4);
  });
});

describe("mecânica", () => {
  it("tabela Price: valor presente das parcelas à taxa do contrato devolve o saldo", () => {
    const r = parcelar(100000, 0.2, 120, 0.01);
    const vp = r.pm * (1 - Math.pow(1.01, -120)) / 0.01;
    expect(vp).toBeCloseTo(80000, 6);
    expect(r.nominal).toBeGreaterThan(100000);
  });
  it("vende todos os lotes; ritmo e prazo se equivalem", () => {
    const porPrazo = cronogramaDeVendas(200, cen);
    expect(porPrazo.reduce((a, b) => a + b, 0)).toBeCloseTo(200, 9);
    expect(porPrazo.length).toBe(12 + 27);
    const porRitmo = cronogramaDeVendas(200, { ...cen, modoRitmo: "ritmo", vendasMes: 140 / 27 });
    expect(porRitmo.length).toBe(39);
  });
  it("vendas mês a mês: segue o informado e nunca passa do número de lotes", () => {
    const manual = cronogramaDeVendas(200, { ...cen, modoRitmo: "manual", vendasManuais: [50, 0, 30, 200, 10] });
    expect(manual).toEqual([50, 0, 30, 120]);
    const r = calcular(prem, { ...cen, modoRitmo: "manual", vendasManuais: [50, 0, 30] }, par);
    expect(r.totais.lotesVendidos).toBe(80);
    expect(r.totais.lotesNaoVendidos).toBe(120);
  });
  it("produto estimado: lotes pelo aproveitamento da gleba; preço e obra por m²", () => {
    const p: Premissas = { ...prem, produtoModo: "estimado", areaTotalHa: 10, aproveitamento: 0.55, tamanhoLote: 300,
      precoModo: "m2", precoM2: 600, obraCustoModo: "m2", obraPorM2: 200 };
    const b = resolver(p);
    expect(b.areaVendavel).toBeCloseTo(55000, 6);
    expect(b.lotes).toBe(183);                       // 55.000 m² ÷ 300 m², arredondado para baixo
    expect(b.vgvTotal).toBeCloseTo(55000 * 600, 4);  // preço por m² × área vendável
    expect(b.obraTotal).toBeCloseTo(55000 * 200, 4);
    expect(resolver({ ...p, obraCustoModo: "lote", obraPorLote: 70000 }).obraTotal).toBe(183 * 70000);
    expect(resolver({ ...p, obraCustoModo: "itens", obraItens: [{ nome: "Terraplanagem", valor: 3e6 }, { nome: "Pavimentação", valor: 5e6 }] }).obraTotal).toBe(8e6);
  });
  it("permuta física: a Young vende só os seus lotes, fica com todo o recebido e paga a obra inteira", () => {
    const fis = calcular({ ...prem, terrenistaModo: "fisica" }, cen, par);
    expect(fis.base.lotesTerrenista).toBe(50);
    expect(fis.totais.lotesVendidos).toBeCloseTo(150, 9);
    expect(fis.totais.parceiro).toBe(0);
    expect(fis.totais.obra).toBeCloseTo(14000000, 2);
    expect(fis.ind.margemBruta).toBeCloseTo((0.86 * 150 * 180000 - 14000000) / (200 * 180000), 12);
    // com as mesmas deduções, permuta física e financeira de 25% dão a mesma margem sobre o preço
    const fin = calcular(prem, cen, par);
    expect(fis.ind.margemBruta).toBeCloseTo(fin.ind.margemBruta! , 12);
  });
  it("três tipos de financiamento: partes normalizadas pela soma", () => {
    const c3: PremissasCenario = { ...cen, fluxos: [
      { pct: 0.5, entrada: 0.2, parcelas: 120, jurosMes: 0.01 },
      { pct: 0.3, entrada: 0.15, parcelas: 60, jurosMes: 0 },
      { pct: 0.2, entrada: 1, parcelas: 0, jurosMes: 0 },
    ] };
    expect(partes(c3)).toEqual([0.5, 0.3, 0.2]);
    const r = calcular(prem, c3, par);
    const esperado = 0.5 * parcelar(180000, 0.2, 120, 0.01).nominal + 0.3 * 180000 + 0.2 * 180000;
    expect(r.totais.vgvNominal / 200).toBeCloseTo(esperado, 4);
    expect(partes({ ...cen, fluxos: [{ ...c3.fluxos[0], pct: 1 }, { ...c3.fluxos[1], pct: 1 }] })).toEqual([0.5, 0.5]);
  });
  it("taxa de condomínio do estoque: lotes não vendidos × taxa, a partir do fim da obra", () => {
    const r = calcular({ ...prem, taxaEstoqueMes: 200 }, cen, par);
    expect(r.series.estoque[29]).toBe(0);            // obra de 30 meses: ainda não cobra
    const vendidosAte30 = r.series.lotes.slice(0, 31).reduce((a, b) => a + b, 0);
    expect(r.series.estoque[30]).toBeCloseTo((200 - vendidosAte30) * 200, 6);
    expect(r.series.estoque[39]).toBe(0);            // último lote vendido no mês 38
    expect(r.totais.lucroBruto).toBeCloseTo(calcular(prem, cen, par).totais.lucroBruto - r.totais.estoque, 2);
    expect(r.ind.margemBruta).toBeCloseTo(margemSobrePreco(prem) - r.totais.estoque / (200 * 180000), 12);
  });
  it("vendas à vista: parcela separada, recebida no mês da venda", () => {
    const r = calcular(prem, { ...cen, vistaPct: 0.2 }, par);
    const semVista = calcular(prem, cen, par);
    expect(r.totais.vgvNominal).toBeCloseTo(0.2 * 200 * 180000 + 0.8 * semVista.totais.vgvNominal, 2);
    const tudoAVista = calcular(prem, { ...cen, vistaPct: 1 }, par);
    expect(tudoAVista.totais.vgvNominal).toBeCloseTo(200 * 180000, 4);
    expect(tudoAVista.series.recebido[0]).toBeCloseTo(tudoAVista.series.vendasVista[0], 6);
    expect(tudoAVista.ind.curtoPrazo).toBe(1);
  });
  it("marketing como orçamento: % do VGV total, pago pela Young, em duas etapas", () => {
    const r = calcular({ ...prem, marketingPct: 0.02, marketingMeses1: 6, marketingParte1: 0.5, marketingMeses2: 12 }, cen, par);
    const orc = 0.02 * 200 * 180000;
    expect(r.totais.marketing).toBeCloseTo(orc, 4);
    expect(r.series.marketing[0]).toBeCloseTo(orc * 0.5 / 6, 6);
    expect(r.series.marketing[6]).toBeCloseTo(orc * 0.5 / 12, 6);
    expect(r.series.marketing[18]).toBe(0);
    expect(r.ind.margemBruta).toBeCloseTo(margemSobrePreco(prem) - 0.02, 12);   // não é repartido com o terrenista
    const umaEtapa = calcular({ ...prem, marketingPct: 0.02, marketingMeses1: 10, marketingMeses2: 0 }, cen, par);
    expect(umaEtapa.series.marketing[9]).toBeCloseTo(orc / 10, 6);
    expect(umaEtapa.totais.marketing).toBeCloseTo(orc, 4);
  });
  it("taxa de administração: a Young retém parte do que caberia ao terrenista", () => {
    const sem = calcular(prem, cen, par);
    const com = calcular({ ...prem, terrenistaTaxaAdm: 0.08 }, cen, par);
    expect(com.terrenista.resultado).toBeCloseTo(sem.terrenista.resultado * 0.92, 2);
    expect(com.totais.taxaAdm).toBeCloseTo(sem.terrenista.resultado * 0.08, 2);
    expect(com.totais.lucroBruto).toBeCloseTo(sem.totais.lucroBruto + com.totais.taxaAdm, 2);
    // nada se perde: Young + terrenista = entrada líquida total menos a obra
    expect(com.totais.lucroBruto + com.terrenista.resultado).toBeCloseTo(sem.totais.lucroBruto + sem.terrenista.resultado, 2);
  });
  it("visão do terrenista: resultado, valor presente e resultado por hectare", () => {
    const r = calcular({ ...prem, areaTotalHa: 10 }, cen, par);
    const el = r.totais.recebido * 0.94 - 200 * 180000 * 0.08;
    expect(r.terrenista.resultado).toBeCloseTo(el * 0.25, 2);
    expect(r.terrenista.porHectare).toBeCloseTo((el * 0.25) / 10, 2);
    expect(r.terrenista.vpl!).toBeLessThan(r.terrenista.resultado);
    const fis = calcular({ ...prem, terrenistaModo: "fisica" }, cen, par);
    expect(fis.terrenista.resultado).toBe(50 * 180000);
    expect(fis.terrenista.vpl).toBeNull();
  });
  it("investidor: o aporte paga a obra e ele recebe a sua parte da entrada líquida", () => {
    const sem = calcular(prem, cen, par);
    const p2: Premissas = { ...prem, investidorPct: 0.2, investidorAporte: 5000000, investidorTaxaAdm: 0.05, investidorMesEntrada: 3 };
    const r = calcular(p2, cen, par);
    const el = r.totais.recebido * 0.94 - 200 * 180000 * 0.08;
    expect(r.investidor).not.toBeNull();
    expect(r.investidor!.resultado).toBeCloseTo(el * 0.2 * 0.95 - 5000000, 2);
    expect(r.series.fluxoInvestidor[3]).toBeLessThan(0);
    expect(r.investidor!.payback).toBeGreaterThan(0);
    expect(r.totais.aporte).toBeCloseTo(5000000, 4);
    expect(r.series.aporte[2]).toBe(0);
    expect(r.series.aporte[3]).toBeCloseTo(r.series.obra[3], 6);          // cobre a obra do mês enquanto houver saldo
    expect(r.ind.exposicao!).toBeLessThan(sem.ind.exposicao!);
    // repartição fecha: Young + terrenista + investidor = o mesmo total do caso sem investidor
    expect(r.totais.lucroBruto + r.terrenista.resultado + r.investidor!.resultado)
      .toBeCloseTo(sem.totais.lucroBruto + sem.terrenista.resultado, 2);
    expect(sem.investidor).toBeNull();
    // aporte maior que o que resta de obra: a sobra entra no caixa do projeto no fim da obra
    const sobra = calcular({ ...p2, investidorAporte: 20000000 }, cen, par);
    expect(sobra.totais.aporte).toBeCloseTo(20000000, 4);
    expect(sobra.series.aporte[30]).toBeGreaterThan(0);
  });
  it("outros desembolsos planejados: parcelas na data, só da Young, e mês 0 recua quando vêm antes da obra", () => {
    const sem = calcular(prem, cen, par);
    const p2: Premissas = { ...prem, desembolsos: [{ nome: "Área", valor: 3360000, mes: "2027-01", parcelas: 3, intervalo: 12 }] };
    const r = calcular(p2, cen, par);
    expect(r.meses[0]).toBe("2027-01");                                  // a primeira parcela vem antes do início da obra
    expect(r.series.desembolsos[0]).toBeCloseTo(1120000, 6);
    expect(r.series.desembolsos[12]).toBeCloseTo(1120000, 6);
    expect(r.series.desembolsos[24]).toBeCloseTo(1120000, 6);
    expect(r.totais.desembolsos).toBeCloseTo(3360000, 4);
    expect(r.totais.lucroBruto).toBeCloseTo(sem.totais.lucroBruto - 3360000, 2);
    expect(r.terrenista.resultado).toBeCloseTo(sem.terrenista.resultado, 2);   // não é repartido com o terrenista
    expect(r.ind.margemBruta).toBeCloseTo(sem.ind.margemBruta! - 3360000 / (200 * 180000), 12);
    expect(r.ind.exposicao!).toBeGreaterThan(sem.ind.exposicao!);
  });
  it("custo fixo manual substitui o rateio", () => {
    const r = calcular({ ...prem, custoFixoModo: "manual", custoFixoMensal: 40000 }, cen, { ...par, overheadMensal: 300000 });
    expect(r.series.overhead[0]).toBe(40000);
    expect(r.totais.overhead).toBe(40000 * 30);
  });
  it("identidades de caixa: recebido = valor de contrato; lucro = recebido − deduções − obra", () => {
    const r = calcular(prem, cen, par);
    const t = r.totais;
    expect(t.recebido).toBeCloseTo(t.vgvNominal, 2);
    expect(t.vgvVista).toBeCloseTo(200 * 180000, 4);
    expect(t.lucroBruto).toBeCloseTo(t.recebido - t.parceiro - t.imposto - t.comissao - t.obra, 2);
    expect(t.marketing + t.taxaAdm + t.investidor + t.aporte).toBe(0);
    expect(t.vgvVP).toBeLessThan(t.vgvNominal);
  });
  it("valor presente das vendas iguala o à vista quando a taxa de desconto é a do contrato", () => {
    const c1: PremissasCenario = { ...cen, fluxos: [{ pct: 1, entrada: 0.1, parcelas: 100, jurosMes: 0.008 }] };
    const r = calcular(prem, c1, { ...par, taxaDescontoAno: Math.pow(1.008, 12) - 1 });
    expect(r.totais.vgvVP).toBeCloseTo(r.totais.vgvVista, 2);
  });
  it("TIR zera o VPL; VPL à taxa zero é o lucro", () => {
    const r = calcular(prem, cen, par);
    const tm = tirMensal(r.series.fluxo)!;
    expect(vpl(r.series.fluxo, tm)).toBeCloseTo(0, 0);
    expect(Math.pow(1 + tm, 12) - 1).toBeCloseTo(r.ind.tir!, 10);
    expect(vpl(r.series.fluxo, 0)).toBeCloseTo(r.totais.lucroBruto, 2);
    expect(r.ind.vpl).toBeCloseTo(vpl(r.series.fluxo, taxaMensal(0.07)), 6);
    expect(r.ind.paybackDescontado!).toBeGreaterThanOrEqual(r.ind.payback!);
  });
  it("cronograma físico-financeiro: mesmo total, outra distribuição", () => {
    const pesos = Array.from({ length: 30 }, (_, i) => (i < 10 ? 1 : i < 20 ? 3 : 1));
    const r = calcular({ ...prem, obraModo: "cronograma", cronograma: pesos }, cen, par);
    expect(r.totais.obra).toBeCloseTo(14000000, 2);
    expect(r.series.obra[15]).toBeCloseTo(3 * r.series.obra[5], 6);
  });
  it("obra antes do lançamento: mês 0 é o início da obra e o payback conta dele", () => {
    const r = calcular({ ...prem, mesInicioObra: "2027-01" }, cen, par);
    expect(r.meses[0]).toBe("2027-01");
    expect(r.mesObra).toBe(0);
    expect(r.series.lotes[5]).toBe(0);
    expect(r.series.lotes[6]).toBeGreaterThan(0);
  });
  it("overhead: rateio pelo VGV de tabela, do mês 0 ao fim da obra", () => {
    const vgv = 200 * 180000;
    const r = calcular(prem, cen, { taxaDescontoAno: 0.07, overheadMensal: 300000, vgvDemaisEmObra: vgv * 3 });
    expect(r.series.overhead[0]).toBeCloseTo(75000, 6);
    expect(r.series.overhead[29]).toBeCloseTo(75000, 6);
    expect(r.series.overhead[30]).toBe(0);
    expect(r.totais.overhead).toBeCloseTo(75000 * 30, 4);
    expect(r.ind.margemLiquida).toBeCloseTo(r.ind.margemBruta! - (75000 * 30) / vgv, 12);
    expect(r.totais.lucroLiquido).toBeCloseTo(r.totais.lucroBruto - 75000 * 30, 2);
  });
});

describe("critérios", () => {
  it("avalia limite, falta de limite, cenário não preenchido e checklist", () => {
    const r = calcular(prem, cen, par);
    const av = avaliar(CRITERIOS_PADRAO, { realista: r.ind }, { "so-permuta": true, "capital-proprio": false });
    const sit = Object.fromEntries(av.map((a) => [a.criterio.id, a.situacao]));
    expect(sit["margem-bruta"]).toBe(r.ind.margemBruta! >= 0.25 ? "atende" : "nao_atende");
    expect(sit["payback"]).toBe(r.ind.payback! <= 48 ? "atende" : "nao_atende");
    expect(sit["tir"]).toBe("sem_limite");
    expect(sit["exposicao"]).toBe("sem_dado");
    expect(sit["so-permuta"]).toBe("atende");
    expect(sit["capital-proprio"]).toBe("nao_atende");
    expect(sit["150-lotes"]).toBe("nao_respondido");
  });
});

describe("TIR em fluxo longo", () => {
  it("fluxo com mais de 236 meses e valores dos dois sinais no fim não estoura", () => {
    // 264 meses (22 anos): 36 de saída, 224 de entrada e um fim com sinais alternados. Antes da correção a
    // busca começava em −95% ao mês, a conta dava infinito menos infinito e a TIR saía 100% ao mês.
    const f = [...Array(36).fill(-100), ...Array(224).fill(40), -50, 60, -10, 30];
    const tm = tirMensal(f)!;
    expect(tm).toBeGreaterThan(0);
    expect(tm).toBeLessThan(0.05);
    expect(Math.abs(vpl(f, tm))).toBeLessThan(1e-6);
  });
  it("TIR negativa em fluxo longo também é encontrada", () => {
    const f = [-1000, ...Array(299).fill(0), 500]; // perde metade em 300 meses
    const tm = tirMensal(f)!;
    expect(tm).toBeCloseTo(Math.pow(0.5, 1 / 300) - 1, 10);
  });
});
