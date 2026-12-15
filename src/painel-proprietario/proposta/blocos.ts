/* Blocos da página do proprietário que podem ser exibidos ou ocultados, por proposta (na prévia ou na aba "Seções")
   e por padrão (tela "Padrão do painel"). Ocultar uma seção oculta tudo o que está dentro dela. */
export interface DefBloco { id: string; rotulo: string; secao: string; nota?: string }

export const SECOES = [
  { id: "quem-somos", rotulo: "Quem somos" },
  { id: "proposta", rotulo: "A proposta" },
  { id: "mercado", rotulo: "Visão de mercado" },
  { id: "fluxo", rotulo: "Liquidez e fluxo" },
  { id: "condicoes", rotulo: "Condições" },
  { id: "fecho", rotulo: "Próximo passo" },
] as const;

export const BLOCOS: DefBloco[] = [
  { id: "quem-somos.apresentacao", secao: "quem-somos", rotulo: "Texto de apresentação" },
  { id: "quem-somos.indicadores", secao: "quem-somos", rotulo: "Indicadores" },
  { id: "quem-somos.selo", secao: "quem-somos", rotulo: "Selo Great Place To Work" },
  { id: "quem-somos.lancamentos", secao: "quem-somos", rotulo: "Vendas no lançamento" },
  { id: "quem-somos.portfolio", secao: "quem-somos", rotulo: "Empreendimentos (fotos)" },
  { id: "quem-somos.mapa", secao: "quem-somos", rotulo: "Mapa dos empreendimentos no estado", nota: "Mostra os empreendimentos que têm localização. Depende do bloco de empreendimentos." },

  { id: "proposta.fatos", secao: "proposta", rotulo: "Área, permuta e tipo de empreendimento" },
  { id: "proposta.simulador", secao: "proposta", rotulo: "Réguas de simulação do projeto", nota: "Oculto, o proprietário vê só os valores de referência." },
  { id: "proposta.fases", secao: "proposta", rotulo: "Fases" },
  { id: "proposta.regularizacoes", secao: "proposta", rotulo: "Regularizações da área" },
  { id: "proposta.custos", secao: "proposta", rotulo: "Custos estimados de obra", nota: "Usa o custo base de implantação. Oculto por padrão." },

  { id: "mercado.mapa", secao: "mercado", rotulo: "Mapa das referências" },
  { id: "mercado.termometro", secao: "mercado", rotulo: "Termômetro de preço" },
  { id: "mercado.aderencia", secao: "mercado", rotulo: "Quem consegue comprar" },

  { id: "fluxo.licenciamento", secao: "fluxo", rotulo: "Cronograma de licenciamento" },
  { id: "fluxo.financeira", secao: "fluxo", rotulo: "Permuta financeira" },
  { id: "fluxo.premissas", secao: "fluxo", rotulo: "Permuta financeira: premissas dos cenários" },
  { id: "fluxo.deducoes", secao: "fluxo", rotulo: "Permuta financeira: planilha do fluxo (receita, deduções e distribuição)", nota: "Por ano ou mês a mês." },
  { id: "fluxo.velocidade", secao: "fluxo", rotulo: "Permuta financeira: réguas de velocidade de venda", nota: "Oculto, o proprietário alterna os cenários mas não altera a velocidade." },
  { id: "fluxo.ipca", secao: "fluxo", rotulo: "Permuta financeira: opção de corrigir pelo IPCA" },
  { id: "fluxo.fisica", secao: "fluxo", rotulo: "Permuta física" },
  { id: "fluxo.comparacao", secao: "fluxo", rotulo: "As duas permutas, lado a lado" },

  { id: "condicoes.validade", secao: "condicoes", rotulo: "Validade da proposta" },
  { id: "condicoes.estrutura", secao: "condicoes", rotulo: "Estrutura jurídica" },
  { id: "condicoes.deducoes", secao: "condicoes", rotulo: "Deduções na permuta financeira" },
  { id: "condicoes.intermediacao", secao: "condicoes", rotulo: "Intermediação do negócio", nota: "Ressalva: a comissão de quem intermediou o negócio da área é por conta do proprietário. Não é a comissão de venda dos lotes." },
  { id: "condicoes.comercializacao", secao: "condicoes", rotulo: "Comercialização" },
  { id: "condicoes.tributaria", secao: "condicoes", rotulo: "Assessoria tributária" },
  { id: "condicoes.avisos", secao: "condicoes", rotulo: "Avisos sobre os números" },

  { id: "fecho.pdf", secao: "fecho", rotulo: "Botão de salvar o resumo em PDF" },
];

/* Blocos ocultos numa proposta nova, se o padrão da Young não disser outra coisa. */
export const OCULTAS_PADRAO = ["proposta.custos"];

export const rotuloDoBloco = (id: string) => SECOES.find((s) => s.id === id)?.rotulo ?? BLOCOS.find((b) => b.id === id)?.rotulo ?? id;

/* Um bloco está visível se nem ele nem a seção dele estão na lista de ocultos. */
export function visivel(ocultas: readonly string[], id: string): boolean {
  if (ocultas.includes(id)) return false;
  const secao = id.includes(".") ? id.slice(0, id.indexOf(".")) : null;
  return !secao || !ocultas.includes(secao);
}

/* Só os identificadores que existem: protege contra lixo vindo de dados antigos ou de mensagens da prévia. */
export function limparOcultas(lista: unknown): string[] {
  const validos = new Set<string>([...SECOES.map((s) => s.id), ...BLOCOS.map((b) => b.id)]);
  return Array.isArray(lista) ? [...new Set(lista.filter((x): x is string => typeof x === "string" && validos.has(x)))] : [];
}
