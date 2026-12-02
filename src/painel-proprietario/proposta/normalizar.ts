/* Leva um painel ou um padrão gravado num formato antigo para o formato atual. Roda toda vez que se lê do banco.
   Só o app interno usa (importa os padrões).

   Formato 1 → 2 (01/12/2026):
   - régua de valor do lote (valorLote) vira régua de valor por m² (valorM2), dividindo pelo tamanho de referência;
   - sai a escolha de conversão de juros (sempre taxa efetiva);
   - deduções ganham o regime tributário (lucro presumido ou RET);
   - os três "módulos" (mercado, custos, IPCA) viram a lista de blocos ocultos, que cobre a página toda;
   - entram o nome da proposta e os textos alterados. */
/* eslint-disable @typescript-eslint/no-explicit-any -- o que vem do banco pode estar num formato antigo: é lido campo a campo */
import { limparOcultas, OCULTAS_PADRAO } from "./blocos";
import { DEDUCOES_PADRAO, DISTRATOS_PADRAO, INSTITUCIONAL_PADRAO, nomeDaProposta, propostaNova, RAZAO_DE_VENDA_PADRAO } from "./padrao";
import { juntarTextos } from "./textos";
import { ESQUEMA_ATUAL, type Cenario, type CenarioVenda, type Faixa, type Institucional, type Proposta } from "./tipos";

const faixa = (f: unknown): Faixa => {
  const o = (f ?? {}) as Partial<Faixa>;
  return { ref: Number(o.ref) || 0, min: Number(o.min) || 0, max: Number(o.max) || 0 };
};

const cenarios = (c: Record<Cenario, CenarioVenda>): Record<Cenario, CenarioVenda> => {
  const um = (k: Cenario) => ({ ...c[k], razaoVenda: typeof c[k]?.razaoVenda === "number" && c[k].razaoVenda! >= 1 ? c[k].razaoVenda : RAZAO_DE_VENDA_PADRAO[k] });
  return { pessimista: um("pessimista"), realista: um("realista"), otimista: um("otimista") };
};

export function normalizarPainel(bruto: unknown): Proposta {
  const b = (bruto ?? {}) as Record<string, any>;
  const base = propostaNova();
  const tamanhoLote = faixa(b.tamanhoLote);

  let valorM2 = faixa(b.valorM2);
  if (!b.valorM2 && b.valorLote && tamanhoLote.ref > 0) {
    const antigo = faixa(b.valorLote);
    valorM2 = { ref: Math.round(antigo.ref / tamanhoLote.ref), min: Math.round(antigo.min / tamanhoLote.ref), max: Math.round(antigo.max / tamanhoLote.ref) };
  }

  let ocultas: string[];
  if (Array.isArray(b.ocultas)) ocultas = limparOcultas(b.ocultas);
  else {
    const m = (b.modulos ?? {}) as Record<string, boolean>;
    ocultas = [];
    if (m.mercado === false) ocultas.push("mercado");
    if (m.custos !== true) ocultas.push("proposta.custos");
    if (m.ipca === false) ocultas.push("fluxo.ipca");
  }

  const dataProposta = typeof b.dataProposta === "string" && b.dataProposta ? b.dataProposta : base.dataProposta;
  return {
    esquema: ESQUEMA_ATUAL,
    id: String(b.id ?? base.id),
    slug: String(b.slug ?? base.slug),
    nome: typeof b.nome === "string" && b.nome.trim() ? b.nome : nomeDaProposta(dataProposta),
    ficticia: !!b.ficticia,
    criadaEm: b.criadaEm ?? base.criadaEm,
    atualizadaEm: b.atualizadaEm ?? base.atualizadaEm,
    proprietario: b.proprietario ?? "", cidade: b.cidade ?? "", gleba: b.gleba ?? "",
    lat: typeof b.lat === "number" ? b.lat : null, lng: typeof b.lng === "number" ? b.lng : null,
    tipo: b.tipo === "condominio" ? "condominio" : "loteamento",
    permutaPct: Number(b.permutaPct) || 0,
    areaGlebaM2: Number(b.areaGlebaM2) || 0,
    aproveitamento: faixa(b.aproveitamento), tamanhoLote, valorM2,
    fases: Array.isArray(b.fases) && b.fases.length ? b.fases : base.fases,
    cenarios: cenarios(b.cenarios ?? base.cenarios),
    // Distratos: painel antigo não tinha; entra desligado, com os números sugeridos.
    distratos: { ...DISTRATOS_PADRAO, ...(b.distratos ?? {}), ativo: b.distratos?.ativo === true },
    deducoes: {
      ...structuredClone(DEDUCOES_PADRAO), ...(b.deducoes ?? {}),
      regime: b.deducoes?.regime === "ret" ? "ret" : "presumido",
      retPct: typeof b.deducoes?.retPct === "number" ? b.deducoes.retPct : DEDUCOES_PADRAO.retPct,
      // Painel gravado antes de existirem as outras deduções ganha a lista padrão (marketing de 3% sobre o VGV).
      outras: Array.isArray(b.deducoes?.outras)
        ? b.deducoes.outras.map((o: any) => ({ nome: String(o?.nome ?? ""), pct: o?.pct === null ? null : Number(o?.pct) || 0, base: o?.base === "recebido" ? "recebido" : "venda" }))
        : structuredClone(DEDUCOES_PADRAO.outras ?? []),
    },
    cronograma: Array.isArray(b.cronograma) ? b.cronograma : base.cronograma,
    dataProposta,
    validade: b.validade ?? base.validade,
    pesquisa: b.pesquisa ?? base.pesquisa,
    aderencia: b.aderencia ?? base.aderencia,
    regularizacoes: Array.isArray(b.regularizacoes) ? b.regularizacoes : base.regularizacoes,
    custoBase: b.custoBase ?? base.custoBase,
    custos: b.custos ?? base.custos,
    ipcaAno: typeof b.ipcaAno === "number" ? b.ipcaAno : base.ipcaAno,
    ocultas,
    textos: juntarTextos(b.textos),
    responsavel: { ...base.responsavel, ...(b.responsavel ?? {}) },
    notasInternas: b.notasInternas ?? "",
  };
}

export function normalizarInstitucional(bruto: unknown): Institucional {
  const b = (bruto ?? {}) as Record<string, any>;
  const p = INSTITUCIONAL_PADRAO;
  return {
    apresentacao: Array.isArray(b.apresentacao) ? b.apresentacao : [...p.apresentacao],
    indicadores: Array.isArray(b.indicadores) ? b.indicadores : structuredClone(p.indicadores),
    seloGptw: typeof b.seloGptw === "boolean" ? b.seloGptw : p.seloGptw,
    seloGptwImagem: typeof b.seloGptwImagem === "string" ? b.seloGptwImagem : "",
    lancamentos: Array.isArray(b.lancamentos) ? b.lancamentos : structuredClone(p.lancamentos),
    portfolio: (Array.isArray(b.portfolio) ? b.portfolio : p.portfolio).map((e: any) => ({
      nome: e?.nome ?? "", cidade: e?.cidade ?? "", foto: typeof e?.foto === "string" ? e.foto : "",
      mapa: typeof e?.mapa === "string" ? e.mapa : "",
      lat: typeof e?.lat === "number" ? e.lat : null, lng: typeof e?.lng === "number" ? e.lng : null,
    })),
    cidades: Array.isArray(b.cidades) ? b.cidades : [...p.cidades],
    textos: juntarTextos(b.textos),
    ocultas: Array.isArray(b.ocultas) ? limparOcultas(b.ocultas) : [...OCULTAS_PADRAO],
  };
}
