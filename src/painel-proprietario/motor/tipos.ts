/* Tipos do motor de viabilidade. Percentuais são frações (0,25 = 25%). Meses são "AAAA-MM". Valores em reais de hoje. */

export const CENARIOS = ["pessimista", "realista", "otimista"] as const;
export type Cenario = (typeof CENARIOS)[number];
export const MAX_FLUXOS = 3;

export interface FluxoPagamento {
  pct: number;       // parte das vendas que segue por este tipo de financiamento
  entrada: number;   // entrada, como fração do valor à vista
  parcelas: number;  // número de parcelas mensais do saldo
  jurosMes: number;  // juros ao mês (tabela Price); 0 = sem juros
}

export interface PremissasCenario {
  lancPct: number;                          // fração dos lotes à venda vendida no lançamento
  lancMeses: number;                        // duração do lançamento, em meses
  modoRitmo: "ritmo" | "prazo" | "manual";  // depois do lançamento: lotes por mês, prazo para vender o resto, ou mês a mês
  vendasMes: number;
  prazoMeses: number;
  vendasManuais: number[];                  // modo manual: lotes vendidos em cada mês, a partir do mês de início das vendas
  vistaPct: number;                         // parte das vendas paga à vista; o restante segue pelos tipos de financiamento
  fluxos: FluxoPagamento[];                 // até três tipos de financiamento
}

export interface ItemObra { nome: string; valor: number }
/* Desembolso planejado que não é obra nem permuta: compra ou parcela de área, outorga, contrapartida, projeto etc. */
export interface Desembolso {
  nome: string;
  valor: number;      // total, em reais de hoje
  mes: string;        // mês da primeira parcela, AAAA-MM
  parcelas: number;   // número de parcelas iguais
  intervalo: number;  // meses entre uma parcela e a seguinte (1 = mensal)
}

export interface Premissas {
  // Produto: quadro de áreas definido, ou estimativa por aproveitamento da gleba
  produtoModo: "quadro" | "estimado";
  lotes: number;                   // quadro: número de lotes
  areaVendavel: number;            // quadro: área útil (vendável), em m²
  areaTotalHa: number;             // área da gleba, em hectares (obrigatória no modo estimado; no quadro, serve ao resultado por hectare)
  aproveitamento: number;          // estimado: fração da gleba que vira área vendável
  tamanhoLote: number;             // estimado: tamanho médio do lote, em m²
  precoModo: "lote" | "m2";
  precoLote: number;               // preço médio à vista por lote
  precoM2: number;                 // preço à vista por m² de área vendável
  // Datas previstas
  mesLancamento: string;           // início das vendas
  mesInicioObra: string;
  obraMeses: number;
  // Custo de obra
  obraCustoModo: "total" | "lote" | "m2" | "itens";
  obraTotal: number;
  obraPorLote: number;
  obraPorM2: number;               // por m² de área vendável
  obraItens: ItemObra[];           // custo detalhado por item (terraplanagem, pavimentação, pluvial…)
  obraModo: "linear" | "cronograma";
  cronograma: number[];            // peso de cada mês da obra; normalizado pela soma
  // Terrenista
  terrenistaModo: "financeira" | "fisica";  // financeira: % do recebido; física: % dos lotes
  parceiroPct: number;
  terrenistaTaxaAdm: number;       // taxa de administração que a Young retém da parte do terrenista (permuta financeira)
  // Investidor: aporta dinheiro na obra e recebe uma parte da entrada líquida
  investidorPct: number;           // parte do investidor na entrada líquida
  investidorAporte: number;        // valor aportado, usado para pagar a obra
  investidorTaxaAdm: number;       // taxa de administração que a Young retém da parte do investidor
  investidorMesEntrada: number;    // meses depois do início da obra em que o aporte entra
  // Deduções
  comissaoPct: number;             // sobre a venda à vista
  marketingPct: number;            // orçamento de marketing, como fração do VGV à vista de todos os lotes; pago pela Young
  marketingMeses1: number;         // curva de gastos: meses da primeira etapa, a partir do início das vendas
  marketingParte1: number;         // parte do orçamento gasta na primeira etapa
  marketingMeses2: number;         // meses da segunda etapa, que recebe o restante
  impostoPct: number;              // sobre o recebido, na parte da Young
  ret: boolean;                    // regime especial de tributação
  // Lotes em estoque
  taxaEstoqueMes: number;          // taxa de condomínio ou associação, por lote em estoque, por mês
  taxaEstoqueInicio: "fim_obra" | "lancamento";
  // Custo fixo da matriz
  custoFixoModo: "rateio" | "manual";
  custoFixoMensal: number;         // modo manual: valor alocado por mês, do mês 0 ao fim da obra
  desembolsos?: Desembolso[];      // outros desembolsos planejados, pagos só pela Young
  cenarios: Partial<Record<Cenario, PremissasCenario>>;
}

/* Grandezas derivadas das premissas, comuns aos cenários. */
export interface Base {
  lotes: number;            // total de lotes da fase
  lotesTerrenista: number;  // permuta física: lotes entregues ao terrenista
  lotesVenda: number;       // lotes que a Young vende
  areaVendavel: number;     // m²
  areaLote: number;         // m² médios por lote
  precoLote: number;
  precoM2: number;
  vgvTotal: number;         // todos os lotes × preço (base do rateio de overhead)
  vgvVenda: number;         // lotes da Young × preço
  pctFinanceira: number;    // parte do terrenista na entrada líquida (permuta financeira)
  pctInvestidor: number;    // parte do investidor na entrada líquida
  pctYoung: number;         // parte direta da Young: 1 − terrenista − investidor
  fatorYoung: number;       // parte da Young com as taxas de administração que ela retém
  areaGlebaHa: number;      // hectares da gleba; 0 quando não informada
  marketingTotal: number;   // orçamento de marketing em reais
  desembolsosTotal: number; // soma dos outros desembolsos planejados
  obraTotal: number;
}

export interface Parametros {
  taxaDescontoAno: number;         // taxa real ao ano para VPL, valor presente e payback descontado
  overheadMensal: number;          // despesa da matriz a ratear, por mês
  vgvDemaisEmObra: number;         // VGV de tabela dos demais empreendimentos com obra não concluída
}

export interface Series {
  lotes: number[];
  vendasVista: number[];
  vendasNominal: number[];
  vendasVP: number[];
  recebido: number[];
  parceiro: number[];
  imposto: number[];
  comissao: number[];
  investidor: number[];            // parte bruta do investidor no recebido
  taxaAdm: number[];               // taxas de administração retidas pela Young (terrenista e investidor)
  liquidoVendas: number[];         // o que fica com a Young das vendas, antes de marketing, obra e estoque
  marketing: number[];
  obra: number[];
  aporte: number[];                // dinheiro do investidor aplicado na obra em cada mês
  desembolsos: number[];           // outros desembolsos planejados (área, outorga etc.)
  fluxoTerrenista: number[];       // o que o terrenista recebe, líquido (permuta financeira)
  fluxoInvestidor: number[];       // aporte (negativo) e recebimentos do investidor
  estoque: number[];               // taxa de condomínio ou associação dos lotes em estoque
  overhead: number[];
  fluxo: number[];                 // caixa do projeto, antes do custo fixo
  fluxoLiquido: number[];          // depois do custo fixo
  acumulado: number[];
  acumuladoLiquido: number[];
}

export interface Totais {
  lotesVendidos: number;
  lotesNaoVendidos: number;
  vgvVista: number;
  vgvNominal: number;
  vgvVP: number;
  recebido: number;
  parceiro: number;
  imposto: number;
  comissao: number;
  investidor: number;
  taxaAdm: number;
  marketing: number;
  obra: number;
  aporte: number;
  desembolsos: number;
  estoque: number;
  lucroBruto: number;
  overhead: number;
  lucroLiquido: number;
}

export type Indicadores = Record<string, number | null>;

export interface Resultado {
  meses: string[];
  mesObra: number;                 // índice do mês de início da obra
  base: Base;
  series: Series;
  totais: Totais;
  ind: Indicadores;
  terrenista: VisaoTerrenista;
  investidor: VisaoInvestidor | null;   // nulo quando não há investidor
}

export interface VisaoTerrenista {
  modo: "financeira" | "fisica";
  resultado: number;               // financeira: total líquido recebido. Física: VGV à vista dos lotes dele
  vpl: number | null;              // financeira: valor presente do que recebe. Física: não calculado (ele vende os próprios lotes)
  porHectare: number | null;       // resultado ÷ hectares da gleba
  lotes: number;                   // física: lotes que ficam com ele
}
export interface VisaoInvestidor {
  aporte: number;
  resultado: number;
  vpl: number;
  tir: number | null;
  payback: number | null;          // meses desde o aporte
  roi: number | null;              // resultado ÷ exposição máxima
}
