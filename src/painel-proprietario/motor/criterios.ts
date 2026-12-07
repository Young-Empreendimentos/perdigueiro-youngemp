/* Catálogo de indicadores e critérios de investimento cadastráveis. */
import type { Cenario, Indicadores } from "./tipos";

export type Unidade = "pct" | "meses" | "reais" | "vezes";

export interface DefIndicador {
  chave: string;
  nome: string;
  unidade: Unidade;
  nota?: string;
  esclarecimento?: string;   // texto mostrado ao passar o mouse no ícone ao lado do nome
}

const TIR_ESCL = "TIR real: rendimento acima da inflação, ou seja, IPCA mais este percentual ao ano. O fluxo é montado em reais de hoje, sem inflação projetada, porque as parcelas são corrigidas e a obra encarece junto; o juro embutido no contrato entra. Compare com a taxa real de um título do Tesouro (NTN-B), não com a Selic. Não depende da taxa de desconto dos parâmetros.";

export const INDICADORES: DefIndicador[] = [
  { chave: "margemBruta", nome: "Margem bruta sobre o preço do lote", unidade: "pct", nota: "a preços à vista: parte da Young nas vendas depois de comissão e imposto, menos marketing, obra e taxa do estoque, sobre o VGV de todos os lotes", esclarecimento: "Usa preços à vista (de tabela), não o valor de contrato, que embute juros. A base é o VGV de todos os lotes da fase, inclusive os do terrenista na permuta física." },
  { chave: "margemLiquida", nome: "Margem líquida sobre o preço do lote", unidade: "pct", nota: "margem bruta menos o custo fixo da matriz alocado ÷ VGV à vista", esclarecimento: "Custo fixo alocado: rateio do overhead da matriz pelo VGV de tabela entre os empreendimentos com obra não concluída, ou o valor mensal informado na fase." },
  { chave: "exposicao", nome: "Exposição máxima de caixa", unidade: "reais", nota: "ponto mais baixo do caixa acumulado do projeto", esclarecimento: "É o máximo de dinheiro que a Young chega a ter colocado no projeto ao mesmo tempo. Antes do custo fixo da matriz." },
  { chave: "payback", nome: "Payback desde o início da obra", unidade: "meses", nota: "conta o mês de retorno", esclarecimento: "Meses do início da obra até o caixa acumulado voltar a zero, contando o mês de retorno. Sem desconto: cada real vale o mesmo em qualquer mês." },
  { chave: "paybackDescontado", nome: "Payback descontado", unidade: "meses", nota: "sobre o fluxo trazido a valor presente", esclarecimento: "Igual ao payback, mas cada mês é trazido a valor presente pela taxa de desconto dos parâmetros. Por isso é sempre igual ou maior." },
  { chave: "vpl", nome: "VPL", unidade: "reais", nota: "à taxa de desconto dos parâmetros", esclarecimento: "Valor presente líquido: soma do fluxo de caixa descontado à taxa dos parâmetros. O mês 0 não é descontado; a função VPL do Excel desconta um mês a mais e dá um número um pouco menor." },
  { chave: "tir", nome: "TIR real ao ano", unidade: "pct", esclarecimento: TIR_ESCL },
  { chave: "roi", nome: "ROI", unidade: "pct", nota: "resultado do projeto ÷ exposição máxima", esclarecimento: "Resultado total do projeto dividido pela exposição máxima de caixa. Não é o resultado sobre o custo de obra." },
  { chave: "roiVP", nome: "ROI a valor presente", unidade: "pct", nota: "VPL ÷ exposição máxima descontada", esclarecimento: "VPL dividido pela exposição máxima medida no fluxo já descontado." },
  { chave: "curtoPrazo", nome: "Caixa de curto prazo", unidade: "pct", nota: "parte do valor de contrato que entra em até 36 meses da venda", esclarecimento: "Mostra quanto do valor vendido entra cedo. Quanto menor, mais o caixa depende de parcelas longas." },
  { chave: "exposicaoLiq", nome: "Exposição máxima, com custo fixo", unidade: "reais" },
  { chave: "paybackLiq", nome: "Payback, com custo fixo", unidade: "meses" },
  { chave: "paybackDescontadoLiq", nome: "Payback descontado, com custo fixo", unidade: "meses" },
  { chave: "vplLiq", nome: "VPL, com custo fixo", unidade: "reais" },
  { chave: "tirLiq", nome: "TIR real ao ano, com custo fixo", unidade: "pct", esclarecimento: TIR_ESCL + " Aqui o fluxo já desconta o custo fixo da matriz alocado à fase." },
  { chave: "roiLiq", nome: "ROI, com custo fixo", unidade: "pct" },
  { chave: "roiVPLiq", nome: "ROI a valor presente, com custo fixo", unidade: "pct" },
];

export const defIndicador = (chave: string) => INDICADORES.find((i) => i.chave === chave);

export interface Criterio {
  id: string;
  nome: string;
  tipo: "indicador" | "checklist";
  indicador?: string;
  comparacao?: "ate" | "pelo_menos";
  limite?: number | null;          // null = limite ainda não definido
  cenario?: Cenario;
  ativo: boolean;
}

/* Padrão: os do plano estratégico (payback e margem) mais os combinados em 17/11/2026.
   O critério de caixa da empresa ficou de fora por decisão de Eduardo. Limites em branco são dele. */
export const CRITERIOS_PADRAO: Criterio[] = [
  { id: "payback", nome: "Payback desde o início da obra", tipo: "indicador", indicador: "payback", comparacao: "ate", limite: 48, cenario: "realista", ativo: true },
  { id: "margem-bruta", nome: "Margem bruta sobre o preço do lote", tipo: "indicador", indicador: "margemBruta", comparacao: "pelo_menos", limite: 0.25, cenario: "realista", ativo: true },
  { id: "margem-liquida", nome: "Margem líquida sobre o preço do lote", tipo: "indicador", indicador: "margemLiquida", comparacao: "pelo_menos", limite: null, cenario: "realista", ativo: true },
  { id: "exposicao", nome: "Exposição máxima de caixa", tipo: "indicador", indicador: "exposicao", comparacao: "ate", limite: null, cenario: "pessimista", ativo: true },
  { id: "tir", nome: "TIR nominal mínima", tipo: "indicador", indicador: "tir", comparacao: "pelo_menos", limite: null, cenario: "realista", ativo: true },
  { id: "so-permuta", nome: "Área em permuta, sem compra", tipo: "checklist", ativo: true },
  { id: "capital-proprio", nome: "100% capital próprio", tipo: "checklist", ativo: true },
  { id: "caixa-obra-pessimista", nome: "Há caixa para concluir a obra no cenário pessimista", tipo: "checklist", ativo: true },
  { id: "150-lotes", nome: "Não exige mais de 150 lotes em região de fluxo migratório negativo", tipo: "checklist", ativo: true },
];

export type Situacao = "atende" | "nao_atende" | "sem_limite" | "sem_dado" | "nao_respondido";

export interface Avaliacao {
  criterio: Criterio;
  situacao: Situacao;
  valor: number | null;
}

export function avaliar(
  criterios: Criterio[],
  indPorCenario: Partial<Record<Cenario, Indicadores>>,
  checklist: Record<string, boolean | undefined>,
): Avaliacao[] {
  return criterios.filter((c) => c.ativo).map((c) => {
    if (c.tipo === "checklist") {
      const r = checklist[c.id];
      return { criterio: c, valor: null, situacao: r === undefined ? "nao_respondido" : r ? "atende" : "nao_atende" };
    }
    const ind = c.cenario ? indPorCenario[c.cenario] : undefined;
    const temValor = !!ind && c.indicador! in ind;
    const valor = temValor ? ind![c.indicador!] : null;
    if (!ind) return { criterio: c, valor: null, situacao: "sem_dado" };
    if (c.limite === null || c.limite === undefined) return { criterio: c, valor, situacao: "sem_limite" };
    // valor nulo com cenário calculado: payback que nunca retorna reprova; TIR inexistente fica sem dado
    if (valor === null) return { criterio: c, valor, situacao: c.comparacao === "ate" ? "nao_atende" : "sem_dado" };
    const ok = c.comparacao === "ate" ? valor <= c.limite + 1e-9 : valor >= c.limite - 1e-9;
    return { criterio: c, valor, situacao: ok ? "atende" : "nao_atende" };
  });
}
