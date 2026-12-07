/* Painel do proprietário puxa as premissas de uma viabilidade da gleba (pedido de Eduardo em 03/12/2026).

   É uma CÓPIA, feita no momento em que se pede: depois dela, tudo continua editável no painel, e mexer no painel não
   altera a viabilidade (nem o contrário). Só funções puras, para serem testadas.

   Os dois cadastros não são iguais. O que tem correspondência direta é copiado; o que não tem fica como está no
   painel, e a função diz o que ficou de fora (`avisos`), para ninguém supor que veio tudo. */
import { resolver } from "@/painel-proprietario/motor/motor";
import { CENARIOS, type Premissas, type PremissasCenario } from "@/painel-proprietario/motor/tipos";
import { somaDosImpostos } from "@/painel-proprietario/proposta/calculo";
import type { CenarioVenda, Faixa, Financiamento, Proposta } from "@/painel-proprietario/proposta/tipos";

/* Uma viabilidade da gleba da proposta, como o painel a recebe para oferecer a cópia. */
export interface ViabilidadeDoPainel { id: string; nome: string; principal: boolean; premissas: Premissas }

export interface CopiaDaViabilidade {
  parte: Partial<Proposta>;  // o que muda no painel
  trouxe: string[];          // o que foi copiado, em palavras
  avisos: string[];          // o que não foi copiado ou foi aproximado
}

const arred = (v: number, casas: number) => { const f = 10 ** casas; return Math.round(v * f) / f; };
const pctTexto = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(v * 100) + "%";
const numTexto = (v: number, casas = 0) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: casas }).format(v);
const NOME = { pessimista: "pessimista", realista: "realista", otimista: "otimista" } as const;

/* Régua do painel com a referência nova. Mínimo e máximo acompanham na mesma proporção que tinham em relação à
   referência antiga; régua ainda em branco fica só com a referência (mínimo = máximo), para quem monta abrir a faixa. */
export function recentrar(f: Faixa, ref: number, casas: number, teto = Infinity): Faixa {
  const valida = f.ref > 0 && f.min > 0 && f.min <= f.ref && f.ref <= f.max;
  const r = Math.min(teto, arred(ref, casas));
  if (!valida) return { ref: r, min: r, max: r };
  return { ref: r, min: Math.min(r, arred((r * f.min) / f.ref, casas)), max: Math.min(teto, Math.max(r, arred((r * f.max) / f.ref, casas))) };
}

/* Juros ao mês da viabilidade → taxa efetiva ao ano do painel (0,949% ao mês = 12% ao ano). */
export const jurosAoAno = (jurosMes: number) => (jurosMes > 0 ? arred(Math.pow(1 + jurosMes, 12) - 1, 6) : 0);

/* Cenário da viabilidade no formato do painel. O painel não tem lançamento de mais de um mês nem venda mês a mês:
   nesses casos a cópia aproxima e avisa. */
function cenarioDoPainel(pc: PremissasCenario, atual: CenarioVenda, lotesVenda: number, nome: string, avisos: string[]): CenarioVenda {
  const financiamentos: Financiamento[] = pc.fluxos
    .filter((f) => f.pct > 0)
    .map((f) => ({ pct: f.pct, entrada: f.entrada, parcelas: Math.round(f.parcelas), jurosAno: jurosAoAno(f.jurosMes) }));
  const base: CenarioVenda = {
    ...atual,
    vistaPct: Math.min(1, Math.max(0, pc.vistaPct || 0)),
    // Tudo à vista na viabilidade: os tipos de financiamento do painel ficam como estavam (não são usados).
    financiamentos: financiamentos.length ? financiamentos : atual.financiamentos,
  };
  if (pc.modoRitmo === "manual") {
    const v = [...(pc.vendasManuais ?? [])];
    while (v.length && !(v[v.length - 1] > 0)) v.pop();
    const total = v.reduce((a, x) => a + Math.max(0, x || 0), 0);
    const primeiro = Math.max(0, v[0] ?? 0);
    avisos.push(`Cenário ${nome}: na viabilidade as vendas são informadas mês a mês; no painel ficaram como lançamento de ${pctTexto(lotesVenda > 0 ? Math.min(1, primeiro / lotesVenda) : 0)} e o restante em ${Math.max(1, v.length - 1)} meses. Confira.`);
    if (total < lotesVenda - 1e-6) avisos.push(`Cenário ${nome}: a viabilidade vende ${numTexto(total, 1)} de ${numTexto(lotesVenda)} lotes; o painel sempre vende todos.`);
    return { ...base, lancPct: lotesVenda > 0 ? Math.min(1, primeiro / lotesVenda) : 0, modoRitmo: "prazo", prazoMeses: Math.max(1, v.length - 1), vendasMes: 0 };
  }
  if (pc.lancPct > 0 && Math.round(pc.lancMeses) > 1) {
    avisos.push(`Cenário ${nome}: na viabilidade o lançamento dura ${Math.round(pc.lancMeses)} meses; no painel, o lançamento é sempre o primeiro mês de vendas.`);
  }
  return {
    ...base,
    lancPct: Math.min(1, Math.max(0, pc.lancPct || 0)),
    modoRitmo: pc.modoRitmo,
    prazoMeses: Math.max(0, Math.round(pc.prazoMeses || 0)),
    vendasMes: Math.max(0, pc.vendasMes || 0),
  };
}

/* O que muda no painel ao trazer as premissas da viabilidade `v`. Não altera `painel` nem `v`. */
export function trazerDaViabilidade(painel: Proposta, v: Premissas): CopiaDaViabilidade {
  const b = resolver(v);
  const parte: Partial<Proposta> = {};
  const trouxe: string[] = [];
  const avisos: string[] = [];

  // Área, produto e preço
  const areaM2 = v.areaTotalHa > 0 ? arred(v.areaTotalHa * 10000, 2) : 0;
  if (areaM2 > 0) {
    parte.areaGlebaM2 = areaM2;
    trouxe.push(`Área da gleba: ${numTexto(v.areaTotalHa, 2)} ha`);
  } else avisos.push("A viabilidade não tem a área da gleba: a área e o aproveitamento do painel ficaram como estavam.");

  /* O painel sempre estima os lotes: área × aproveitamento ÷ tamanho do lote, arredondado para baixo. Para a conta
     dele dar os mesmos lotes da viabilidade, o tamanho do lote é o médio de fato (área vendável ÷ lotes), arredondado
     para baixo, e o aproveitamento de um quadro de áreas definido é arredondado para cima. */
  const aproveitamento = v.produtoModo === "estimado" ? v.aproveitamento
    : areaM2 > 0 && b.areaVendavel > 0 ? Math.ceil((b.areaVendavel / areaM2) * 1e6 - 1e-6) / 1e6 : 0;
  if (areaM2 > 0 && aproveitamento > 0) {
    parte.aproveitamento = recentrar(painel.aproveitamento, aproveitamento, 6, 1);
    trouxe.push(`Aproveitamento: ${pctTexto(parte.aproveitamento.ref)}`);
    if (aproveitamento > 1) avisos.push("O aproveitamento da viabilidade passa de 100% da área da gleba: no painel ficou em 100%. Confira a área.");
  } else if (areaM2 > 0) avisos.push("A viabilidade não tem aproveitamento nem área vendável: o aproveitamento do painel ficou como estava.");

  if (b.areaLote > 0) {
    parte.tamanhoLote = recentrar(painel.tamanhoLote, Math.floor(b.areaLote * 100 + 1e-6) / 100, 2);
    trouxe.push(`Tamanho médio do lote: ${numTexto(parte.tamanhoLote.ref, 2)} m² (área vendável ÷ lotes)`);
  } else avisos.push("A viabilidade não tem o tamanho do lote (falta a área vendável): o tamanho de lote do painel ficou como estava.");

  if (parte.areaGlebaM2 && parte.aproveitamento && parte.tamanhoLote) {
    const lotesNoPainel = Math.floor((parte.areaGlebaM2 * parte.aproveitamento.ref) / parte.tamanhoLote.ref + 1e-9);
    if (lotesNoPainel !== b.lotes) avisos.push(`Lotes: a viabilidade tem ${numTexto(b.lotes)}; com estas réguas o painel calcula ${numTexto(lotesNoPainel)}. Ajuste o aproveitamento ou o tamanho do lote.`);
  }

  if (b.precoM2 > 0) {
    parte.valorM2 = recentrar(painel.valorM2, b.precoM2, 2);
    trouxe.push(`Valor por m² de lote: R$ ${numTexto(parte.valorM2.ref, 2)}`);
  } else avisos.push("A viabilidade não tem preço por m² (falta preço ou área vendável): o valor por m² do painel ficou como estava.");

  const semFaixa = [parte.aproveitamento, parte.tamanhoLote, parte.valorM2].some((f) => f && f.min === f.max);
  if (semFaixa) avisos.push("Régua que estava em branco ficou só com a referência: abra o mínimo e o máximo na aba Produto e réguas.");

  // Permuta e deduções
  if (v.parceiroPct > 0) {
    parte.permutaPct = Math.min(1, v.parceiroPct);
    trouxe.push(`Taxa de permuta: ${pctTexto(parte.permutaPct)}`);
  } else avisos.push("A viabilidade não tem parte do terrenista: a taxa de permuta do painel ficou como estava.");
  if (v.terrenistaModo === "fisica") avisos.push("A viabilidade é de permuta física. O painel mostra as duas formas (lotes e permuta financeira) com a mesma taxa.");

  const deducoes = { ...painel.deducoes, taxaAdm: v.terrenistaTaxaAdm, comissao: v.comissaoPct };
  trouxe.push(`Comissão: ${pctTexto(v.comissaoPct)}`, `Taxa de administração: ${pctTexto(v.terrenistaTaxaAdm)}`);
  if (v.ret) {
    deducoes.regime = "ret";
    deducoes.retPct = v.impostoPct;
    trouxe.push(`Impostos: RET, ${pctTexto(v.impostoPct)}`);
  } else {
    deducoes.regime = "presumido";
    const soma = somaDosImpostos(painel.deducoes.impostos);
    if (Math.abs(soma - v.impostoPct) > 0.00005) {
      avisos.push(`Impostos: a viabilidade usa ${pctTexto(v.impostoPct)}; o painel detalha o lucro presumido por tributo, e a composição dele soma ${pctTexto(soma)}. A composição não foi alterada: ajuste na aba Deduções e prazos se for o caso.`);
    } else trouxe.push(`Impostos: lucro presumido, ${pctTexto(soma)}`);
  }
  parte.deducoes = deducoes;
  if (v.marketingPct > 0) avisos.push(`Marketing: na viabilidade é custo da Young (${pctTexto(v.marketingPct)} do VGV); no painel, marketing é uma dedução dividida com o proprietário. As outras deduções do painel não foram alteradas.`);
  if (v.investidorPct > 0) avisos.push("O investidor da viabilidade não entra no painel do proprietário.");
  if (b.desembolsosTotal > 0) avisos.push("Os outros desembolsos planejados da viabilidade (compra ou parcela de área, outorga etc.) são caixa da Young: não entram no painel do proprietário.");

  // Cenários
  const cenarios = { ...painel.cenarios };
  const copiados: string[] = [];
  for (const c of CENARIOS) {
    const pc = v.cenarios[c];
    if (!pc) { avisos.push(`A viabilidade não tem o cenário ${NOME[c]}: o do painel ficou como estava.`); continue; }
    cenarios[c] = cenarioDoPainel(pc, painel.cenarios[c], b.lotesVenda, NOME[c], avisos);
    copiados.push(NOME[c]);
  }
  if (copiados.length) {
    parte.cenarios = cenarios;
    trouxe.push(`Ritmo de venda e financiamento: cenário${copiados.length > 1 ? "s" : ""} ${copiados.join(", ")}`);
  }

  // Custo base de implantação (dado interno do painel)
  if (b.obraTotal > 0 && (b.areaVendavel > 0 || b.lotes > 0)) {
    parte.custoBase = {
      loteamentoPorM2: b.areaVendavel > 0 ? arred(b.obraTotal / b.areaVendavel, 2) : painel.custoBase.loteamentoPorM2,
      condominioPorLote: b.lotes > 0 ? arred(b.obraTotal / b.lotes, 2) : painel.custoBase.condominioPorLote,
    };
    trouxe.push(`Custo base de implantação: R$ ${numTexto(parte.custoBase.loteamentoPorM2, 2)} por m² vendável, R$ ${numTexto(parte.custoBase.condominioPorLote)} por lote`);
  }

  avisos.push("Não vêm da viabilidade: tipo de empreendimento, fases, data da proposta e cronograma de licenciamento, distratos, pesquisa de mercado e textos.");
  return { parte, trouxe, avisos };
}
