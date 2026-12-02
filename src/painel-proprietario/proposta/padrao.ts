/* Valores padrão de um painel novo e o conteúdo de "Quem somos".
   Texto, cronograma, deduções e tabela de lançamentos vêm da carta-proposta modelo de novos negócios.
   O que está marcado "A CONFIRMAR" depende de resposta de Eduardo (ver LEIA-ME.md, pontos em aberto).
   Só o app interno importa este arquivo: nada daqui entra na página do proprietário. */
import { OCULTAS_PADRAO } from "./blocos";
import { ESQUEMA_ATUAL } from "./tipos";
import type { Aderencia, Cenario, CenarioVenda, Deducoes, Distratos, Etapa, Institucional, Proposta, Regularizacao } from "./tipos";

/* Cronograma de licenciamento da carta (tabela 6): 18 meses até o registro do parcelamento do solo. */
export const CRONOGRAMA_PADRAO: Etapa[] = [
  { nome: "Elaboração de contrato e estruturação jurídica", meses: 2 },
  { nome: "Retificação de matrícula (caso necessário)", meses: 2 },
  { nome: "Elaboração de laudos iniciais e anteprojeto urbanístico", meses: 2 },
  { nome: "Obtenção da Licença Prévia", meses: 1 },
  { nome: "Aprovação do anteprojeto urbanístico", meses: 1 },
  { nome: "Aprovação dos projetos nas concessionárias", meses: 4 },
  { nome: "Obtenção da Licença de Instalação", meses: 2 },
  { nome: "Obtenção do Alvará de Construção", meses: 1 },
  { nome: "Registro do Parcelamento de Solo", meses: 3 },
];

/* Deduções da carta (tabela 4). Lucro presumido: a carta usa a alíquota superior, com o adicional de IR (6,73%).
   RET: alíquota única de 4% (pedido de Eduardo em 01/12/2026). O padrão continua sendo o lucro presumido.
   Outras deduções (pedido de Eduardo em 01/12/2026): lista livre; o padrão traz marketing, 3% sobre o VGV. */
export const DEDUCOES_PADRAO: Deducoes = {
  taxaAdm: 0.0755,
  comissao: 0.06,
  regime: "presumido",
  retPct: 0.04,
  impostos: { pis: 0.0065, cofins: 0.03, csll: 0.0108, irpj: 0.012, irpjAdicional: 0.008 },
  outras: [{ nome: "Marketing", pct: 0.03, base: "venda" }],
};

/* Distratos: desligados por padrão (decisão de Eduardo em 01/12/2026). Os números sugeridos vêm do histórico da
   Young no espelho do Sienge, medido em 01/12/2026 (contratos, parcelas, contas pagas de 2020 a 11/2026 e
   comissões), e são ponto de partida, não regra. Trocas de titular ou de lote e o cancelamento do Itaqui ficam fora.
   - razão de venda (contratos ÷ lotes vendidos): Ilha dos Açores 1,54 em 6 anos; Montecarlo 1,30; Aurora 1,27 em
     2,6 anos e subindo (15, 16 e 43 cancelamentos por ano); Algarve 1,22; Parque Lorena I e II, 1,09 e 1,11.
   - da venda ao distrato: desistência, mediana de 8 meses; inadimplência e consolidação, 25 meses.
   - recebido até o distrato: 10% do valor do contrato (6,7% na desistência, 18,5% na consolidação ou leilão, 5,1%
     na inadimplência sem consolidação); 139 de 461 cancelados não tinham pago nada.
   - devolução: exceção e pequena. Combinada em 25 de 461 cancelados; perto de 7% do pago na desistência e zero na
     consolidação. A conta de devoluções soma R$ 422 mil em sete anos (R$ 138 mil são do Itaqui). Daí a retenção
     sugerida de 90%, um pouco abaixo do histórico porque há devoluções fora dessa conta e outras a caminho.
   - custos: não ficam separados nos dados. Eduardo (01/12/2026): 3,5% do valor do imóvel na média, porque a
     consolidação paga ITBI, normalmente de 2%, mais emolumentos e leilão.
   - comissão: a já paga não é estornada e a ainda não paga é cancelada. Nos contratos cancelados, R$ 60 mil pagos
     contra R$ 150 mil cancelados: perto de 30% da comissão chega a ser paga.
   - lote distratado é revendido em cerca de 4 meses (mediana), por preço parecido.
   Regras confirmadas por Eduardo em 01/12/2026: a comissão não é estornada no distrato; o proprietário recebe sobre
   a receita líquida das devoluções (a devolução é uma dedução da receita, dividida no percentual dele); e a comissão
   da revenda é paga normalmente. */
export const RAZAO_DE_VENDA_PADRAO: Record<Cenario, number> = { pessimista: 1.5, realista: 1.3, otimista: 1.15 };
export const DISTRATOS_PADRAO: Distratos = {
  ativo: false, mesesAteDistrato: 18, recebidoPct: 0.1, retencaoPct: 0.9, custoPct: 0.035, comissaoPagaPct: 0.3, mesesAteRevenda: 4,
};

/* Calculadora de aderência. Prazo, entrada, juros e comprometimento: os da seção 5 da carta.
   A CONFIRMAR: tabela de classes. A carta cita o Critério Brasil (ABEP) de 2022; as rendas abaixo são a
   renda média domiciliar por classe daquela edição, lançadas de memória e ainda não conferidas na fonte. */
export const ADERENCIA_PADRAO: Aderencia = {
  entradaPct: 0.1,
  prazoMeses: 120,
  jurosAno: 0.085,
  comprometimento: 0.15,
  classes: [
    { nome: "A", rendaRef: 21826.74 },
    { nome: "B1", rendaRef: 10361.48 },
    { nome: "B2", rendaRef: 5755.23 },
    { nome: "C1", rendaRef: 3276.76 },
    { nome: "C2", rendaRef: 1965.87 },
    { nome: "D/E", rendaRef: 900.6 },
  ],
  fonteClasses: "Critério Brasil (ABEP) 2022, renda média domiciliar por classe",
};

export const REGULARIZACOES_PADRAO: Regularizacao[] = [
  { item: "Inventário", situacao: "a_verificar", nota: "" },
  { item: "Retificação de matrícula", situacao: "a_verificar", nota: "" },
  { item: "Fracionamento ou desmembramento da área", situacao: "a_verificar", nota: "" },
];

const financiamentosPadrao = () => [
  { pct: 0.6, entrada: 0.1, parcelas: 60, jurosAno: 0.12 },
  { pct: 0.4, entrada: 0.1, parcelas: 120, jurosAno: 0.12 },
];
/* Cenários em branco quanto ao ritmo: quem monta o painel preenche. Os financiamentos repetem a condição
   citada na carta (financiamento direto em até 120 vezes, juros de 12% ao ano). */
export const cenarioVazio = (): CenarioVenda => ({
  lancPct: 0, modoRitmo: "prazo", prazoMeses: 24, vendasMes: 0, vistaPct: 0, financiamentos: financiamentosPadrao(),
});

/* Conteúdo de "Quem somos". Texto e tabela de lançamentos: carta-proposta modelo.
   A CONFIRMAR: os dois indicadores (fonte ainda não definida) e as cidades dos empreendimentos sem cidade. */
export const INSTITUCIONAL_PADRAO: Institucional = {
  apresentacao: [
    "A Young Empreendimentos é uma empresa tradicional, atuante no mercado há 20 anos, com expertise no desenvolvimento de empreendimentos urbanísticos em diversos segmentos, incluindo loteamentos, bairros planejados e condomínios fechados.",
    "A partir de 2015, o foco da Young passou a ser a expansão regional dentro do Rio Grande do Sul, movimento que começou com lançamentos na Fronteira Oeste: o Condomínio Montecarlo, em Alegrete, e o Parque Lorena, em São Borja, que teve 100% das unidades vendidas no primeiro dia de vendas.",
  ],
  indicadores: [
    { valor: "+2.000", rotulo: "imóveis lançados" },
    { valor: "+6.500", rotulo: "imóveis em licenciamento" },
    { valor: "20 anos", rotulo: "de atuação no mercado" },
  ],
  seloGptw: true,
  seloGptwImagem: "",
  lancamentos: [
    { ano: 2021, nome: "Ilha dos Açores", cidade: "Santo Antônio da Patrulha", lotes: 356, vendasLancamento: 150, video: "https://www.youtube.com/watch?v=oToTQD2kty8" },
    { ano: 2022, nome: "Parque Lorena 1", cidade: "São Borja", lotes: 171, vendasLancamento: 171, video: "https://www.youtube.com/watch?v=y6kHnx2vnnE" },
    { ano: 2023, nome: "Parque Lorena 2", cidade: "São Borja", lotes: 128, vendasLancamento: 102, video: "https://www.youtube.com/watch?v=SPnchhnTXpc" },
    { ano: 2024, nome: "Aurora", cidade: "Sant'Ana do Livramento", lotes: 302, vendasLancamento: 161, video: "https://www.youtube.com/watch?v=rQ54J4Gmzwc&t=9s" },
    { ano: 2025, nome: "Erico Verissimo", cidade: "Cruz Alta", lotes: 213, vendasLancamento: 85, video: "" },
  ],
  portfolio: [
    { nome: "Condomínio Parque da Guarda Residence", cidade: "", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Jardim do Parque", cidade: "", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Condomínio Montecarlo", cidade: "Alegrete", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Ilha dos Açores", cidade: "Santo Antônio da Patrulha", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Parque Lorena I", cidade: "São Borja", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Parque Lorena II", cidade: "São Borja", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Condomínio Algarve", cidade: "Santo Antônio da Patrulha", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Aurora", cidade: "Sant'Ana do Livramento", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Morada da Coxilha", cidade: "", foto: "", mapa: "", lat: null, lng: null },
    { nome: "Erico Verissimo", cidade: "Cruz Alta", foto: "", mapa: "", lat: null, lng: null },
  ],
  cidades: [
    "Alegrete", "Arroio do Sal", "Bagé", "Butiá", "Cruz Alta", "Guaíba", "Itaqui", "São Borja",
    "Sant'Ana do Livramento", "Santo Antônio da Patrulha", "Santiago", "Uruguaiana",
  ],
  textos: {},
  ocultas: [...OCULTAS_PADRAO],
};

const hoje = () => new Date().toISOString().slice(0, 10);
const somarDias = (iso: string, dias: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
};
export const novoId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
/* Identificador do link e código da proposta: 10 caracteres sem ambiguidade de leitura. Não é a senha. */
export function novoSlug(): string {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const v = new Uint32Array(10);
  crypto.getRandomValues(v);
  return Array.from(v, (x) => abc[x % abc.length]).join("");
}
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/* Nome que identifica a proposta para o proprietário: "Proposta de dezembro de 2026". */
export const nomeDaProposta = (dataIso: string) => `Proposta de ${MESES[Number(dataIso.slice(5, 7)) - 1] ?? ""} de ${dataIso.slice(0, 4)}`;

/* Painel novo: estrutura pronta, números do negócio em branco (quem cadastra preenche). */
export function propostaNova(): Proposta {
  const agora = new Date().toISOString();
  const faixaVazia = () => ({ ref: 0, min: 0, max: 0 });
  return {
    esquema: ESQUEMA_ATUAL,
    id: novoId(), slug: novoSlug(), nome: nomeDaProposta(hoje()), ficticia: false, criadaEm: agora, atualizadaEm: agora,
    proprietario: "", cidade: "", gleba: "", lat: null, lng: null,
    tipo: "loteamento", permutaPct: 0, areaGlebaM2: 0,
    aproveitamento: faixaVazia(), tamanhoLote: faixaVazia(), valorM2: faixaVazia(),
    fases: [{ nome: "Fase única", parte: 1, mesesAposPrimeira: 0 }],
    cenarios: {
      pessimista: { ...cenarioVazio(), razaoVenda: RAZAO_DE_VENDA_PADRAO.pessimista },
      realista: { ...cenarioVazio(), razaoVenda: RAZAO_DE_VENDA_PADRAO.realista },
      otimista: { ...cenarioVazio(), razaoVenda: RAZAO_DE_VENDA_PADRAO.otimista },
    },
    distratos: { ...DISTRATOS_PADRAO },
    deducoes: structuredClone(DEDUCOES_PADRAO),
    cronograma: structuredClone(CRONOGRAMA_PADRAO),
    dataProposta: hoje(), validade: somarDias(hoje(), 30),
    pesquisa: { nome: "", data: "", origemId: null, amostras: [] },
    aderencia: structuredClone(ADERENCIA_PADRAO),
    regularizacoes: structuredClone(REGULARIZACOES_PADRAO),
    custoBase: { loteamentoPorM2: 130, condominioPorLote: 100000 },
    custos: { cidadeReferencia: "", obrasEspeciais: 0, notaObrasEspeciais: "Reservatórios com telemetria, estação de tratamento de efluentes e rede elétrica" },
    ipcaAno: 0.049,
    ocultas: [...OCULTAS_PADRAO],
    textos: {},
    responsavel: { nome: "", cargo: "Young Empreendimentos", contato: "" },
    notasInternas: "",
  };
}

/* Proposta de exemplo. TODOS os números e nomes são inventados, só para demonstrar a página:
   não são premissas de nenhum negócio da Young nem dados de mercado. */
export function propostaDeExemplo(): Proposta {
  const p = propostaNova();
  const fin = (e1: number) => [
    { pct: 0.6, entrada: e1, parcelas: 60, jurosAno: 0.12 },
    { pct: 0.4, entrada: 0.1, parcelas: 120, jurosAno: 0.12 },
  ];
  // Pontos em volta de um centro inventado (não é um endereço real de gleba).
  const centro = { lat: -29.7205, lng: -53.7148 };
  const am = (i: number, nome: string, tipo: string, preco: number, tam: number, cond: string, dLat: number, dLng: number) => ({
    id: "ex-" + i, nome, tipo, preco, tamanhoM2: tam, condicoes: cond, lat: centro.lat + dLat, lng: centro.lng + dLng,
  });
  return {
    ...p,
    slug: "exemplo-ficticio",
    nome: "Proposta de exemplo",
    ficticia: true,
    proprietario: "Família Exemplo (dados fictícios)",
    cidade: "Cidade Exemplo/RS",
    gleba: "Gleba de exemplo, 12 hectares",
    lat: centro.lat, lng: centro.lng,
    tipo: "loteamento",
    permutaPct: 0.2,
    areaGlebaM2: 120000,
    aproveitamento: { ref: 0.55, min: 0.48, max: 0.6 },
    tamanhoLote: { ref: 250, min: 200, max: 360 },
    valorM2: { ref: 480, min: 380, max: 600 },
    cenarios: {
      pessimista: { razaoVenda: 1.5, lancPct: 0.1, modoRitmo: "prazo", prazoMeses: 30, vendasMes: 0, vistaPct: 0.1, financiamentos: fin(0.1).map((f, i) => ({ ...f, pct: i ? 0.6 : 0.4 })) },
      realista: { razaoVenda: 1.3, lancPct: 0.25, modoRitmo: "prazo", prazoMeses: 20, vendasMes: 0, vistaPct: 0.15, financiamentos: fin(0.1) },
      otimista: { razaoVenda: 1.15, lancPct: 0.45, modoRitmo: "prazo", prazoMeses: 12, vendasMes: 0, vistaPct: 0.2, financiamentos: fin(0.3) },
    },
    pesquisa: {
      nome: "Pesquisa de exemplo (fictícia)", data: "2026-11-01", origemId: null,
      amostras: [
        am(1, "Loteamento Exemplo A", "Loteamento", 98000, 250, "Entrada de 10% e saldo em 60 vezes", 0.012, -0.01),
        am(2, "Loteamento Exemplo B", "Loteamento", 135000, 300, "Entrada de 20% e saldo em 100 vezes", -0.008, 0.014),
        am(3, "Condomínio Exemplo C", "Condomínio", 210000, 360, "Entrada de 30% e saldo em 60 vezes", 0.018, 0.009),
        am(4, "Lote avulso Exemplo D", "Lote avulso", 165000, 420, "À vista", -0.015, -0.012),
        am(5, "Loteamento Exemplo E", "Loteamento", 112000, 240, "Entrada de 10% e saldo em 120 vezes", 0.004, 0.021),
        am(6, "Lote avulso Exemplo F", "Lote avulso", 250000, 400, "À vista", -0.003, -0.022),
      ],
    },
    regularizacoes: [
      { item: "Inventário", situacao: "nao_necessaria", nota: "" },
      { item: "Retificação de matrícula", situacao: "necessaria", nota: "Prevista no cronograma (etapa 2)." },
      { item: "Fracionamento ou desmembramento da área", situacao: "a_verificar", nota: "" },
    ],
    custos: { ...p.custos, cidadeReferencia: "Cidade Exemplo/RS", obrasEspeciais: 1500000 },
    responsavel: { nome: "Pessoa de Exemplo", cargo: "Young Empreendimentos", contato: "" },
    notasInternas: "Exemplo fictício: serve para testar o painel e a página do proprietário.",
  };
}
