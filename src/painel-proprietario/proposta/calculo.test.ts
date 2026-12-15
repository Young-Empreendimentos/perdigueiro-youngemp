/* Testes do cálculo da proposta. Os casos usam números de modelo (a planilha "Modelo 2025_2 Cenários de fluxo
   de caixa" e a carta-proposta modelo) ou inventados: não são premissas de nenhum negócio. */
import { describe, expect, it } from "vitest";
import planilha from "./planilha-cenarios";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { BLOCOS, limparOcultas, visivel } from "./blocos";
import {
  aderencia, agrupar, comLancamento, deducoesSemPercentual, comRitmo, corrigirPeloIpca, custosDeObra, fluxoFinanceira, impostoTotal, jurosMensal, limitesDeVelocidade,
  mesesLicenciamento, outrasDeducoes, porAno, produto, referencia, ritmo, termometro, valorDoLote, vendasComDistratos,
} from "./calculo";
import { margemInterna } from "./interno";
import { ADERENCIA_PADRAO, CRONOGRAMA_PADRAO, DEDUCOES_PADRAO, DISTRATOS_PADRAO, INSTITUCIONAL_PADRAO, propostaDeExemplo, propostaNova } from "./padrao";
import { coordenadasDoLink, linkCurto, linkDoGoogleMaps, linkSeguro } from "./mapa-link";
import { normalizarInstitucional, normalizarPainel } from "./normalizar";
import { montarPacote, pendencias } from "./pacote";
import { juntarTextos, molde, preencher, TEXTOS, textoPadrao } from "./textos";
import type { CenarioVenda, Proposta } from "./tipos";

const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);

/* ── Conferência contra a planilha de cenários enviada hoje aos proprietários ──────────────────────────
   A planilha: 420 lotes a R$ 130 mil; o proprietário recebe 21% da entrada líquida, menos 7,55% de taxa de
   administração; comissão de 6% sobre a venda, no mês da venda; imposto de 6% sobre o recebido; vendas à
   vista mais dois financiamentos em tabela Price (60 e 120 meses). Os valores dela são NOMINAIS: a taxa
   mensal é 1% (12% ao ano ÷ 12) mais 0,4% (IPCA de 4,9% ao ano ÷ 12, arredondado), ou seja, 1,4% ao mês.
   A primeira coluna é um mês sem vendas; as vendas começam na segunda.
   O painel usa sempre taxa efetiva (decisão de Eduardo em 01/12/2026); para reproduzir a planilha, que divide a
   taxa anual por 12, o teste informa a taxa anual efetiva equivalente à taxa mensal dela.
   O lote de R$ 130 mil entra como 250 m² a R$ 520 por m². */
const daPlanilha = (): Proposta => ({
  ...propostaNova(),
  permutaPct: 0.21, areaGlebaM2: 210000, dataProposta: "2026-01-01",
  aproveitamento: { ref: 0.5, min: 0.5, max: 0.5 }, tamanhoLote: { ref: 250, min: 250, max: 250 }, valorM2: { ref: 520, min: 520, max: 520 },
  cronograma: [{ nome: "mês sem vendas", meses: 1 }],
  deducoes: { taxaAdm: 0.0755, comissao: 0.06, regime: "presumido", retPct: 0.04, impostos: { pis: 0.06, cofins: 0, csll: 0, irpj: 0, irpjAdicional: 0 } },
});
const cen = (lotesLanc: number, prazo: number, vista: number, parte1: number, entrada1: number, entrada2: number, jurosAno: number): CenarioVenda => ({
  lancPct: lotesLanc / 420, modoRitmo: "prazo", prazoMeses: prazo, vendasMes: 0, vistaPct: vista,
  financiamentos: [
    { pct: parte1, entrada: entrada1, parcelas: 60, jurosAno },
    { pct: 1 - parte1, entrada: entrada2, parcelas: 120, jurosAno },
  ],
});
const NOMINAL = Math.pow(1.014, 12) - 1; // taxa efetiva ao ano equivalente a 1,4% ao mês
const REAL = Math.pow(1.01, 12) - 1;     // equivalente a 1% ao mês: os mesmos juros, sem o IPCA embutido

describe("conferência contra a planilha de cenários", () => {
  const p = daPlanilha();
  const a = referencia(p);

  it("420 lotes e VGV de R$ 54,6 milhões", () => {
    const pr = produto(p, a);
    expect(pr.lotes).toBe(420);
    expect(pr.vgv).toBe(54600000);
  });

  it("cenário realista: recebimentos do proprietário iguais mês a mês, com a taxa nominal da planilha", () => {
    const f = fluxoFinanceira(p, a, cen(100, 17, 0.15, 0.6, 0.1, 0.1, NOMINAL));
    const ref = planilha.realista.proprietario;
    expect(f.mensal.length).toBe(ref.length);
    ref.forEach((x, t) => expect(Math.abs(f.mensal[t] - x)).toBeLessThan(0.02));
    expect(f.total).toBeCloseTo(soma(ref), -1);
  });

  it("cenário pessimista: iguais mês a mês", () => {
    const f = fluxoFinanceira(p, a, cen(40, 23, 0.1, 0.4, 0.1, 0.1, NOMINAL));
    const ref = planilha.pessimista.proprietario;
    expect(f.mensal.length).toBe(ref.length);
    ref.forEach((x, t) => expect(Math.abs(f.mensal[t] - x)).toBeLessThan(0.02));
  });

  it("acumulado por ano igual ao do Sumário da planilha (anos contados do início das vendas)", () => {
    const f = fluxoFinanceira(p, a, cen(100, 17, 0.15, 0.6, 0.1, 0.1, NOMINAL));
    const anos = porAno(f.mensal.slice(1)); // tira o mês sem vendas
    let ac = 0;
    const acumulado = anos.map((x) => (ac += x));
    // Sumário, cenário realista: Ano 01 = R$ 2.089.780; Ano 05 = R$ 10.349.900; Ano 12 = R$ 14.808.800
    expect(Math.abs(acumulado[0] - 2089780)).toBeLessThan(500);
    expect(Math.abs(acumulado[4] - 10349900)).toBeLessThan(500);
    expect(Math.abs(acumulado[11] - 14808849)).toBeLessThan(5);
  });

  it("cenário otimista: a planilha é inconsistente no mês do lançamento", () => {
    // Premissas escritas no Sumário: entrada de 30% no financiamento de 60 meses e de 10% no de 120 meses.
    // Mas, no mês do lançamento, a aba aplica 30% de entrada às vendas dos dois financiamentos (R$ 5.616.000
    // sobre R$ 18.720.000 a prazo); nos meses seguintes volta a 30% e 10% (22% na média). Com as premissas
    // escritas, o motor não bate no primeiro mês; trocando a entrada do segundo financiamento para 30%, bate.
    const ref = planilha.otimista.proprietario;
    const escrito = fluxoFinanceira(p, a, cen(180, 11, 0.2, 0.6, 0.3, 0.1, NOMINAL));
    const trintaNosDois = fluxoFinanceira(p, a, cen(180, 11, 0.2, 0.6, 0.3, 0.3, NOMINAL));
    expect(Math.abs(trintaNosDois.mensal[1] - ref[1])).toBeLessThan(0.02);
    expect(Math.abs(escrito.mensal[1] - ref[1])).toBeGreaterThan(200000);
    // No total do período, a diferença fica em 3%.
    expect(Math.abs(escrito.total / soma(ref) - 1)).toBeLessThan(0.035);
  });

  it("em reais de hoje o total é menor que o nominal da planilha; com IPCA estimado, maior", () => {
    // A página mostra reais de hoje por padrão: os mesmos juros de 1% ao mês, sem o 0,4% de IPCA embutido.
    // A opção de correção leva cada recebimento ao seu mês pelo IPCA composto, contado desde hoje (corrige
    // também o preço do lote até a venda), enquanto a planilha só soma 0,4% à taxa da tabela Price.
    // Por isso a correção da página fica acima da planilha, e não igual a ela.
    const nominal = soma(planilha.realista.proprietario);
    const hoje = fluxoFinanceira(p, a, cen(100, 17, 0.15, 0.6, 0.1, 0.1, REAL));
    expect(hoje.total / nominal).toBeGreaterThan(0.87);
    expect(hoje.total / nominal).toBeLessThan(0.9);
    const corrigido = soma(corrigirPeloIpca(hoje.mensal, 0.049));
    expect(corrigido / nominal).toBeGreaterThan(1.05);
    expect(corrigido / nominal).toBeLessThan(1.09);
  });

  it("composição da parte do proprietário fecha com o líquido", () => {
    const f = fluxoFinanceira(p, a, cen(100, 17, 0.15, 0.6, 0.1, 0.1, NOMINAL));
    expect(f.receita - f.imposto - f.comissao - f.taxaAdm).toBeCloseTo(f.liquida, 2);
    expect(f.liquida * f.participacao).toBeCloseTo(f.total, 2);
    expect(f.participacao).toBe(0.21);
    // comissão: 6% do VGV
    expect(f.comissao).toBeCloseTo(0.06 * 54600000, 2);
    expect(f.imposto).toBeCloseTo(0.06 * f.receita, 2);
  });
});

describe("planilha do fluxo: da receita total à distribuição", () => {
  const p = propostaDeExemplo();
  const f = fluxoFinanceira(p, referencia(p), p.cenarios.realista);
  const l = f.linhas;
  it("todas as linhas têm os mesmos meses", () => {
    for (const v of [l.receita, l.imposto, l.comissao, l.taxaAdm, l.liquida, f.lotesMes]) expect(v.length).toBe(f.mensal.length);
  });
  it("mês a mês: receita − deduções = líquida, e líquida × participação = o que o proprietário recebe", () => {
    f.mensal.forEach((x, t) => {
      expect(Math.abs(l.receita[t] - l.imposto[t] - l.comissao[t] - l.outras[0][t] - l.taxaAdm[t] - l.liquida[t])).toBeLessThan(0.005);
      expect(Math.abs(l.liquida[t] * f.participacao - x)).toBeLessThan(0.005);
    });
  });
  it("as deduções seguem as taxas: imposto sobre o recebido, comissão sobre a venda, administração sobre o que sobra", () => {
    expect(f.imposto / f.receita).toBeCloseTo(0.0673, 6);
    expect(f.comissao).toBeCloseTo(0.06 * 264 * 120000, 2);
    expect(f.outras.length).toBe(1);
    expect(f.outras[0]).toBeCloseTo(0.03 * 264 * 120000, 4);    // marketing: 3% do VGV
    expect(f.taxaAdm).toBeCloseTo(0.0755 * (f.receita - f.imposto - f.comissao - f.outras[0]), 2);
    expect(f.receita).toBeGreaterThan(264 * 120000); // inclui os juros pagos pelos compradores
  });
  it("sem recebimento antes do registro; agrupado por ano soma o mesmo total", () => {
    expect(soma(l.receita.slice(0, 18))).toBe(0);
    expect(soma(agrupar(l.receita, 12))).toBeCloseTo(f.receita, 4);
    expect(agrupar(f.mensal, 12)).toEqual(f.anual);
    expect(agrupar(f.mensal, 1)).toEqual(f.mensal);
  });
  it("com fases, as linhas continuam fechando mês a mês", () => {
    const q: Proposta = { ...p, fases: [{ nome: "Fase 1", parte: 0.6, mesesAposPrimeira: 0 }, { nome: "Fase 2", parte: 0.4, mesesAposPrimeira: 18 }] };
    const g = fluxoFinanceira(q, referencia(q), q.cenarios.otimista);
    g.mensal.forEach((x, t) => expect(Math.abs(g.linhas.liquida[t] * g.participacao - x)).toBeLessThan(0.005));
    expect(g.linhas.receita.length).toBe(g.mensal.length);
  });
});

describe("outras deduções (marketing e personalizadas)", () => {
  const p = propostaDeExemplo();
  const a = referencia(p);
  const vgv = 264 * 120000;
  const sem: Proposta = { ...p, deducoes: { ...p.deducoes, outras: [] } };
  const base = fluxoFinanceira(sem, a, sem.cenarios.realista);
  it("o padrão traz marketing de 3% sobre o VGV", () => {
    expect(DEDUCOES_PADRAO.outras).toEqual([{ nome: "Marketing", pct: 0.03, base: "venda" }]);
    expect(propostaNova().deducoes.outras).toEqual([{ nome: "Marketing", pct: 0.03, base: "venda" }]);
  });
  it("sem outras deduções, o proprietário recebe exatamente o que o motor calcula", () => {
    expect(base.outras).toEqual([]);
    expect(base.receita - base.imposto - base.comissao - base.taxaAdm).toBeCloseTo(base.liquida, 2);
    base.mensal.forEach((x, t) => expect(Math.abs(base.linhas.liquida[t] * base.participacao - x)).toBeLessThan(0.005));
  });
  it("marketing de 3% do VGV: sai no mês da venda, antes da taxa de administração", () => {
    const f = fluxoFinanceira(p, a, p.cenarios.realista);
    expect(f.outras[0]).toBeCloseTo(0.03 * vgv, 4);
    // no mês do lançamento: 3% das vendas do mês
    expect(f.linhas.outras[0][18]).toBeCloseTo(0.03 * 66 * 120000, 4);
    // o proprietário deixa de receber a parte dele do marketing, líquida da taxa de administração
    expect(base.total - f.total).toBeCloseTo(0.2 * 0.03 * vgv * (1 - 0.0755), 2);
  });
  it("dedução sobre o recebido acompanha os recebimentos; cada linha tem o seu total", () => {
    const q: Proposta = { ...p, deducoes: { ...p.deducoes, outras: [{ nome: "Marketing", pct: 0.03, base: "venda" }, { nome: "Fundo de obras", pct: 0.01, base: "recebido" }, { nome: "", pct: 0.05, base: "venda" }, { nome: "Zerada", pct: 0, base: "venda" }] } };
    const f = fluxoFinanceira(q, a, q.cenarios.realista);
    expect(f.outras.length).toBe(2);                              // sem nome ou com 0% não conta
    expect(f.outras[1]).toBeCloseTo(0.01 * f.receita, 2);
    expect(f.receita - f.imposto - f.comissao - f.outras[0] - f.outras[1] - f.taxaAdm).toBeCloseTo(f.liquida, 2);
    f.mensal.forEach((x, t) => expect(Math.abs(f.linhas.liquida[t] * f.participacao - x)).toBeLessThan(0.005));
    const pacote = montarPacote(q, INSTITUCIONAL_PADRAO);
    expect(pacote.deducoes.outras).toEqual([{ nome: "Marketing", pct: 0.03, base: "venda" }, { nome: "Fundo de obras", pct: 0.01, base: "recebido" }]);
    expect(fluxoFinanceira(pacote, referencia(pacote), pacote.cenarios.realista).total).toBeCloseTo(f.total, 6);
    expect(pendencias(q)).toContain("Deduções: nome de cada dedução com percentual");
  });
  it("dedução sem percentual: consta para o proprietário e não desconta nada", () => {
    const q: Proposta = { ...p, deducoes: { ...p.deducoes, outras: [{ nome: "Marketing", pct: 0.03, base: "venda" }, { nome: "IPTU dos lotes em estoque", pct: null, base: "venda" }, { nome: "", pct: null, base: "venda" }] } };
    const com = fluxoFinanceira(q, a, q.cenarios.realista), ref = fluxoFinanceira(p, a, p.cenarios.realista);
    expect(com.total).toBeCloseTo(ref.total, 6);                 // igual a só com o marketing
    expect(com.outras.length).toBe(1);
    expect(outrasDeducoes(q.deducoes).map((o) => o.nome)).toEqual(["Marketing"]);
    expect(deducoesSemPercentual(q.deducoes).map((o) => o.nome)).toEqual(["IPTU dos lotes em estoque"]);
    const pacote = montarPacote(q, INSTITUCIONAL_PADRAO);
    expect(pacote.deducoes.outras).toEqual([{ nome: "Marketing", pct: 0.03, base: "venda" }, { nome: "IPTU dos lotes em estoque", pct: null, base: "venda" }]);
    expect(fluxoFinanceira(pacote, referencia(pacote), pacote.cenarios.realista).total).toBeCloseTo(ref.total, 6);
    expect(pendencias(q)).toContain("Deduções: nome de cada dedução com percentual");   // a linha sem nome
    expect(pendencias({ ...q, deducoes: { ...q.deducoes, outras: q.deducoes.outras!.slice(0, 2) } })).toEqual([]);
    // gravado e lido de volta, continua sem percentual
    expect(normalizarPainel(JSON.parse(JSON.stringify(q))).deducoes.outras![1]).toEqual({ nome: "IPTU dos lotes em estoque", pct: null, base: "venda" });
  });
  it("com distratos, o marketing continua somando 3% do VGV: a venda desfeita não conta", () => {
    const q: Proposta = { ...p, distratos: { ...DISTRATOS_PADRAO, ativo: true } };
    expect(fluxoFinanceira(q, a, q.cenarios.realista).outras[0]).toBeCloseTo(0.03 * vgv, 2);
  });
  it("painel gravado sem a lista ganha o marketing padrão; lista vazia gravada continua vazia", () => {
    const { outras, ...deducoes } = p.deducoes;
    void outras;
    expect(normalizarPainel({ ...p, deducoes }).deducoes.outras).toEqual([{ nome: "Marketing", pct: 0.03, base: "venda" }]);
    expect(normalizarPainel({ ...p, deducoes: { ...deducoes, outras: [] } }).deducoes.outras).toEqual([]);
  });
});

describe("distratos (opcional)", () => {
  const p = propostaDeExemplo();
  const ligado: Proposta = { ...p, distratos: { ...DISTRATOS_PADRAO, ativo: true } };
  const sem = fluxoFinanceira(p, referencia(p), p.cenarios.realista);
  const f = fluxoFinanceira(ligado, referencia(ligado), ligado.cenarios.realista);
  const lote = 120000;

  it("desligados por padrão: não entram no cálculo nem vão para o proprietário", () => {
    expect(propostaNova().distratos.ativo).toBe(false);
    expect(p.distratos.ativo).toBe(false);
    expect(sem.razaoVenda).toBe(1);
    expect(sem.distratos).toBe(0);
    expect(sem.devolucao).toBe(0);
    expect(soma(sem.lotesMes)).toBeCloseTo(264, 6);
    // mesmo com razão de venda cadastrada no cenário, sem ligar não muda nada
    const semRazao: Proposta = { ...p, cenarios: { ...p.cenarios, realista: { ...p.cenarios.realista, razaoVenda: 1 } } };
    expect(fluxoFinanceira(semRazao, referencia(p), semRazao.cenarios.realista).total).toBeCloseTo(sem.total, 6);
    const pacote = montarPacote(p, INSTITUCIONAL_PADRAO);
    expect(pacote.distratos).toBeNull();
    expect(JSON.stringify(pacote)).not.toContain("razaoVenda");
    expect(JSON.stringify(pacote)).not.toContain("retencaoPct");
  });
  it("ligados: vão para o proprietário só as premissas, sem a marca interna de ligado", () => {
    const pacote = montarPacote(ligado, INSTITUCIONAL_PADRAO);
    expect(pacote.distratos).toEqual({ mesesAteDistrato: 18, recebidoPct: 0.1, retencaoPct: 0.9, custoPct: 0.035, comissaoPagaPct: 0.3, mesesAteRevenda: 4 });
    expect(pacote.cenarios.realista.razaoVenda).toBe(1.3);
    // a página calcula igual ao painel
    expect(fluxoFinanceira(pacote, referencia(pacote), pacote.cenarios.realista).total).toBeCloseTo(f.total, 6);
  });
  it("razão de venda 1,30: contratos = lotes × 1,30, e todo lote termina vendido", () => {
    expect(f.razaoVenda).toBe(1.3);
    expect(soma(f.lotesMes) / 264).toBeGreaterThan(1.295);
    expect(soma(f.lotesMes) / 264).toBeLessThanOrEqual(1.3 + 1e-9);
    expect(soma(f.lotesMes) - f.distratos).toBeCloseTo(264, 6);
    expect(f.mesesDeVenda).toBeGreaterThan(sem.mesesDeVenda);
  });
  it("as linhas fecham mês a mês, com devoluções e custos de distrato", () => {
    const l = f.linhas;
    f.mensal.forEach((x, t) => {
      expect(Math.abs(l.receita[t] - l.devolucao[t] - l.imposto[t] - l.comissao[t] - l.custoDistrato[t] - l.outras[0][t] - l.taxaAdm[t] - l.liquida[t])).toBeLessThan(0.005);
      expect(Math.abs(l.liquida[t] * f.participacao - x)).toBeLessThan(0.005);
    });
    for (const v of [l.receita, l.devolucao, l.custoDistrato, f.lotesMes, f.distratosMes]) expect(v.length).toBe(f.mensal.length);
  });
  it("cada distrato: 10% do lote recebido, 10% disso devolvido, 3,5% do lote de custo e 30% da comissão paga", () => {
    expect(f.devolucao).toBeCloseTo(f.distratos * lote * 0.1 * 0.1, 2);
    expect(f.custoDistrato).toBeCloseTo(f.distratos * lote * 0.035, 2);
    expect(f.comissao).toBeCloseTo(0.06 * lote * (264 + 0.3 * f.distratos), 2);
    // sem informar a parte paga, vale a comissão cheia em toda venda
    const cheia: Proposta = { ...ligado, distratos: { ...ligado.distratos, comissaoPagaPct: undefined } };
    expect(fluxoFinanceira(cheia, referencia(cheia), cheia.cenarios.realista).comissao).toBeCloseTo(0.06 * lote * soma(f.lotesMes), 2);
    expect(f.imposto).toBeCloseTo(0.0673 * (f.receita - f.devolucao), 2);
    // o primeiro distrato acontece 18 meses depois da primeira venda
    expect(f.distratosMes.findIndex((x) => x > 0)).toBe(18 + 18);
  });
  it("efeito para o proprietário: total parecido (a retenção quase empata com comissão e custos), recebimento mais tarde", () => {
    expect(Math.abs(f.total / sem.total - 1)).toBeLessThan(0.03);
    const ate = (g: typeof f, meses: number) => soma(g.mensal.slice(0, 18 + meses));
    expect(ate(f, 36) / f.total).toBeLessThan(ate(sem, 36) / sem.total);
    expect(f.ultimoMes!).toBeGreaterThan(sem.ultimoMes!);
  });
  it("vendas com distratos: o lote desfeito volta ao estoque e é vendido de novo no ritmo do cenário", () => {
    const v = vendasComDistratos([10, 10, 10], 10, 1.5, 6, 2);
    expect(soma(v.brutas) - soma(v.desfeitas)).toBeCloseTo(30, 6);
    expect(soma(v.brutas)).toBeGreaterThan(44);
    expect(soma(v.brutas)).toBeLessThanOrEqual(45 + 1e-9);
    expect(v.desfeitas[0]).toBeCloseTo(10 / 3, 6);   // 1 − 1/1,5 = um terço
    expect(v.brutas[8]).toBeCloseTo(10 / 3, 6);      // volta 6 + 2 meses depois
    expect(v.brutas.slice(3, 8).every((x) => x === 0)).toBe(true);
  });
  it("com fases, o ritmo e os distratos valem em cada fase", () => {
    const q: Proposta = { ...ligado, fases: [{ nome: "Fase 1", parte: 0.5, mesesAposPrimeira: 0 }, { nome: "Fase 2", parte: 0.5, mesesAposPrimeira: 24 }] };
    const g = fluxoFinanceira(q, referencia(q), q.cenarios.realista);
    expect(soma(g.lotesMes) - g.distratos).toBeCloseTo(264, 6);
    g.mensal.forEach((x, t) => expect(Math.abs(g.linhas.liquida[t] * g.participacao - x)).toBeLessThan(0.005));
  });
  it("pendências quando ligados: razão entre 1 e 3 e percentuais válidos", () => {
    expect(pendencias(ligado)).toEqual([]);
    expect(pendencias({ ...ligado, cenarios: { ...ligado.cenarios, otimista: { ...ligado.cenarios.otimista, razaoVenda: 0.8 } } })).toContain("Cenário otimista: razão de venda entre 1 e 3");
    expect(pendencias({ ...p, cenarios: { ...p.cenarios, otimista: { ...p.cenarios.otimista, razaoVenda: 0.8 } } })).toEqual([]);
  });
});

describe("produto e permuta física", () => {
  const p = propostaDeExemplo();
  it("lotes do proprietário arredondados e VGV dele", () => {
    const pr = produto(p, referencia(p));
    // 120.000 m² × 55% ÷ 250 m² = 264 lotes; 20% = 52,8 → 53 lotes
    expect(pr.lotes).toBe(264);
    expect(pr.lotesProprietario).toBe(53);
    expect(pr.valorLote).toBe(120000);          // 250 m² × R$ 480
    expect(pr.vgvProprietario).toBe(53 * 120000);
    expect(pr.valorM2).toBe(480);
    expect(pr.porHectare).toBeCloseTo((53 * 120000) / 12, 6);
  });
  it("o valor do lote acompanha o tamanho: lote maior, lote mais caro (régua por m²)", () => {
    const a = referencia(p);
    expect(valorDoLote(a)).toBe(120000);
    const maior = produto(p, { ...a, tamanhoLote: 300 });
    expect(maior.valorLote).toBe(300 * 480);
    expect(maior.lotes).toBe(220);                       // 66.000 m² ÷ 300 m²
    // O VGV total não muda com o tamanho do lote: é a área vendável vezes o valor por m².
    expect(maior.vgv).toBeCloseTo(produto(p, a).vgv, 6);
  });
  it("várias fases: lotes somados por fase e vendas da segunda fase defasadas", () => {
    const q: Proposta = { ...p, fases: [{ nome: "Fase 1", parte: 0.5, mesesAposPrimeira: 0 }, { nome: "Fase 2", parte: 0.5, mesesAposPrimeira: 24 }] };
    const pr = produto(q, referencia(q));
    expect(pr.fases.map((f) => f.lotes)).toEqual([132, 132]);
    const uma = fluxoFinanceira(p, referencia(p), p.cenarios.realista);
    const duas = fluxoFinanceira(q, referencia(q), q.cenarios.realista);
    expect(duas.total).toBeCloseTo(uma.total, 2);       // mesmo total, em reais de hoje
    expect(duas.ultimoMes! - uma.ultimoMes!).toBe(24);  // termina 24 meses depois
    expect(duas.lotesMes[18 + 24]).toBeCloseTo(132 * 0.25, 6); // lançamento da segunda fase
  });
  it("as vendas começam depois do licenciamento", () => {
    expect(mesesLicenciamento(CRONOGRAMA_PADRAO)).toBe(18);
    const f = fluxoFinanceira(p, referencia(p), p.cenarios.realista);
    expect(f.licenciamento).toBe(18);
    expect(f.primeiroMes).toBe(18);
    expect(soma(f.mensal.slice(0, 18))).toBe(0);
    expect(soma(f.lotesMes)).toBeCloseTo(264, 6);
  });
});

describe("velocidade de venda", () => {
  const p = propostaDeExemplo();
  const lotes = 264;
  it("limites vão do cenário mais lento ao mais rápido", () => {
    const l = limitesDeVelocidade(p.cenarios, lotes);
    expect(l.lancMin).toBe(0.1);
    expect(l.lancMax).toBe(0.45);
    expect(l.ritmoMin).toBeCloseTo((264 * 0.9) / 30, 6);
    expect(l.ritmoMax).toBeCloseTo((264 * 0.55) / 12, 6);
  });
  it("mudar o lançamento mantém o prazo e ajusta os lotes por mês", () => {
    const c = comLancamento(p.cenarios.realista, 0.4, lotes);
    expect(ritmo(c, lotes).prazoMeses).toBe(20);
    expect(ritmo(c, lotes).vendasMes).toBeCloseTo((264 * 0.6) / 20, 6);
  });
  it("mudar os lotes por mês mantém o lançamento e ajusta o prazo", () => {
    const c = comRitmo(p.cenarios.realista, 11);
    expect(c.lancPct).toBe(0.25);
    expect(ritmo(c, lotes).prazoMeses).toBe(18); // 198 lotes ÷ 11
    const lento = fluxoFinanceira(p, referencia(p), p.cenarios.realista);
    const rapido = fluxoFinanceira(p, referencia(p), c);
    expect(rapido.ultimoMes!).toBeLessThan(lento.ultimoMes!);
  });
});

describe("mercado", () => {
  it("aderência reproduz a tabela 6 da carta-proposta (10% de entrada, 120 meses, 8,5% ao ano, 15% da renda)", () => {
    const casos: [number, number, number][] = [
      [151190.48, 1664.31, 11095.4],
      [180000, 1981.45, 13209.65],
      [275000, 3027.21, 20181.41],
    ];
    for (const [preco, parcela, renda] of casos) {
      const r = aderencia(preco, ADERENCIA_PADRAO);
      expect(Math.abs(r.parcela - parcela)).toBeLessThan(0.05);
      expect(Math.abs(r.rendaMinima - renda)).toBeLessThan(0.5);
    }
    // a carta lê esse resultado como "classe A e a maior parte da B1"
    const r = aderencia(151190.48, ADERENCIA_PADRAO);
    expect(r.classes).toEqual(["A"]);
    expect(r.classeParcial).toBe("B1");
  });
  it("termômetro: piso, teto e posição do valor por m²", () => {
    const p = propostaDeExemplo();
    const t = termometro(p.pesquisa.amostras, 480)!;
    expect(t.n).toBe(6);
    expect(t.piso).toBeCloseTo(98000 / 250, 6);
    expect(t.teto).toBeCloseTo(250000 / 400, 6);
    expect(t.situacao).toBe("dentro");
    expect(t.posicao).toBeCloseTo((480 - 392) / (625 - 392), 6);
    expect(termometro(p.pesquisa.amostras, 300)!.situacao).toBe("abaixo");
    expect(termometro([], 480)).toBeNull();
  });
});

describe("pacote do proprietário", () => {
  const p = propostaDeExemplo();
  it("não leva dado interno", () => {
    const texto = JSON.stringify(montarPacote(p, INSTITUCIONAL_PADRAO));
    for (const chave of ["custoBase", "notasInternas", "origemId", "loteamentoPorM2", "condominioPorLote", "modulos", "criadaEm", "atualizadaEm", "ex-1", "esquema"]) {
      expect(texto).not.toContain(chave);
    }
    expect(texto).not.toContain(p.notasInternas);
  });
  it("tem exatamente os campos previstos", () => {
    expect(Object.keys(montarPacote(p, INSTITUCIONAL_PADRAO)).sort()).toEqual([
      "aderencia", "aproveitamento", "areaGlebaM2", "cenarios", "cidade", "cronograma", "custos", "dataProposta",
      "deducoes", "distratos", "ficticia", "fases", "gleba", "institucional", "intermediacao", "ipcaAno", "lat", "lng", "mercado", "nome", "ocultas", "permutaPct", "proprietario",
      "regularizacoes", "responsavel", "slug", "tamanhoLote", "textos", "tipo", "validade", "valorM2", "versao",
    ].sort());
    // O institucional vai sem os textos e as seções ocultas do padrão (os textos já vão juntados em `textos`).
    expect(Object.keys(montarPacote(p, INSTITUCIONAL_PADRAO).institucional).sort()).toEqual(
      ["apresentacao", "cidades", "indicadores", "lancamentos", "portfolio", "seloGptw", "seloGptwImagem"]);
  });
  it("bloco oculto não manda o dado: custos, mercado, IPCA, lançamentos, fotos", () => {
    const oculto = montarPacote({ ...p, ocultas: ["mercado", "proposta.custos", "fluxo.ipca", "quem-somos.lancamentos", "quem-somos.portfolio", "proposta.regularizacoes"] }, INSTITUCIONAL_PADRAO);
    expect(oculto.custos).toBeNull();
    expect(oculto.mercado).toBeNull();
    expect(oculto.ipcaAno).toBeNull();
    expect(oculto.institucional.lancamentos).toEqual([]);
    expect(oculto.institucional.portfolio).toEqual([]);
    expect(oculto.regularizacoes).toEqual([]);
    expect(JSON.stringify(oculto)).not.toContain("Ilha dos Açores");
    const tudo = montarPacote({ ...p, ocultas: [] }, INSTITUCIONAL_PADRAO);
    expect(tudo.custos).toEqual({ porM2: 130, porLote: null, cidadeReferencia: "Cidade Exemplo/RS", obrasEspeciais: 1500000, notaObrasEspeciais: p.custos.notaObrasEspeciais });
    expect(tudo.mercado!.amostras.length).toBe(6);
    expect(tudo.ipcaAno).toBe(0.049);
    const c = custosDeObra(tudo.custos!, produto(p, referencia(p)));
    expect(c.infraestrutura).toBeCloseTo(130 * 66000, 4);
    expect(c.porLote).toBeCloseTo((130 * 66000 + 1500000) / 264, 4);
  });
  it("a prévia com edição recebe tudo, para o bloco oculto poder voltar com um clique", () => {
    const previa = montarPacote({ ...p, ocultas: ["mercado", "proposta.custos"] }, INSTITUCIONAL_PADRAO, { completo: true });
    expect(previa.mercado).not.toBeNull();
    expect(previa.custos).not.toBeNull();
    expect(previa.ocultas).toEqual(["mercado", "proposta.custos"]);
  });
  it("ressalva da intermediação: vai marcada no pacote novo; oculta, não vai; a prévia com edição recebe", () => {
    expect(montarPacote(p, INSTITUCIONAL_PADRAO).intermediacao).toBe(true);
    expect(montarPacote({ ...p, ocultas: ["condicoes.intermediacao"] }, INSTITUCIONAL_PADRAO).intermediacao).toBe(false);
    expect(montarPacote({ ...p, ocultas: ["condicoes"] }, INSTITUCIONAL_PADRAO).intermediacao).toBe(false);
    expect(montarPacote({ ...p, ocultas: ["condicoes.intermediacao"] }, INSTITUCIONAL_PADRAO, { completo: true }).intermediacao).toBe(true);
    // O texto diz de quem é a comissão e a separa da comissão de venda dos lotes, que é uma dedução da permuta financeira.
    expect(textoPadrao("condicoes.intermediacao.texto")).toContain("responsabilidade do proprietário do terreno");
    expect(textoPadrao("condicoes.intermediacao.texto")).toContain("não se confunde com a comissão de venda dos lotes");
    expect(BLOCOS.map((b) => b.id)).toContain("condicoes.intermediacao");
  });
  it("custos de obra ficam ocultos por padrão", () => {
    expect(montarPacote(p, INSTITUCIONAL_PADRAO).custos).toBeNull();
  });
  it("textos: o da proposta vence o do padrão da Young, que vence o do sistema", () => {
    const inst = { ...INSTITUCIONAL_PADRAO, textos: { "fecho.titulo": "Vamos conversar", "rodape.frase": "Frase da Young" } };
    const pac = montarPacote({ ...p, textos: { "fecho.titulo": "Próximos passos desta proposta" } }, inst);
    expect(pac.textos).toEqual({ "fecho.titulo": "Próximos passos desta proposta", "rodape.frase": "Frase da Young" });
  });
  it("proposta nova tem pendências; a de exemplo, não", () => {
    expect(pendencias(propostaNova()).length).toBeGreaterThan(3);
    expect(pendencias(p)).toEqual([]);
  });
});

describe("padrões e conferência interna", () => {
  it("imposto da carta: 6,73% com o adicional de IR", () => {
    expect(impostoTotal(DEDUCOES_PADRAO)).toBeCloseTo(0.0673, 6);
  });
  it("RET: alíquota única de 4% no lugar da soma dos impostos, e o repasse aumenta", () => {
    const p = propostaDeExemplo();
    const ret: Proposta = { ...p, deducoes: { ...p.deducoes, regime: "ret" } };
    expect(impostoTotal(ret.deducoes)).toBe(0.04);
    const presumido = fluxoFinanceira(p, referencia(p), p.cenarios.realista);
    const noRet = fluxoFinanceira(ret, referencia(ret), ret.cenarios.realista);
    expect(noRet.imposto / noRet.receita).toBeCloseTo(0.04, 6);
    expect(presumido.imposto / presumido.receita).toBeCloseTo(0.0673, 6);
    expect(noRet.total).toBeGreaterThan(presumido.total);
    expect(pendencias({ ...ret, deducoes: { ...ret.deducoes, retPct: 0 } })).toContain("Alíquota do RET");
  });
  it("juros sempre em taxa efetiva: 12% ao ano = 0,949% ao mês", () => {
    expect(jurosMensal(0.12)).toBeCloseTo(0.00948879, 7);
    expect(Math.pow(1 + jurosMensal(0.12), 12) - 1).toBeCloseTo(0.12, 10);
  });
  it("margem interna cai quando o preço cai", () => {
    const p = propostaDeExemplo();
    const ref = margemInterna(p, referencia(p), "financeira");
    const piso = margemInterna(p, { ...referencia(p), valorM2: p.valorM2.min }, "financeira");
    expect(ref.obra).toBeCloseTo(130 * 66000, 4);
    expect(piso.margem).toBeLessThan(ref.margem);
  });
});

describe("seções e textos", () => {
  it("ocultar uma seção oculta os blocos dela", () => {
    expect(visivel([], "fluxo.financeira")).toBe(true);
    expect(visivel(["fluxo.financeira"], "fluxo.financeira")).toBe(false);
    expect(visivel(["fluxo"], "fluxo.financeira")).toBe(false);
    expect(visivel(["fluxo.financeira"], "fluxo")).toBe(true);
  });
  it("lista de ocultos só aceita identificadores que existem, sem repetição", () => {
    expect(limparOcultas(["mercado", "mercado", "inventado", 3, "fluxo.ipca"])).toEqual(["mercado", "fluxo.ipca"]);
    expect(limparOcultas("mercado")).toEqual([]);
  });
  it("toda chave de texto é única e tem texto padrão", () => {
    expect(new Set(TEXTOS.map((t) => t.chave)).size).toBe(TEXTOS.length);
    for (const t of TEXTOS) expect(t.padrao.trim().length).toBeGreaterThan(0);
  });
  it("variáveis entre chaves são trocadas; a desconhecida fica como está", () => {
    expect(preencher("Permuta de {permuta} em {cidade}; {naoExiste}", { permuta: "20%", cidade: "Cidade Exemplo" })).toBe("Permuta de 20% em Cidade Exemplo; {naoExiste}");
  });
  it("texto vazio ou igual ao do sistema não conta como alterado; chave desconhecida é descartada", () => {
    const padrao = textoPadrao("fecho.titulo");
    expect(juntarTextos({ "fecho.titulo": padrao, "rodape.frase": "  ", "inventada": "x", "capa.sobre": " Proposta de permuta " })).toEqual({ "capa.sobre": "Proposta de permuta" });
    expect(molde({ "fecho.titulo": "" }, "fecho.titulo")).toBe(padrao);
    // camada vazia não apaga o que veio do padrão da Young
    expect(juntarTextos({ "capa.sobre": "Da Young" }, { "capa.sobre": "" })).toEqual({ "capa.sobre": "Da Young" });
  });
});

describe("localização dos empreendimentos pelo link do Google Maps", () => {
  it("lê as coordenadas dos formatos de link que o Google Maps gera", () => {
    // lugar aberto no computador: vale o ponto do lugar (!3d!4d), não o centro da tela (@)
    expect(coordenadasDoLink("https://www.google.com/maps/place/Lugar+de+Exemplo/@-29.8312,-50.5301,15z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-29.8401234!4d-50.5198765!16s"))
      .toEqual({ lat: -29.840123, lng: -50.519876 });
    expect(coordenadasDoLink("https://www.google.com/maps/@-30.0346,-51.2177,12z")).toEqual({ lat: -30.0346, lng: -51.2177 });
    expect(coordenadasDoLink("https://www.google.com/maps?q=-29.7833,-55.7919")).toEqual({ lat: -29.7833, lng: -55.7919 });
    expect(coordenadasDoLink("https://maps.google.com/?q=-28.6436%2C-53.6062&z=14")).toEqual({ lat: -28.6436, lng: -53.6062 });
    expect(coordenadasDoLink("https://www.google.com/maps/search/?api=1&query=-28.66,-56.0044")).toEqual({ lat: -28.66, lng: -56.0044 });
    expect(coordenadasDoLink("https://www.google.com/maps/place/-30.8908,-55.5328")).toEqual({ lat: -30.8908, lng: -55.5328 });
  });
  it("link sem coordenadas, ou com números impossíveis, não localiza", () => {
    expect(coordenadasDoLink("https://maps.app.goo.gl/AbCdEf123")).toBeNull();
    expect(coordenadasDoLink("https://www.google.com/maps/place/Lugar+de+Exemplo/data=!4m2!3m1!1s0x0:0x0")).toBeNull();
    expect(coordenadasDoLink("https://www.google.com/maps/@-130.5,-51.2,12z")).toBeNull();
    expect(coordenadasDoLink("")).toBeNull();
  });
  it("só aceita link do Google Maps, em https", () => {
    expect(linkDoGoogleMaps("https://maps.app.goo.gl/AbCdEf123")).toBe(true);
    expect(linkCurto("https://maps.app.goo.gl/AbCdEf123")).toBe(true);
    expect(linkCurto("https://www.google.com/maps/@-30,-51,12z")).toBe(false);
    expect(linkDoGoogleMaps("https://www.google.com.br/maps/place/x")).toBe(true);
    expect(linkDoGoogleMaps("http://www.google.com/maps")).toBe(false);
    expect(linkDoGoogleMaps("https://google.com.exemplo.net/maps")).toBe(false);
    expect(linkDoGoogleMaps("javascript:alert(1)")).toBe(false);
    expect(linkSeguro("https://exemplo.net/qualquer")).toBe("");
  });
  it("o pacote leva o link e as coordenadas; com o mapa oculto, as coordenadas não vão; link de outro site não vai", () => {
    const inst = { ...INSTITUCIONAL_PADRAO, portfolio: [
      { nome: "Empreendimento A", cidade: "Cidade A", foto: "", mapa: "https://maps.app.goo.gl/AbCdEf123", lat: -29.84, lng: -50.52 },
      { nome: "Empreendimento B", cidade: "Cidade B", foto: "", mapa: "https://exemplo.net/qualquer", lat: null, lng: null },
    ] };
    const p = propostaDeExemplo();
    expect(montarPacote(p, inst).institucional.portfolio).toEqual([
      { nome: "Empreendimento A", cidade: "Cidade A", foto: "", mapa: "https://maps.app.goo.gl/AbCdEf123", lat: -29.84, lng: -50.52 },
      { nome: "Empreendimento B", cidade: "Cidade B", foto: "", mapa: "", lat: null, lng: null },
    ]);
    const semMapa = montarPacote({ ...p, ocultas: [...p.ocultas, "quem-somos.mapa"] }, inst).institucional.portfolio[0];
    expect(semMapa).toEqual({ nome: "Empreendimento A", cidade: "Cidade A", foto: "", mapa: "https://maps.app.goo.gl/AbCdEf123", lat: null, lng: null });
  });
  it("padrão gravado antes do mapa ganha os campos vazios", () => {
    const i = normalizarInstitucional({ ...INSTITUCIONAL_PADRAO, portfolio: [{ nome: "Aurora", cidade: "Sant'Ana do Livramento", foto: "" }] });
    expect(i.portfolio).toEqual([{ nome: "Aurora", cidade: "Sant'Ana do Livramento", foto: "", mapa: "", lat: null, lng: null }]);
  });
});

describe("textos usados na página", () => {
  it("toda chave de texto escrita no código da página existe no cadastro de textos", () => {
    const pasta = resolve(__dirname, "../cliente");
    const arquivos = [...readdirSync(pasta), ...readdirSync(resolve(pasta, "secoes")).map((a) => "secoes/" + a)].filter((a) => a.endsWith(".tsx"));
    const usadas = new Set<string>();
    for (const a of arquivos) {
      const fonte = readFileSync(resolve(pasta, a), "utf8");
      // k="chave", tx("chave"), linha("chave", "chave.nota"…) e texto: "chave": só chaves escritas por inteiro.
      for (const m of fonte.matchAll(/"((?:capa|simulacao|regua|quem-somos|proposta|mercado|fluxo|condicoes|fecho|rodape)\.[a-z0-9.-]+)"/g)) usadas.add(m[1]);
    }
    const cadastradas = new Set(TEXTOS.map((t) => t.chave));
    // identificadores de bloco (proposta.fatos, fluxo.ipca…) têm o mesmo formato e não são textos
    const blocos = new Set(BLOCOS.map((b) => b.id));
    // chave terminada em ponto é o começo de uma chave montada ("fluxo.cenario." + cenário)
    const faltando = [...usadas].filter((k) => !k.endsWith(".") && !cadastradas.has(k) && !blocos.has(k));
    expect(faltando).toEqual([]);
    expect(usadas.size).toBeGreaterThan(150);
  });
  it("as linhas da planilha se chamam Participação e Distribuição", () => {
    expect(textoPadrao("fluxo.planilha.participacao")).toBe("Participação");
    expect(textoPadrao("fluxo.planilha.distribuicao")).toBe("(=) Distribuição");
  });
});

describe("painel gravado no formato antigo", () => {
  const antigo = () => {
    const { valorM2, ocultas, textos, nome, esquema, ...resto } = propostaDeExemplo();
    void valorM2; void ocultas; void textos; void nome; void esquema;
    const { regime, retPct, ...deducoes } = resto.deducoes;
    void regime; void retPct;
    return { ...resto, deducoes, valorLote: { ref: 120000, min: 95000, max: 150000 }, conversaoJuros: "simples", modulos: { mercado: false, custos: true, ipca: true } };
  };
  it("valor do lote vira valor por m², pelo tamanho de referência", () => {
    const p = normalizarPainel(antigo());
    expect(p.valorM2).toEqual({ ref: 480, min: 380, max: 600 });
    expect(produto(p, referencia(p)).valorLote).toBe(120000);
    expect(p.esquema).toBe(2);
    expect("valorLote" in p).toBe(false);
    expect("conversaoJuros" in p).toBe(false);
    expect("modulos" in p).toBe(false);
  });
  it("módulos viram blocos ocultos; regime começa no lucro presumido; ganha nome", () => {
    const p = normalizarPainel(antigo());
    expect(p.ocultas).toEqual(["mercado"]);
    expect(p.deducoes.regime).toBe("presumido");
    expect(p.deducoes.retPct).toBe(0.04);
    expect(p.deducoes.taxaAdm).toBe(0.0755);
    expect(p.distratos).toEqual(DISTRATOS_PADRAO);                 // entra desligado
    expect(p.cenarios.realista.razaoVenda).toBe(1.3);
    expect(p.nome).toMatch(/^Proposta de /);
    expect(pendencias(p)).toEqual([]);
  });
  it("painel já no formato novo passa igual", () => {
    const p = propostaDeExemplo();
    expect(normalizarPainel(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
  it("padrão antigo ganha textos, seções ocultas e o campo de foto", () => {
    const { textos, ocultas, seloGptwImagem, ...resto } = INSTITUCIONAL_PADRAO;
    void textos; void ocultas; void seloGptwImagem;
    const i = normalizarInstitucional({ ...resto, portfolio: [{ nome: "Aurora", cidade: "Sant'Ana do Livramento" }] });
    expect(i.portfolio).toEqual([{ nome: "Aurora", cidade: "Sant'Ana do Livramento", foto: "", mapa: "", lat: null, lng: null }]);
    expect(i.ocultas).toEqual(["proposta.custos"]);
    expect(i.textos).toEqual({});
    expect(i.seloGptwImagem).toBe("");
    expect(normalizarInstitucional(null).apresentacao.length).toBe(2);
  });
});
