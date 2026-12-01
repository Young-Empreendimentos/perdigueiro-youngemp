/* Testes do cálculo da proposta. Os casos usam números de modelo (a planilha "Modelo 2025_2 Cenários de fluxo
   de caixa" e a carta-proposta modelo) ou inventados: não são premissas de nenhum negócio. */
import { describe, expect, it } from "vitest";
import planilha from "./planilha-cenarios";
import {
  aderencia, comLancamento, comRitmo, corrigirPeloIpca, custosDeObra, fluxoFinanceira, impostoTotal, limitesDeVelocidade,
  mesesLicenciamento, porAno, produto, referencia, ritmo, termometro,
} from "./calculo";
import { margemInterna } from "./interno";
import { ADERENCIA_PADRAO, CRONOGRAMA_PADRAO, DEDUCOES_PADRAO, INSTITUCIONAL_PADRAO, propostaDeExemplo, propostaNova } from "./padrao";
import { montarPacote, pendencias } from "./pacote";
import type { CenarioVenda, Proposta } from "./tipos";

const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);

/* ── Conferência contra a planilha de cenários enviada hoje aos proprietários ──────────────────────────
   A planilha: 420 lotes a R$ 130 mil; o proprietário recebe 21% da entrada líquida, menos 7,55% de taxa de
   administração; comissão de 6% sobre a venda, no mês da venda; imposto de 6% sobre o recebido; vendas à
   vista mais dois financiamentos em tabela Price (60 e 120 meses). Os valores dela são NOMINAIS: a taxa
   mensal é 1% (12% ao ano ÷ 12) mais 0,4% (IPCA de 4,9% ao ano ÷ 12, arredondado), ou seja, 1,4% ao mês.
   A primeira coluna é um mês sem vendas; as vendas começam na segunda. */
const daPlanilha = (): Proposta => ({
  ...propostaNova(),
  permutaPct: 0.21, areaGlebaM2: 210000, dataProposta: "2026-01-01",
  aproveitamento: { ref: 0.5, min: 0.5, max: 0.5 }, tamanhoLote: { ref: 250, min: 250, max: 250 }, valorLote: { ref: 130000, min: 130000, max: 130000 },
  conversaoJuros: "simples",
  cronograma: [{ nome: "mês sem vendas", meses: 1 }],
  deducoes: { taxaAdm: 0.0755, comissao: 0.06, impostos: { pis: 0.06, cofins: 0, csll: 0, irpj: 0, irpjAdicional: 0 } },
});
const cen = (lotesLanc: number, prazo: number, vista: number, parte1: number, entrada1: number, entrada2: number, jurosAno: number): CenarioVenda => ({
  lancPct: lotesLanc / 420, modoRitmo: "prazo", prazoMeses: prazo, vendasMes: 0, vistaPct: vista,
  financiamentos: [
    { pct: parte1, entrada: entrada1, parcelas: 60, jurosAno },
    { pct: 1 - parte1, entrada: entrada2, parcelas: 120, jurosAno },
  ],
});
const NOMINAL = 0.168; // 1,4% ao mês × 12
const REAL = 0.12;     // 1% ao mês × 12: os mesmos juros, sem o IPCA embutido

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
    expect(f.bruto - f.imposto - f.comissao - f.taxaAdm).toBeCloseTo(f.total, 2);
    // comissão: 6% de 21% do VGV
    expect(f.comissao).toBeCloseTo(0.21 * 0.06 * 54600000, 2);
  });
});

describe("produto e permuta física", () => {
  const p = propostaDeExemplo();
  it("lotes do proprietário arredondados e VGV dele", () => {
    const pr = produto(p, referencia(p));
    // 120.000 m² × 55% ÷ 250 m² = 264 lotes; 20% = 52,8 → 53 lotes
    expect(pr.lotes).toBe(264);
    expect(pr.lotesProprietario).toBe(53);
    expect(pr.vgvProprietario).toBe(53 * 120000);
    expect(pr.valorM2).toBe(480);
    expect(pr.porHectare).toBeCloseTo((53 * 120000) / 12, 6);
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
    for (const chave of ["custoBase", "notasInternas", "origemId", "loteamentoPorM2", "condominioPorLote", "modulos", "criadaEm", "atualizadaEm", "ex-1"]) {
      expect(texto).not.toContain(chave);
    }
    expect(texto).not.toContain(p.notasInternas);
  });
  it("tem exatamente os campos previstos", () => {
    expect(Object.keys(montarPacote(p, INSTITUCIONAL_PADRAO)).sort()).toEqual([
      "aderencia", "aproveitamento", "areaGlebaM2", "cenarios", "cidade", "conversaoJuros", "cronograma", "custos", "dataProposta",
      "deducoes", "ficticia", "fases", "gleba", "institucional", "ipcaAno", "lat", "lng", "mercado", "permutaPct", "proprietario",
      "regularizacoes", "responsavel", "slug", "tamanhoLote", "tipo", "validade", "valorLote", "versao",
    ].sort());
  });
  it("módulos opcionais: custos, mercado e IPCA só vão quando ligados", () => {
    const desligado = montarPacote({ ...p, modulos: { mercado: false, custos: false, ipca: false } }, INSTITUCIONAL_PADRAO);
    expect(desligado.custos).toBeNull();
    expect(desligado.mercado).toBeNull();
    expect(desligado.ipcaAno).toBeNull();
    const ligado = montarPacote({ ...p, modulos: { mercado: true, custos: true, ipca: true } }, INSTITUCIONAL_PADRAO);
    expect(ligado.custos).toEqual({ porM2: 130, porLote: null, cidadeReferencia: "Cidade Exemplo/RS", obrasEspeciais: 1500000, notaObrasEspeciais: p.custos.notaObrasEspeciais });
    const c = custosDeObra(ligado.custos!, produto(p, referencia(p)));
    expect(c.infraestrutura).toBeCloseTo(130 * 66000, 4);
    expect(c.porLote).toBeCloseTo((130 * 66000 + 1500000) / 264, 4);
  });
  it("proposta nova tem pendências; a de exemplo, não", () => {
    expect(pendencias(propostaNova()).length).toBeGreaterThan(3);
    expect(pendencias(p)).toEqual([]);
  });
});

describe("padrões e conferência interna", () => {
  it("imposto da carta: 6,73% com o adicional de IR", () => {
    expect(impostoTotal(DEDUCOES_PADRAO.impostos)).toBeCloseTo(0.0673, 6);
  });
  it("margem interna cai quando o preço cai", () => {
    const p = propostaDeExemplo();
    const ref = margemInterna(p, referencia(p), "financeira");
    const piso = margemInterna(p, { ...referencia(p), valorLote: p.valorLote.min }, "financeira");
    expect(ref.obra).toBeCloseTo(130 * 66000, 4);
    expect(piso.margem).toBeLessThan(ref.margem);
  });
});
