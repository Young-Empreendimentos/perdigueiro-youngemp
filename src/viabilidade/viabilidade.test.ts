import { describe, expect, it } from "vitest";
import { calcular, resolver } from "@/painel-proprietario/motor/motor";
import { CRITERIOS_PADRAO } from "@/painel-proprietario/motor/criterios";
import type { Parametros, Premissas } from "@/painel-proprietario/motor/tipos";
import { produto, referencia } from "@/painel-proprietario/proposta/calculo";
import { propostaDeExemplo, propostaNova } from "@/painel-proprietario/proposta/padrao";
import { chaveDoTipo, mediana, resumirMercado, tiposDosTerrenos, type Terreno } from "./mercado";
import { jurosAoAno, recentrar, trazerDaViabilidade } from "./painel";
import {
  areaDaGlebaHa, calcularCenarios, cenarioVazio, iniciaisDaGleba, normalizarPremissas, pendenciasDoCalculo, premissasIniciais, premissasVazias,
  resumirViabilidade,
} from "./premissas";

const PAR: Parametros = { taxaDescontoAno: 0.07, overheadMensal: 0, vgvDemaisEmObra: 0 };

/* Viabilidade fictícia, completa o bastante para calcular. */
function exemplo(): Premissas {
  const p = premissasIniciais({ areaTotalHa: 12, parceiroPct: 0.3, tamanhoLote: 300 });
  return {
    ...p,
    aproveitamento: 0.55, precoModo: "m2", precoM2: 480,
    mesLancamento: "2027-10", mesInicioObra: "2027-08", obraMeses: 18, obraCustoModo: "m2", obraPorM2: 130,
    terrenistaTaxaAdm: 0.0755, comissaoPct: 0.06, marketingPct: 0.03, impostoPct: 0.0673,
    cenarios: {
      realista: { ...cenarioVazio(), lancPct: 0.25, prazoMeses: 24, vistaPct: 0.15, fluxos: [{ pct: 1, entrada: 0.1, parcelas: 60, jurosMes: 0.0095 }, { pct: 0, entrada: 0, parcelas: 0, jurosMes: 0 }, { pct: 0, entrada: 0, parcelas: 0, jurosMes: 0 }] },
    },
  };
}

describe("o que vem da gleba", () => {
  it("lê glebas.tamanho_m2 como hectares, e como m² de 10.000 para cima", () => {
    expect(areaDaGlebaHa(23.7)).toBe(23.7);
    expect(areaDaGlebaHa("9544")).toBe(9544);
    expect(areaDaGlebaHa(237000)).toBe(23.7);
    expect(areaDaGlebaHa(null)).toBe(0);
    expect(areaDaGlebaHa(-3)).toBe(0);
    expect(areaDaGlebaHa("abc")).toBe(0);
  });
  it("traz área, permuta (pontos percentuais → fração) e lote mínimo", () => {
    expect(iniciaisDaGleba({ tamanho: 20, percentualPermuta: 35, loteMinimoM2: 250 })).toEqual({ areaTotalHa: 20, parceiroPct: 0.35, tamanhoLote: 250 });
    expect(iniciaisDaGleba({ tamanho: null, percentualPermuta: null, loteMinimoM2: null })).toEqual({ areaTotalHa: 0, parceiroPct: 0, tamanhoLote: 0 });
    expect(iniciaisDaGleba({ tamanho: 20, percentualPermuta: 150, loteMinimoM2: 0 }).parceiroPct).toBe(0);
  });
  it("com a área da gleba, a viabilidade nova começa estimada pelo aproveitamento", () => {
    const p = premissasIniciais({ areaTotalHa: 20, parceiroPct: 0.35, tamanhoLote: 250 });
    expect(p.produtoModo).toBe("estimado");
    expect([p.areaTotalHa, p.parceiroPct, p.tamanhoLote]).toEqual([20, 0.35, 250]);
    expect(premissasIniciais({ areaTotalHa: 0, parceiroPct: 0, tamanhoLote: 0 }).produtoModo).toBe("quadro");
  });
});

describe("premissas no formato do sistema de Viabilidade", () => {
  it("as premissas vazias têm todos os campos que o motor lê e um cenário realista", () => {
    const p = premissasVazias();
    expect(Object.keys(p.cenarios)).toEqual(["realista"]);
    expect(p.cenarios.realista!.fluxos).toHaveLength(3);
    expect(p.desembolsos).toEqual([]);
    expect(resolver(p).lotes).toBe(0);
  });
  it("normalizar completa o que falta sem mudar o que veio", () => {
    const p = normalizarPremissas({ lotes: 100, precoLote: 150000, cenarios: { otimista: { lancPct: 0.5, fluxos: [{ pct: 1, entrada: 0.2, parcelas: 36, jurosMes: 0 }] } } });
    expect(p.lotes).toBe(100);
    expect(p.marketingMeses1).toBe(6);
    expect(Object.keys(p.cenarios)).toEqual(["otimista"]);
    expect(p.cenarios.otimista!.fluxos).toHaveLength(3);
    expect(p.cenarios.otimista!.fluxos[0]).toEqual({ pct: 1, entrada: 0.2, parcelas: 36, jurosMes: 0 });
    expect(p.cenarios.otimista!.modoRitmo).toBe("prazo");
    expect(p.desembolsos).toEqual([]);
  });
  it("normalizar aguenta lixo e conserta desembolso malformado", () => {
    expect(normalizarPremissas(null).cenarios.realista).toBeTruthy();
    expect(normalizarPremissas("x").lotes).toBe(0);
    const p = normalizarPremissas({ mesInicioObra: "2027-03", obraItens: "x", cronograma: null, desembolsos: [{ nome: "Área", valor: "500000", mes: "errado", parcelas: 0 }] });
    expect(p.obraItens).toEqual([]);
    expect(p.cronograma).toEqual([]);
    expect(p.desembolsos).toEqual([{ nome: "Área", valor: 500000, mes: "2027-03", parcelas: 1, intervalo: 1 }]);
  });
  it("normalizar é estável: aplicar duas vezes dá o mesmo", () => {
    const uma = normalizarPremissas(exemplo());
    expect(normalizarPremissas(uma)).toEqual(uma);
    expect(uma).toEqual({ ...exemplo(), desembolsos: [] });
  });
});

describe("cálculo", () => {
  it("sem lotes ou sem preço não há resultado, e a tela sabe dizer o que falta", () => {
    const p = premissasIniciais({ areaTotalHa: 12, parceiroPct: 0.3, tamanhoLote: 300 });
    expect(calcularCenarios(p, PAR)).toEqual({});
    expect(pendenciasDoCalculo(p).join(" ")).toMatch(/aproveitamento/);
    expect(pendenciasDoCalculo(p).join(" ")).toMatch(/preço por lote/);
    expect(pendenciasDoCalculo(exemplo())).toEqual([]);
  });
  it("calcula os cenários preenchidos com o motor, sem mudar o resultado dele", () => {
    const p = exemplo();
    const res = calcularCenarios(p, PAR);
    expect(Object.keys(res)).toEqual(["realista"]);
    expect(res.realista).toEqual(calcular(p, p.cenarios.realista!, PAR));
    expect(res.realista!.base.lotes).toBe(220); // 12 ha × 55% ÷ 300 m²
  });
  it("o resumo traz os indicadores do cenário realista e os critérios do sistema de Viabilidade", () => {
    const p = exemplo();
    const r = calcular(p, p.cenarios.realista!, PAR);
    const s = resumirViabilidade(p, { "so-permuta": true }, PAR, CRITERIOS_PADRAO);
    expect(s.cenario).toBe("realista");
    expect(s.lotes).toBe(220);
    expect(s.margemBruta).toBe(r.ind.margemBruta);
    expect(s.exposicao).toBe(r.ind.exposicao);
    expect(s.payback).toBe(r.ind.payback);
    expect(s.vpl).toBe(r.ind.vpl);
    expect(s.criterios!.total).toBe(CRITERIOS_PADRAO.length);
    expect(s.criterios!.atendem + s.criterios!.naoAtendem + s.criterios!.pendentes).toBe(s.criterios!.total);
    expect(s.criterios!.atendem).toBeGreaterThanOrEqual(1); // o checklist respondido "sim"
  });
  it("sem acesso aos parâmetros, o resumo não mostra VPL nem critérios, e o resto não muda", () => {
    const p = exemplo();
    const com = resumirViabilidade(p, {}, PAR, CRITERIOS_PADRAO);
    const sem = resumirViabilidade(p, {}, null, null);
    expect(sem.vpl).toBeNull();
    expect(sem.criterios).toBeNull();
    expect([sem.margemBruta, sem.exposicao, sem.payback, sem.tir]).toEqual([com.margemBruta, com.exposicao, com.payback, com.tir]);
  });
  it("outros desembolsos planejados saem do caixa da Young e pioram margem e exposição", () => {
    const sem = exemplo();
    const com = { ...exemplo(), desembolsos: [{ nome: "Parcela da área", valor: 900000, mes: "2027-02", parcelas: 3, intervalo: 6 }] };
    const a = calcular(sem, sem.cenarios.realista!, PAR), b = calcular(com, com.cenarios.realista!, PAR);
    expect(b.totais.desembolsos).toBeCloseTo(900000, 6);
    expect(b.totais.lucroBruto).toBeCloseTo(a.totais.lucroBruto - 900000, 4);
    expect(b.ind.margemBruta!).toBeLessThan(a.ind.margemBruta!);
    expect(b.ind.exposicao!).toBeGreaterThan(a.ind.exposicao!);
    expect(b.meses[0]).toBe("2027-02"); // o mês 0 recua para a primeira parcela
    expect(b.totais.parceiro).toBeCloseTo(a.totais.parceiro, 6); // o terrenista não paga
  });
});

describe("pesquisa de mercado", () => {
  const t = (id: string, tipo: string, preco: number, tamanhoM2: number): Terreno => ({ id, pesquisaId: "p", nome: id, tipo, preco, tamanhoM2, condicoes: "" });
  const terrenos = [
    t("a", "Residencial", 100000, 250),          // 400
    t("b", "Residencial ", 150000, 300),         // 500
    t("c", "rESIDENCIAL", 180000, 300),          // 600
    t("d", "Residencial Cond.", 240000, 300),    // 800
    t("e", "Residencial condominio", 0, 300),    // sem preço
    t("f", "", 90000, 0),                        // sem tamanho
  ];
  it("junta as grafias do mesmo tipo", () => {
    expect(chaveDoTipo("Residencial ")).toBe(chaveDoTipo("rESIDENCIAL"));
    expect(chaveDoTipo("Residencial Cond.")).toBe(chaveDoTipo("Residencial condominio"));
    expect(chaveDoTipo("Residencial Cond")).toBe(chaveDoTipo("Residencial Condomínio"));
    expect(chaveDoTipo("Residencial / Comercial")).toBe(chaveDoTipo("Residencial/comercial"));
    expect(chaveDoTipo("Residecial")).not.toBe(chaveDoTipo("Residencial"));
    const tipos = tiposDosTerrenos(terrenos);
    expect(tipos.map((x) => [x.nome, x.terrenos])).toEqual([["Residencial", 3], ["Residencial Cond.", 2], ["Sem tipo informado", 1]]);
  });
  it("mediana e faixa do preço por m² só com os terrenos que têm preço e tamanho", () => {
    const r = resumirMercado(terrenos);
    expect(r.terrenos).toBe(6);
    expect(r.comPreco).toBe(4);
    expect(r.medianaM2).toBe(550);
    expect([r.minM2, r.maxM2]).toEqual([400, 800]);
    expect(r.tamanhoMediano).toBe(300);
  });
  it("o filtro de tipo muda o resumo", () => {
    const r = resumirMercado(terrenos, new Set([chaveDoTipo("Residencial")]));
    expect(r.terrenos).toBe(3);
    expect(r.medianaM2).toBe(500);
    expect([r.minM2, r.maxM2]).toEqual([400, 600]);
  });
  it("sem terreno com preço não inventa número", () => {
    expect(mediana([])).toBeNull();
    const r = resumirMercado([t("e", "x", 0, 300)]);
    expect([r.medianaM2, r.minM2, r.maxM2]).toEqual([null, null, null]);
  });
});

describe("painel do proprietário puxa da viabilidade", () => {
  it("régua: a referência nova leva mínimo e máximo na mesma proporção; régua em branco fica só com a referência", () => {
    expect(recentrar({ ref: 400, min: 300, max: 500 }, 480, 2)).toEqual({ ref: 480, min: 360, max: 600 });
    expect(recentrar({ ref: 0, min: 0, max: 0 }, 480, 2)).toEqual({ ref: 480, min: 480, max: 480 });
    expect(recentrar({ ref: 0.5, min: 0.4, max: 0.9 }, 0.6, 6, 1)).toEqual({ ref: 0.6, min: 0.48, max: 1 });
  });
  it("juros ao mês viram taxa efetiva ao ano", () => {
    expect(jurosAoAno(0)).toBe(0);
    expect(jurosAoAno(Math.pow(1.12, 1 / 12) - 1)).toBeCloseTo(0.12, 6);
  });
  it("copia área, produto, preço, permuta, deduções, cenário e custo base, e o painel calcula os mesmos lotes", () => {
    const v = exemplo();
    const painel = propostaDeExemplo();
    const { parte, trouxe, avisos } = trazerDaViabilidade(painel, v);
    const novo = { ...painel, ...parte };
    const b = resolver(v);
    expect(novo.areaGlebaM2).toBe(120000);
    expect(novo.aproveitamento.ref).toBe(0.55);
    expect(novo.valorM2.ref).toBe(480);
    expect(novo.permutaPct).toBe(0.3);
    expect(novo.deducoes.comissao).toBe(0.06);
    expect(novo.deducoes.taxaAdm).toBe(0.0755);
    expect(novo.deducoes.regime).toBe("presumido");
    expect(novo.cenarios.realista.lancPct).toBe(0.25);
    expect(novo.cenarios.realista.prazoMeses).toBe(24);
    expect(novo.cenarios.realista.vistaPct).toBe(0.15);
    expect(novo.cenarios.realista.financiamentos).toEqual([{ pct: 1, entrada: 0.1, parcelas: 60, jurosAno: jurosAoAno(0.0095) }]);
    expect(novo.cenarios.realista.razaoVenda).toBe(painel.cenarios.realista.razaoVenda); // distratos são do painel
    expect(novo.cenarios.pessimista).toEqual(painel.cenarios.pessimista);                 // a viabilidade não tem
    expect(novo.custoBase.loteamentoPorM2).toBe(130);
    // o painel, com as réguas copiadas, chega aos mesmos lotes e ao mesmo valor de lote da viabilidade
    const pr = produto(novo, referencia(novo));
    expect(pr.lotes).toBe(b.lotes);
    expect(pr.valorLote).toBeCloseTo(b.precoLote, 0);
    expect(trouxe.join(" ")).toMatch(/Área da gleba: 12 ha/);
    expect(avisos.join(" ")).toMatch(/cenário pessimista/);
    expect(avisos.join(" ")).toMatch(/Marketing/);
    expect(avisos.some((a) => a.startsWith("Lotes:"))).toBe(false);
  });
  it("quadro de áreas definido: aproveitamento e lote médio saem de lotes e área vendável", () => {
    const v: Premissas = { ...exemplo(), produtoModo: "quadro", lotes: 187, areaVendavel: 61111, areaTotalHa: 11.37 };
    const painel = propostaDeExemplo();
    const novo = { ...painel, ...trazerDaViabilidade(painel, v).parte };
    expect(produto(novo, referencia(novo)).lotes).toBe(187);
    expect(novo.aproveitamento.ref).toBeGreaterThan(0.5374);
    expect(novo.aproveitamento.ref).toBeLessThan(0.5376);
  });
  it("RET vem como RET; sem área, a área do painel fica; não altera a viabilidade nem o painel recebidos", () => {
    const v: Premissas = { ...exemplo(), ret: true, impostoPct: 0.04, produtoModo: "quadro", lotes: 100, areaVendavel: 30000, areaTotalHa: 0, precoModo: "lote", precoLote: 150000 };
    const painel = propostaDeExemplo();
    const antesV = structuredClone(v), antesP = structuredClone(painel);
    const { parte, avisos } = trazerDaViabilidade(painel, v);
    expect(parte.deducoes!.regime).toBe("ret");
    expect(parte.deducoes!.retPct).toBe(0.04);
    expect(parte.areaGlebaM2).toBeUndefined();
    expect(parte.aproveitamento).toBeUndefined();
    expect(parte.tamanhoLote!.ref).toBe(300);
    expect(parte.valorM2!.ref).toBe(500);
    expect(avisos.join(" ")).toMatch(/não tem a área da gleba/);
    expect(v).toEqual(antesV);
    expect(painel).toEqual(antesP);
  });
  it("venda mês a mês e painel em branco: aproxima e avisa", () => {
    const v = exemplo();
    v.cenarios.realista = { ...v.cenarios.realista!, modoRitmo: "manual", vendasManuais: [44, 10, 10, 10, 0] };
    const { parte, avisos } = trazerDaViabilidade(propostaNova(), v);
    expect(parte.cenarios!.realista.modoRitmo).toBe("prazo");
    expect(parte.cenarios!.realista.prazoMeses).toBe(3);
    expect(parte.cenarios!.realista.lancPct).toBeCloseTo(44 / 220, 6); // permuta financeira: todos os 220 lotes são vendidos pela Young
    expect(avisos.join(" ")).toMatch(/mês a mês/);
    expect(avisos.join(" ")).toMatch(/vende 74 de 220 lotes/);
    expect(parte.valorM2).toEqual({ ref: 480, min: 480, max: 480 });
    expect(avisos.join(" ")).toMatch(/Régua que estava em branco/);
  });
  it("avisa que desembolsos e investidor não entram no painel", () => {
    const v = { ...exemplo(), investidorPct: 0.1, desembolsos: [{ nome: "Área", valor: 500000, mes: "2027-02", parcelas: 1, intervalo: 1 }] };
    const avisos = trazerDaViabilidade(propostaDeExemplo(), v).avisos.join(" ");
    expect(avisos).toMatch(/investidor/);
    expect(avisos).toMatch(/desembolsos planejados/);
  });
});
