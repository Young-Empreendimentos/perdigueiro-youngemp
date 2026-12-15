/* Tipos do painel do proprietário. Percentuais são frações (0,25 = 25%). Datas "AAAA-MM-DD". Valores em reais de hoje.

   Há dois formatos, de propósito:
   - Proposta: o cadastro completo do painel, que só a Young vê.
   - PacoteCliente: o que a página do proprietário recebe. É montado campo a campo em pacote.ts;
     nada do cadastro interno passa para ele por acaso. */
import type { Cenario } from "../motor/tipos";

export type { Cenario };

/* Régua: valor de referência da Young e a faixa em que o proprietário pode simular. */
export interface Faixa { ref: number; min: number; max: number }

export interface Financiamento {
  pct: number;       // parte das vendas a prazo que segue por este tipo
  entrada: number;   // entrada, como fração do valor do lote
  parcelas: number;  // parcelas mensais
  jurosAno: number;  // juros ao ano (taxa efetiva), acima da correção monetária
}

export interface CenarioVenda {
  lancPct: number;                 // fração dos lotes vendida no lançamento (primeiro mês de vendas)
  modoRitmo: "prazo" | "ritmo";    // depois do lançamento: prazo para vender o resto, ou lotes por mês
  prazoMeses: number;
  vendasMes: number;
  vistaPct: number;                // parte das vendas paga à vista
  financiamentos: Financiamento[]; // até três tipos
  /* Razão de venda: contratos assinados ÷ lotes (1,30 = vendeu 30% a mais do que os lotes, por causa dos distratos).
     Só vale com os distratos ligados na proposta. Ausente ou 1 = sem distratos. */
  razaoVenda?: number;
}

/* Distratos (opcional; desligado por padrão). Parte das vendas é desfeita, o lote volta ao estoque e é vendido de
   novo. A quantidade vem da razão de venda de cada cenário; aqui fica o que acontece com cada contrato distratado. */
export interface Distratos {
  ativo?: boolean;            // no cadastro interno: ligado ou não. No pacote do proprietário só vai quando ligado.
  mesesAteDistrato: number;   // da venda ao distrato
  recebidoPct: number;        // recebido de um contrato distratado até o distrato, como parte do valor do lote
  retencaoPct: number;        // parte do recebido que fica; o resto é devolvido ao comprador no distrato
  custoPct: number;           // tabelionato, registro, leiloeiro etc., como parte do valor do lote, no mês do distrato
  comissaoPagaPct?: number;   // parte da comissão cheia que chega a ser paga numa venda desfeita (o resto é cancelado). Ausente = toda
  mesesAteRevenda: number;    // do distrato até o lote ser vendido de novo
}

export interface Fase {
  nome: string;
  parte: number;             // parte da área da gleba nesta fase (as partes são normalizadas pela soma)
  mesesAposPrimeira: number; // meses entre o início das vendas da primeira fase e o desta
}

export interface Impostos { pis: number; cofins: number; csll: number; irpj: number; irpjAdicional: number }

/* Regime de tributação das vendas: lucro presumido (soma da composição) ou RET (alíquota única). */
export type RegimeTributario = "presumido" | "ret";
export interface Deducoes { taxaAdm: number; comissao: number; regime: RegimeTributario; retPct: number; impostos: Impostos
  /* Outras deduções da permuta financeira, além de impostos, comissão e taxa de administração: marketing e as que a
     Young cadastrar. Entram antes da taxa de administração. Ausente = nenhuma. */
  outras?: OutraDeducao[];
}
/* Uma dedução personalizada. Base "venda": percentual do valor dos lotes vendidos (o VGV), no mês da venda.
   Base "recebido": percentual do que os compradores pagam, mês a mês.
   Sem percentual (pct nulo): a dedução consta nas condições da proposta, para o proprietário saber que existe, mas
   não desconta nada nas projeções, porque o valor é incerto (por exemplo, IPTU dos lotes em estoque). */
export interface OutraDeducao { nome: string; pct: number | null; base: "venda" | "recebido" }

export interface Etapa { nome: string; meses: number }

export interface Amostra {
  id: string;
  nome: string;
  tipo: string;
  preco: number;
  tamanhoM2: number;
  condicoes: string;
  lat: number | null;
  lng: number | null;
}

export interface ClasseRenda { nome: string; rendaRef: number } // renda familiar mensal de referência da classe

export interface Aderencia {
  entradaPct: number;
  prazoMeses: number;
  jurosAno: number;
  comprometimento: number;   // parte da renda familiar que a parcela pode ocupar
  classes: ClasseRenda[];    // da mais alta para a mais baixa
  fonteClasses: string;
}

export type SituacaoRegularizacao = "necessaria" | "nao_necessaria" | "a_verificar";
export interface Regularizacao { item: string; situacao: SituacaoRegularizacao; nota: string }

export type TipoEmpreendimento = "loteamento" | "condominio";

export interface Lancamento { ano: number; nome: string; cidade: string; lotes: number; vendasLancamento: number; video: string }
/* foto: endereço público da imagem (aérea), ou vazio. mapa: link do Google Maps do empreendimento, ou vazio.
   lat e lng: lidos do link (ou digitados), para o mapa dos empreendimentos no estado; nulos = fora do mapa. */
export interface Empreendimento { nome: string; cidade: string; foto: string; mapa: string; lat: number | null; lng: number | null }
export interface Indicador { valor: string; rotulo: string }

/* Padrão das propostas: vale para todas, e só administradores alteram (tela "Padrão do painel").
   Guarda o conteúdo de "Quem somos", os textos alterados em relação ao padrão do sistema e as seções ocultas por padrão. */
export interface Institucional {
  apresentacao: string[];
  indicadores: Indicador[];
  seloGptw: boolean;
  seloGptwImagem: string;            // endereço público da imagem oficial do selo; vazio = mostra só o texto
  lancamentos: Lancamento[];
  portfolio: Empreendimento[];
  cidades: string[];
  textos: Record<string, string>;    // chave do texto (ver textos.ts) → texto alterado
  ocultas: string[];                 // blocos (ver blocos.ts) que começam ocultos numa proposta nova
}

export interface Responsavel { nome: string; cargo: string; contato: string }

export const ESQUEMA_ATUAL = 2;

export interface Proposta {
  esquema: number;            // versão deste formato (ver normalizar.ts)
  id: string;                 // id da proposta do Perdigueiro a que o painel pertence
  slug: string;               // identificador do link; também é o código que o proprietário vê
  nome: string;               // nome da proposta para o proprietário (ex.: "Proposta de dezembro de 2026")
  ficticia: boolean;          // proposta de exemplo, com dados inventados
  criadaEm: string;
  atualizadaEm: string;

  proprietario: string;
  cidade: string;
  gleba: string;              // como a área é chamada na proposta
  lat: number | null;
  lng: number | null;
  tipo: TipoEmpreendimento;
  permutaPct: number;
  areaGlebaM2: number;

  aproveitamento: Faixa;      // fração da gleba que vira lote
  tamanhoLote: Faixa;         // m²
  valorM2: Faixa;             // valor de venda por m² de lote, à vista. O valor do lote é tamanho × valor por m².

  fases: Fase[];
  cenarios: Record<Cenario, CenarioVenda>;
  distratos: Distratos;        // opcional: só entra no cálculo e na página com `ativo`
  deducoes: Deducoes;
  cronograma: Etapa[];        // licenciamento, antes do início das vendas
  dataProposta: string;
  validade: string;

  pesquisa: { nome: string; data: string; origemId: string | null; amostras: Amostra[] };
  aderencia: Aderencia;
  regularizacoes: Regularizacao[];

  /* Custo base de implantação: dado interno. Só chega ao proprietário se o bloco de custos de obra estiver visível. */
  custoBase: { loteamentoPorM2: number; condominioPorLote: number };
  custos: { cidadeReferencia: string; obrasEspeciais: number; notaObrasEspeciais: string };
  ipcaAno: number;            // estimativa usada na opção "corrigir pelo IPCA"

  ocultas: string[];          // blocos da página ocultos nesta proposta (ver blocos.ts)
  textos: Record<string, string>; // textos alterados só nesta proposta (ver textos.ts)

  responsavel: Responsavel;
  notasInternas: string;      // nunca vai para a página do proprietário
}

/* O que a página do proprietário recebe. */
export interface PacoteCliente {
  versao: 2;
  slug: string;
  nome: string;
  ficticia: boolean;
  proprietario: string;
  cidade: string;
  gleba: string;
  lat: number | null;
  lng: number | null;
  tipo: TipoEmpreendimento;
  permutaPct: number;
  areaGlebaM2: number;
  aproveitamento: Faixa;
  tamanhoLote: Faixa;
  valorM2: Faixa;
  fases: Fase[];
  cenarios: Record<Cenario, CenarioVenda>;
  distratos?: Distratos | null; // nulo ou ausente = sem distratos
  deducoes: Deducoes;
  /* Ressalva da comissão de intermediação do negócio (bloco condicoes.intermediacao). Ausente = página publicada antes
     de o bloco existir (15/12/2026): o que já estava com o proprietário não ganha a ressalva sem publicar de novo. */
  intermediacao?: boolean;
  cronograma: Etapa[];
  dataProposta: string;
  validade: string;
  mercado:{ nome: string; data: string; amostras: Amostra[] } | null;
  aderencia: Aderencia;
  regularizacoes: Regularizacao[];
  custos: { porM2: number | null; porLote: number | null; cidadeReferencia: string; obrasEspeciais: number; notaObrasEspeciais: string } | null;
  ipcaAno: number | null;
  responsavel: Responsavel;
  institucional: Omit<Institucional, "textos" | "ocultas">;
  ocultas: string[];                 // blocos ocultos
  textos: Record<string, string>;    // textos alterados (padrão da Young + desta proposta)
}

/* Valores escolhidos nas réguas. */
export interface Ajustes { aproveitamento: number; tamanhoLote: number; valorM2: number }
