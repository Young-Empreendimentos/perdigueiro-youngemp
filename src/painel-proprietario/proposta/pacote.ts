/* Monta o que a página do proprietário recebe a partir do cadastro interno.
   Regra: campo a campo, por lista. Nunca copiar o objeto inteiro (nada de {...proposta}):
   um campo interno novo não pode chegar ao proprietário por esquecimento. O teste pacote.test.ts confere. */
import type { Institucional, PacoteCliente, Proposta } from "./tipos";

export function montarPacote(p: Proposta, inst: Institucional): PacoteCliente {
  const faixa = (f: { ref: number; min: number; max: number }) => ({ ref: f.ref, min: f.min, max: f.max });
  return {
    versao: 1,
    slug: p.slug,
    ficticia: p.ficticia,
    proprietario: p.proprietario,
    cidade: p.cidade,
    gleba: p.gleba,
    lat: p.lat,
    lng: p.lng,
    tipo: p.tipo,
    permutaPct: p.permutaPct,
    areaGlebaM2: p.areaGlebaM2,
    aproveitamento: faixa(p.aproveitamento),
    tamanhoLote: faixa(p.tamanhoLote),
    valorLote: faixa(p.valorLote),
    fases: p.fases.map((f) => ({ nome: f.nome, parte: f.parte, mesesAposPrimeira: f.mesesAposPrimeira })),
    cenarios: {
      pessimista: cenario(p.cenarios.pessimista),
      realista: cenario(p.cenarios.realista),
      otimista: cenario(p.cenarios.otimista),
    },
    conversaoJuros: p.conversaoJuros,
    deducoes: {
      taxaAdm: p.deducoes.taxaAdm,
      comissao: p.deducoes.comissao,
      impostos: {
        pis: p.deducoes.impostos.pis, cofins: p.deducoes.impostos.cofins, csll: p.deducoes.impostos.csll,
        irpj: p.deducoes.impostos.irpj, irpjAdicional: p.deducoes.impostos.irpjAdicional,
      },
    },
    cronograma: p.cronograma.map((e) => ({ nome: e.nome, meses: e.meses })),
    dataProposta: p.dataProposta,
    validade: p.validade,
    // Da pesquisa vão só os campos de vitrine: sem o identificador do Perdigueiro, sem observações internas.
    mercado: p.modulos.mercado && p.pesquisa.amostras.length
      ? {
          nome: p.pesquisa.nome,
          data: p.pesquisa.data,
          amostras: p.pesquisa.amostras.map((a, i) => ({
            id: String(i + 1), nome: a.nome, tipo: a.tipo, preco: a.preco, tamanhoM2: a.tamanhoM2, condicoes: a.condicoes, lat: a.lat, lng: a.lng,
          })),
        }
      : null,
    aderencia: {
      entradaPct: p.aderencia.entradaPct, prazoMeses: p.aderencia.prazoMeses, jurosAno: p.aderencia.jurosAno,
      comprometimento: p.aderencia.comprometimento,
      classes: p.aderencia.classes.map((c) => ({ nome: c.nome, rendaRef: c.rendaRef })),
      fonteClasses: p.aderencia.fonteClasses,
    },
    regularizacoes: p.regularizacoes.map((r) => ({ item: r.item, situacao: r.situacao, nota: r.nota })),
    // O custo base só sai do cadastro interno quando o módulo de custos está ligado, e só o do tipo da proposta.
    custos: p.modulos.custos
      ? {
          porM2: p.tipo === "loteamento" ? p.custoBase.loteamentoPorM2 : null,
          porLote: p.tipo === "condominio" ? p.custoBase.condominioPorLote : null,
          cidadeReferencia: p.custos.cidadeReferencia,
          obrasEspeciais: p.custos.obrasEspeciais,
          notaObrasEspeciais: p.custos.notaObrasEspeciais,
        }
      : null,
    ipcaAno: p.modulos.ipca ? p.ipcaAno : null,
    responsavel: { nome: p.responsavel.nome, cargo: p.responsavel.cargo, contato: p.responsavel.contato },
    institucional: {
      apresentacao: [...inst.apresentacao],
      indicadores: inst.indicadores.map((i) => ({ valor: i.valor, rotulo: i.rotulo })),
      seloGptw: inst.seloGptw,
      lancamentos: inst.lancamentos.map((l) => ({ ano: l.ano, nome: l.nome, cidade: l.cidade, lotes: l.lotes, vendasLancamento: l.vendasLancamento, video: l.video })),
      portfolio: inst.portfolio.map((e) => ({ nome: e.nome, cidade: e.cidade })),
      cidades: [...inst.cidades],
    },
  };
}

function cenario(c: Proposta["cenarios"]["realista"]) {
  return {
    lancPct: c.lancPct, modoRitmo: c.modoRitmo, prazoMeses: c.prazoMeses, vendasMes: c.vendasMes, vistaPct: c.vistaPct,
    financiamentos: c.financiamentos.map((f) => ({ pct: f.pct, entrada: f.entrada, parcelas: f.parcelas, jurosAno: f.jurosAno })),
  };
}

/* Pendências que impedem publicar: o que falta preencher para a página fazer sentido. */
export function pendencias(p: Proposta): string[] {
  const f: string[] = [];
  const faixaOk = (x: { ref: number; min: number; max: number }) => x.ref > 0 && x.min > 0 && x.min <= x.ref && x.ref <= x.max;
  if (!p.proprietario.trim()) f.push("Nome do proprietário");
  if (!p.cidade.trim()) f.push("Cidade");
  if (!(p.permutaPct > 0 && p.permutaPct < 1)) f.push("Taxa de permuta");
  if (!(p.areaGlebaM2 > 0)) f.push("Área da gleba");
  if (!faixaOk(p.aproveitamento) || p.aproveitamento.max > 1) f.push("Aproveitamento: referência dentro da faixa, até 100%");
  if (!faixaOk(p.tamanhoLote)) f.push("Tamanho do lote: referência dentro da faixa");
  if (!faixaOk(p.valorLote)) f.push("Valor médio de venda: referência dentro da faixa");
  for (const k of ["pessimista", "realista", "otimista"] as const) {
    const c = p.cenarios[k];
    if (!(c.modoRitmo === "prazo" ? c.prazoMeses >= 1 : c.vendasMes > 0)) f.push(`Cenário ${k}: ritmo de venda`);
    if (c.vistaPct < 1 && !c.financiamentos.some((x) => x.pct > 0)) f.push(`Cenário ${k}: tipo de financiamento`);
  }
  if (!p.cronograma.length) f.push("Cronograma de licenciamento");
  if (!p.validade) f.push("Validade da proposta");
  return f;
}
