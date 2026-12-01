/* Textos da página do proprietário que podem ser alterados: no padrão da Young (tela "Padrão do painel", só
   administradores) e em cada proposta (clicando no texto, na prévia). O que está aqui é o padrão do sistema.

   Um texto pode usar variáveis entre chaves, trocadas pelos valores da proposta ao exibir:
   {proprietario} {cidade} {gleba} {tipo} {permuta} {licenciamento} {inicioVendas} {mesObras} {validade} {responsavel}
   e, em alguns textos, as indicadas em `variaveis`. Variável desconhecida fica como está. */
export interface DefTexto { chave: string; secao: string; rotulo: string; padrao: string; longo?: boolean; variaveis?: string[] }

export const TEXTOS: DefTexto[] = [
  { chave: "capa.sobre", secao: "Capa", rotulo: "Linha acima do nome", padrao: "Proposta de parceria" },

  { chave: "quem-somos.titulo", secao: "Quem somos", rotulo: "Título", padrao: "Quem somos" },
  { chave: "quem-somos.resumo", secao: "Quem somos", rotulo: "Resumo", padrao: "Urbanizadora gaúcha, com loteamentos, bairros planejados e condomínios fechados em todo o Rio Grande do Sul." },
  { chave: "quem-somos.cidades", secao: "Quem somos", rotulo: "Frase das cidades", padrao: "Projetos em desenvolvimento em {cidades}.", variaveis: ["cidades"] },
  { chave: "quem-somos.selo.titulo", secao: "Quem somos", rotulo: "Selo: título", padrao: "Great Place To Work" },
  { chave: "quem-somos.selo.texto", secao: "Quem somos", rotulo: "Selo: texto", padrao: "Empresa certificada" },
  { chave: "quem-somos.lancamentos.titulo", secao: "Quem somos", rotulo: "Vendas no lançamento: título", padrao: "Vendas no lançamento" },
  { chave: "quem-somos.lancamentos.texto", secao: "Quem somos", rotulo: "Vendas no lançamento: texto", padrao: "Lotes vendidos em até 30 dias depois do evento de lançamento de cada empreendimento." },
  { chave: "quem-somos.portfolio.titulo", secao: "Quem somos", rotulo: "Empreendimentos: título", padrao: "Empreendimentos" },

  { chave: "proposta.titulo", secao: "A proposta", rotulo: "Título", padrao: "A proposta" },
  { chave: "proposta.resumo", secao: "A proposta", rotulo: "Resumo", padrao: "Desenvolver um {tipo} na sua área, com pagamento por permuta: {permuta} do empreendimento para o proprietário." },
  { chave: "proposta.simulador.titulo", secao: "A proposta", rotulo: "Réguas: título", padrao: "Simule o projeto" },
  { chave: "proposta.simulador.texto", secao: "A proposta", rotulo: "Réguas: texto", padrao: "As réguas começam nos valores estudados pela Young e vão até os limites que consideramos viáveis para a área." },
  { chave: "proposta.simulador.aproveitamento", secao: "A proposta", rotulo: "Réguas: explicação do aproveitamento", padrao: "Parte da gleba que vira lote. O restante são ruas, áreas verdes e áreas institucionais." },
  { chave: "proposta.simulador.valor", secao: "A proposta", rotulo: "Réguas: explicação do valor por m²", padrao: "O valor do lote acompanha o tamanho: lote maior, lote mais caro." },
  { chave: "proposta.aviso", secao: "A proposta", rotulo: "Aviso dos valores", longo: true, padrao: "Valores em reais de hoje, com os lotes a preço à vista. São estimativas: o número de lotes e os preços dependem do projeto urbanístico e do mercado no lançamento." },
  { chave: "proposta.aviso.simulacao", secao: "A proposta", rotulo: "Aviso quando o proprietário está simulando", longo: true, padrao: "Você está vendo uma simulação. A proposta da Young é a dos valores de referência; use \"Redefinir para o padrão\" para voltar a eles." },
  { chave: "proposta.regularizacoes.titulo", secao: "A proposta", rotulo: "Regularizações: título", padrao: "Regularizações da área" },
  { chave: "proposta.regularizacoes.texto", secao: "A proposta", rotulo: "Regularizações: texto", padrao: "O que precisa estar em ordem na matrícula para o empreendimento avançar. A Young acompanha cada item com a família e seus assessores." },
  { chave: "proposta.custos.titulo", secao: "A proposta", rotulo: "Custos de obra: título", padrao: "Custos estimados de obra" },
  { chave: "proposta.custos.texto", secao: "A proposta", rotulo: "Custos de obra: texto", padrao: "Estimativa do investimento em infraestrutura, por conta da Young." },

  { chave: "mercado.titulo", secao: "Visão de mercado", rotulo: "Título", padrao: "Visão de mercado" },
  { chave: "mercado.resumo", secao: "Visão de mercado", rotulo: "Resumo", padrao: "Quanto os lotes da região custam hoje, onde o projeto se encaixa e que famílias conseguem comprar." },
  { chave: "mercado.mapa.titulo", secao: "Visão de mercado", rotulo: "Mapa: título", padrao: "Referências na região" },
  { chave: "mercado.termometro.titulo", secao: "Visão de mercado", rotulo: "Termômetro: título", padrao: "Termômetro de preço" },
  { chave: "mercado.termometro.texto", secao: "Visão de mercado", rotulo: "Termômetro: texto", padrao: "Valor por m² de lote: do menor ao maior encontrado na pesquisa, e onde fica o valor desta proposta." },
  { chave: "mercado.aderencia.titulo", secao: "Visão de mercado", rotulo: "Aderência: título", padrao: "Quem consegue comprar" },
  { chave: "mercado.aderencia.texto", secao: "Visão de mercado", rotulo: "Aderência: texto", longo: true, padrao: "Financiamento direto com a Young, com entrada de {entrada}, saldo em {prazo}, juros de {juros} ao ano mais correção monetária, e parcela de até {comprometimento} da renda da família.", variaveis: ["entrada", "prazo", "juros", "comprometimento"] },
  { chave: "mercado.aderencia.aviso", secao: "Visão de mercado", rotulo: "Aderência: aviso", longo: true, padrao: "Classes de renda: {fonte}. É um estudo prévio de mercado; a precificação final é definida perto do lançamento.", variaveis: ["fonte"] },

  { chave: "fluxo.titulo", secao: "Liquidez e fluxo", rotulo: "Título", padrao: "Liquidez e fluxo" },
  { chave: "fluxo.resumo", secao: "Liquidez e fluxo", rotulo: "Resumo", padrao: "Quando o empreendimento começa a vender e como a sua parte chega até você, em lotes ou em dinheiro." },
  { chave: "fluxo.licenciamento.titulo", secao: "Liquidez e fluxo", rotulo: "Licenciamento: título", padrao: "Antes das vendas: licenciamento" },
  { chave: "fluxo.licenciamento.texto", secao: "Liquidez e fluxo", rotulo: "Licenciamento: texto", longo: true, padrao: "Do aceite da proposta ao registro do loteamento estimamos {licenciamento}. As vendas só começam depois do registro, como manda a Lei 6.766/79; as obras podem começar no {mesObras}º mês, com o alvará." },
  { chave: "fluxo.licenciamento.aviso", secao: "Liquidez e fluxo", rotulo: "Licenciamento: aviso", longo: true, padrao: "Prazos estimados com base em outros licenciamentos da Young. Dependem de prefeitura, órgãos ambientais, concessionárias e cartório." },
  { chave: "fluxo.recebe.titulo", secao: "Liquidez e fluxo", rotulo: "Como você recebe: título", padrao: "Como você recebe" },
  { chave: "fluxo.fisica.texto", secao: "Liquidez e fluxo", rotulo: "Permuta física: texto", longo: true, padrao: "Você recebe {lotesProprietario} com matrícula em seu nome, com valor estimado de {valorProprietario} a preço à vista de lançamento. Pode vendê-los no lançamento, aos poucos ou guardá-los como patrimônio.", variaveis: ["lotesProprietario", "valorProprietario"] },
  { chave: "fluxo.fisica.passo1.titulo", secao: "Liquidez e fluxo", rotulo: "Permuta física, passo 1: título", padrao: "Escritura de promessa de permuta" },
  { chave: "fluxo.fisica.passo1.texto", secao: "Liquidez e fluxo", rotulo: "Permuta física, passo 1: texto", padrao: "Formaliza o negócio. A área continua sendo sua." },
  { chave: "fluxo.fisica.passo2.titulo", secao: "Liquidez e fluxo", rotulo: "Permuta física, passo 2: título", padrao: "Licenciamento" },
  { chave: "fluxo.fisica.passo2.texto", secao: "Liquidez e fluxo", rotulo: "Permuta física, passo 2: texto", padrao: "A promessa é averbada na matrícula no início do licenciamento, que leva cerca de {licenciamento}." },
  { chave: "fluxo.fisica.passo3.titulo", secao: "Liquidez e fluxo", rotulo: "Permuta física, passo 3: título", padrao: "Parcelamento do solo" },
  { chave: "fluxo.fisica.passo3.texto", secao: "Liquidez e fluxo", rotulo: "Permuta física, passo 3: texto", padrao: "Registro no Cartório de Registro de Imóveis; a permuta definitiva acontece junto." },
  { chave: "fluxo.fisica.passo4.titulo", secao: "Liquidez e fluxo", rotulo: "Permuta física, passo 4: título", padrao: "Matrículas individuais" },
  { chave: "fluxo.fisica.passo4.texto", secao: "Liquidez e fluxo", rotulo: "Permuta física, passo 4: texto", padrao: "Cada lote sai com matrícula própria, em seu nome ou em nome da Young, previsto para {inicioVendas}." },
  { chave: "fluxo.velocidade.titulo", secao: "Liquidez e fluxo", rotulo: "Velocidade de venda: título", padrao: "Velocidade de venda" },
  { chave: "fluxo.velocidade.texto", secao: "Liquidez e fluxo", rotulo: "Velocidade de venda: texto", padrao: "Ao mudar um, o outro se ajusta. Os limites vão do cenário pessimista ao otimista." },
  { chave: "fluxo.premissas.titulo", secao: "Liquidez e fluxo", rotulo: "Premissas: chamada para abrir", padrao: "Ver as premissas dos três cenários" },
  { chave: "fluxo.premissas.nota", secao: "Liquidez e fluxo", rotulo: "Premissas: nota", longo: true, padrao: "São estimativas da Young para o mercado local. De um cenário para outro mudam a velocidade de venda e a forma de pagamento dos compradores; preço, deduções e participação são os mesmos." },
  { chave: "fluxo.distratos.nota", secao: "Liquidez e fluxo", rotulo: "Distratos: nota (só aparece com os distratos ligados)", longo: true, padrao: "Esta projeção considera distratos: uma parte das vendas é desfeita, o lote volta ao estoque e é vendido de novo. Do que o comprador pagou, uma parte fica retida e a outra é devolvida. Com isso, a venda de todos os lotes leva mais tempo." },
  { chave: "fluxo.deducoes.titulo", secao: "Liquidez e fluxo", rotulo: "Planilha do fluxo: título", padrao: "Planilha do fluxo: da receita total à sua parte" },
  { chave: "fluxo.deducoes.texto", secao: "Liquidez e fluxo", rotulo: "Planilha do fluxo: texto", longo: true, padrao: "A Young recebe as vendas de todos os lotes, paga impostos, comissão e taxa de administração, e distribui a você a sua participação sobre a receita líquida. Veja por ano ou mês a mês." },
  { chave: "fluxo.financeira.aviso", secao: "Liquidez e fluxo", rotulo: "Permuta financeira: aviso", longo: true, padrao: "Projeção, não promessa de resultado. Os repasses incluem os juros do financiamento aos compradores e dependem do ritmo de vendas e da adimplência." },
  { chave: "fluxo.comparacao.titulo", secao: "Liquidez e fluxo", rotulo: "Comparação: título", padrao: "As duas permutas, lado a lado" },
  { chave: "fluxo.comparacao.fisica.quem", secao: "Liquidez e fluxo", rotulo: "Comparação, física: quem vende", padrao: "Você, quando e como quiser. Também pode guardar os lotes." },
  { chave: "fluxo.comparacao.fisica.custos", secao: "Liquidez e fluxo", rotulo: "Comparação, física: custos de venda", padrao: "Por sua conta: corretagem, cobrança e impostos sobre as suas vendas." },
  { chave: "fluxo.comparacao.fisica.perfil", secao: "Liquidez e fluxo", rotulo: "Comparação, física: para quem é", padrao: "Quem quer patrimônio em imóveis e liberdade para decidir o momento de vender." },
  { chave: "fluxo.comparacao.financeira.quem", secao: "Liquidez e fluxo", rotulo: "Comparação, financeira: quem vende", padrao: "A Young cuida de vendas, contratos, cobrança e carteira." },
  { chave: "fluxo.comparacao.financeira.custos", secao: "Liquidez e fluxo", rotulo: "Comparação, financeira: custos de venda", padrao: "Já descontados do repasse: impostos, comissão e taxa de administração." },
  { chave: "fluxo.comparacao.financeira.perfil", secao: "Liquidez e fluxo", rotulo: "Comparação, financeira: para quem é", padrao: "Quem prefere renda ao longo do tempo, com os juros do financiamento, sem cuidar da gestão." },
  { chave: "fluxo.comparacao.aviso", secao: "Liquidez e fluxo", rotulo: "Comparação: aviso", longo: true, padrao: "Os dois valores partem das mesmas premissas e não são diretamente comparáveis: o da permuta física é o valor dos lotes à vista, antes dos custos de venda, que ficam com você; o da permuta financeira já vem líquido de impostos, comissão e administração, inclui os juros pagos pelos compradores e chega ao longo de anos." },

  { chave: "condicoes.titulo", secao: "Condições", rotulo: "Título", padrao: "Condições" },
  { chave: "condicoes.resumo", secao: "Condições", rotulo: "Resumo", padrao: "Como o negócio é formalizado, o que é descontado na permuta financeira e até quando esta proposta vale." },
  { chave: "condicoes.estrutura.titulo", secao: "Condições", rotulo: "Estrutura jurídica: título", padrao: "Estrutura jurídica" },
  { chave: "condicoes.estrutura.texto", secao: "Condições", rotulo: "Estrutura jurídica: texto", padrao: "A Young trabalha nos dois formatos. A escolha é sua, com a orientação dos seus assessores." },
  { chave: "condicoes.estrutura.opcao1.titulo", secao: "Condições", rotulo: "Opção 1: título", padrao: "Permuta física: escritura de permuta" },
  { chave: "condicoes.estrutura.opcao1.p1", secao: "Condições", rotulo: "Opção 1: primeiro parágrafo", longo: true, padrao: "Lavra-se a escritura de promessa de permuta. Você continua proprietário do imóvel até o fim do licenciamento, e a promessa é averbada na matrícula quando o licenciamento começa. A permuta definitiva acontece junto com o registro do parcelamento do solo no Cartório de Registro de Imóveis." },
  { chave: "condicoes.estrutura.opcao1.p2", secao: "Condições", rotulo: "Opção 1: segundo parágrafo", longo: true, padrao: "Concluído o licenciamento, os lotes de cada parte têm matrículas emitidas em nome de cada proprietário. Os seus ficam sob sua propriedade e posse: você decide se os coloca à venda no lançamento ou não, conforme a sua estratégia patrimonial." },
  { chave: "condicoes.estrutura.opcao2.titulo", secao: "Condições", rotulo: "Opção 2: título", padrao: "Permuta financeira: sociedade em conta de participação (SCP)" },
  { chave: "condicoes.estrutura.opcao2.p1", secao: "Condições", rotulo: "Opção 2: primeiro parágrafo", longo: true, padrao: "Em vez de receber lotes, você recebe o seu percentual por repasses, à medida que os lotes são vendidos e as parcelas, pagas. Constitui-se uma SCP com acordo de sócios: você como sócio participante e a SPE controlada pela Young como sócia ostensiva." },
  { chave: "condicoes.estrutura.opcao2.p2", secao: "Condições", rotulo: "Opção 2: segundo parágrafo", longo: true, padrao: "Você participa dos resultados do empreendimento sem cuidar de vendas e recebíveis. A sua parte é um percentual dos recebimentos líquidos, depois dos custos de administração, dos impostos e das comissões." },
  { chave: "condicoes.deducoes.titulo", secao: "Condições", rotulo: "Deduções: título", padrao: "Deduções na permuta financeira" },
  { chave: "condicoes.deducoes.texto", secao: "Condições", rotulo: "Deduções: texto", longo: true, padrao: "Na permuta financeira a Young recebe as vendas de todos os lotes e assume a gestão: atendimento, cobrança, honorários advocatícios, emolumentos, cartórios e registros, impostos, taxas, roçadas e assessoria contábil. O repasse é a receita recebida no período menos as deduções abaixo." },
  { chave: "condicoes.deducoes.nota-adicional", secao: "Condições", rotulo: "Deduções: nota do adicional de IRPJ (lucro presumido)", padrao: "O adicional incide sobre o lucro presumido que passa de R$ 60 mil no trimestre, por isso varia. Usamos a alíquota superior no cálculo." },
  { chave: "condicoes.deducoes.nota-ret", secao: "Condições", rotulo: "Deduções: nota do RET", padrao: "No RET (Regime Especial de Tributação), os tributos federais são pagos numa alíquota única sobre o recebido." },
  { chave: "condicoes.comercializacao.titulo", secao: "Condições", rotulo: "Comercialização: título", padrao: "Comercialização" },
  { chave: "condicoes.comercializacao.p1", secao: "Condições", rotulo: "Comercialização: primeiro parágrafo", longo: true, padrao: "Propomos um pré-lançamento de cerca de 45 dias antes do lançamento de cada fase, com equipe de vendas própria da Young e parceria com as principais imobiliárias da região. A equipe própria tem dado velocidade às vendas nos nossos lançamentos no interior do Rio Grande do Sul." },
  { chave: "condicoes.comercializacao.p2", secao: "Condições", rotulo: "Comercialização: segundo parágrafo", longo: true, padrao: "Nas condições de pagamento, trabalhamos no mínimo com o que o mercado oferece hoje: financiamento direto em até {parcelas} parcelas, com juros de {juros} ao ano mais correção monetária. As condições são ajustadas na estratégia de lançamento.", variaveis: ["parcelas", "juros"] },
  { chave: "condicoes.tributaria.titulo", secao: "Condições", rotulo: "Assessoria tributária: título", padrao: "Assessoria tributária" },
  { chave: "condicoes.tributaria.texto", secao: "Condições", rotulo: "Assessoria tributária: texto", longo: true, padrao: "Nossos profissionais e parceiros acompanham a família e seus assessores em cada etapa, para construir em conjunto o melhor planejamento tributário, sempre dentro do que a lei permite." },
  { chave: "condicoes.avisos.titulo", secao: "Condições", rotulo: "Avisos: título", padrao: "Sobre os números desta página" },
  { chave: "condicoes.avisos.1", secao: "Condições", rotulo: "Avisos: primeiro", longo: true, padrao: "São estimativas e projeções feitas na data da proposta. Dependem do cenário econômico, do mercado local, do projeto urbanístico e das particularidades do terreno, e podem variar para cima ou para baixo." },
  { chave: "condicoes.avisos.2", secao: "Condições", rotulo: "Avisos: segundo", longo: true, padrao: "Os valores estão em reais de hoje, salvo quando a correção pelo IPCA está ligada. A correção é uma estimativa." },
  { chave: "condicoes.avisos.3", secao: "Condições", rotulo: "Avisos: terceiro", longo: true, padrao: "As simulações feitas nas réguas servem para você explorar possibilidades. A proposta da Young é a dos valores de referência." },
  { chave: "condicoes.avisos.4", secao: "Condições", rotulo: "Avisos: quarto", longo: true, padrao: "Esta página não é contrato. As condições definitivas são as do instrumento que as partes assinarem." },

  { chave: "fecho.titulo", secao: "Próximo passo", rotulo: "Título", padrao: "Próximo passo" },
  { chave: "fecho.texto", secao: "Próximo passo", rotulo: "Texto", longo: true, padrao: "Havendo interesse, seguimos para a estruturação do negócio e o início do licenciamento. Convidamos a família a visitar a nossa sede, em Santo Antônio da Patrulha, e conhecer os empreendimentos e a equipe." },
  { chave: "fecho.pdf", secao: "Próximo passo", rotulo: "Nota do PDF", padrao: "O resumo traz os valores de referência da Young e não tem valor de compromisso." },
  { chave: "rodape.frase", secao: "Rodapé", rotulo: "Frase", padrao: "Valorizando sonhos, construindo o futuro." },
  { chave: "rodape.reservado", secao: "Rodapé", rotulo: "Aviso de reserva", padrao: "Conteúdo reservado ao destinatário desta proposta." },
];

const PADRAO = new Map(TEXTOS.map((t) => [t.chave, t.padrao]));
export const textoPadrao = (chave: string) => PADRAO.get(chave) ?? "";

/* Limite de tamanho de um texto alterado: evita página quebrada por colagem acidental. */
export const TAMANHO_MAXIMO = 1500;

/* O molde do texto: o alterado, se houver e não estiver vazio; senão o padrão do sistema. */
export const molde = (alterados: Record<string, string>, chave: string) => {
  const v = alterados[chave];
  return typeof v === "string" && v.trim() ? v : textoPadrao(chave);
};

/* Troca {variavel} pelo valor. Variável sem valor fica como está, para o erro de digitação aparecer na prévia. */
export const preencher = (texto: string, vars: Record<string, string | number>) =>
  texto.replace(/\{([a-zA-Z0-9]+)\}/g, (tudo, nome: string) => (nome in vars ? String(vars[nome]) : tudo));

/* Junta os textos alterados no padrão da Young com os alterados na proposta (a proposta vence).
   Só passam chaves conhecidas, textos não vazios e diferentes do padrão do sistema. */
export function juntarTextos(...camadas: (Record<string, string> | undefined)[]): Record<string, string> {
  const r: Record<string, string> = {};
  for (const camada of camadas) {
    if (!camada || typeof camada !== "object") continue;
    for (const [chave, valor] of Object.entries(camada)) {
      if (!PADRAO.has(chave) || typeof valor !== "string") continue;
      const v = valor.trim().slice(0, TAMANHO_MAXIMO);
      if (v) r[chave] = v; // vazio = não alterado nesta camada: vale o que veio antes
    }
  }
  for (const chave of Object.keys(r)) if (r[chave] === PADRAO.get(chave)) delete r[chave];
  return r;
}
