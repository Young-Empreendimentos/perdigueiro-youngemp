/* Valores padrão de uma proposta nova e o conteúdo institucional.
   Texto, cronograma, deduções e tabela de lançamentos vêm da carta-proposta modelo de novos negócios.
   O que está marcado "A CONFIRMAR" depende de resposta de Eduardo (ver CLAUDE.md, pontos em aberto). */
import type { Aderencia, CenarioVenda, Deducoes, Etapa, Institucional, Proposta, Regularizacao } from "./tipos";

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

/* Deduções da carta (tabela 4). Imposto: a carta usa a alíquota superior, com o adicional de IR (6,73%). */
export const DEDUCOES_PADRAO: Deducoes = {
  taxaAdm: 0.0755,
  comissao: 0.06,
  impostos: { pis: 0.0065, cofins: 0.03, csll: 0.0108, irpj: 0.012, irpjAdicional: 0.008 },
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
/* Cenários em branco quanto ao ritmo: quem monta a proposta preenche. Os financiamentos repetem a condição
   citada na carta (financiamento direto em até 120 vezes, juros de 12% ao ano). */
export const cenarioVazio = (): CenarioVenda => ({
  lancPct: 0, modoRitmo: "prazo", prazoMeses: 24, vendasMes: 0, vistaPct: 0, financiamentos: financiamentosPadrao(),
});

/* Conteúdo institucional. Texto e tabela de lançamentos: carta-proposta modelo.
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
  lancamentos: [
    { ano: 2021, nome: "Ilha dos Açores", cidade: "Santo Antônio da Patrulha", lotes: 356, vendasLancamento: 150, video: "https://www.youtube.com/watch?v=oToTQD2kty8" },
    { ano: 2022, nome: "Parque Lorena 1", cidade: "São Borja", lotes: 171, vendasLancamento: 171, video: "https://www.youtube.com/watch?v=y6kHnx2vnnE" },
    { ano: 2023, nome: "Parque Lorena 2", cidade: "São Borja", lotes: 128, vendasLancamento: 102, video: "https://www.youtube.com/watch?v=SPnchhnTXpc" },
    { ano: 2024, nome: "Aurora", cidade: "Sant'Ana do Livramento", lotes: 302, vendasLancamento: 161, video: "https://www.youtube.com/watch?v=rQ54J4Gmzwc&t=9s" },
    { ano: 2025, nome: "Erico Verissimo", cidade: "Cruz Alta", lotes: 213, vendasLancamento: 85, video: "" },
  ],
  portfolio: [
    { nome: "Condomínio Parque da Guarda Residence", cidade: "" },
    { nome: "Jardim do Parque", cidade: "" },
    { nome: "Condomínio Montecarlo", cidade: "Alegrete" },
    { nome: "Ilha dos Açores", cidade: "Santo Antônio da Patrulha" },
    { nome: "Parque Lorena I", cidade: "São Borja" },
    { nome: "Parque Lorena II", cidade: "São Borja" },
    { nome: "Condomínio Algarve", cidade: "Santo Antônio da Patrulha" },
    { nome: "Aurora", cidade: "Sant'Ana do Livramento" },
    { nome: "Morada da Coxilha", cidade: "" },
    { nome: "Erico Verissimo", cidade: "Cruz Alta" },
  ],
  cidades: [
    "Alegrete", "Arroio do Sal", "Bagé", "Butiá", "Cruz Alta", "Guaíba", "Itaqui", "São Borja",
    "Sant'Ana do Livramento", "Santo Antônio da Patrulha", "Santiago", "Uruguaiana",
  ],
};

const hoje = () => new Date().toISOString().slice(0, 10);
const somarDias = (iso: string, dias: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
};
export const novoId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
/* Identificador do link: 10 caracteres sem ambiguidade de leitura. Não é a senha. */
export function novoSlug(): string {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const v = new Uint32Array(10);
  crypto.getRandomValues(v);
  return Array.from(v, (x) => abc[x % abc.length]).join("");
}

/* Proposta nova: estrutura pronta, números do negócio em branco (quem cadastra preenche). */
export function propostaNova(): Proposta {
  const agora = new Date().toISOString();
  const faixaVazia = () => ({ ref: 0, min: 0, max: 0 });
  return {
    id: novoId(), slug: novoSlug(), ficticia: false, criadaEm: agora, atualizadaEm: agora,
    proprietario: "", cidade: "", gleba: "", lat: null, lng: null,
    tipo: "loteamento", permutaPct: 0, areaGlebaM2: 0,
    aproveitamento: faixaVazia(), tamanhoLote: faixaVazia(), valorLote: faixaVazia(),
    fases: [{ nome: "Fase única", parte: 1, mesesAposPrimeira: 0 }],
    cenarios: { pessimista: cenarioVazio(), realista: cenarioVazio(), otimista: cenarioVazio() },
    conversaoJuros: "efetiva",
    deducoes: structuredClone(DEDUCOES_PADRAO),
    cronograma: structuredClone(CRONOGRAMA_PADRAO),
    dataProposta: hoje(), validade: somarDias(hoje(), 30),
    pesquisa: { nome: "", data: "", origemId: null, amostras: [] },
    aderencia: structuredClone(ADERENCIA_PADRAO),
    regularizacoes: structuredClone(REGULARIZACOES_PADRAO),
    custoBase: { loteamentoPorM2: 130, condominioPorLote: 100000 },
    modulos: { mercado: true, custos: false, ipca: true },
    custos: { cidadeReferencia: "", obrasEspeciais: 0, notaObrasEspeciais: "Reservatórios com telemetria, estação de tratamento de efluentes e rede elétrica" },
    ipcaAno: 0.049,
    responsavel: { nome: "Eduardo Tebaldi", cargo: "Young Empreendimentos", contato: "" },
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
    valorLote: { ref: 120000, min: 95000, max: 150000 },
    cenarios: {
      pessimista: { lancPct: 0.1, modoRitmo: "prazo", prazoMeses: 30, vendasMes: 0, vistaPct: 0.1, financiamentos: fin(0.1).map((f, i) => ({ ...f, pct: i ? 0.6 : 0.4 })) },
      realista: { lancPct: 0.25, modoRitmo: "prazo", prazoMeses: 20, vendasMes: 0, vistaPct: 0.15, financiamentos: fin(0.1) },
      otimista: { lancPct: 0.45, modoRitmo: "prazo", prazoMeses: 12, vendasMes: 0, vistaPct: 0.2, financiamentos: fin(0.3) },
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
    notasInternas: "Exemplo fictício: serve para testar o gerador e a página do proprietário.",
  };
}
