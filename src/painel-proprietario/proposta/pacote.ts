/* Monta o que a página do proprietário recebe a partir do cadastro interno.
   Regra: campo a campo, por lista. Nunca copiar o objeto inteiro (nada de {...proposta}):
   um campo interno novo não pode chegar ao proprietário por esquecimento. O teste calculo.test.ts confere.

   Bloco oculto não manda o dado: se "Vendas no lançamento" está oculto, a tabela de lançamentos não vai no pacote.
   A exceção é a prévia (completo = true), que precisa de tudo para o bloco poder ser mostrado de novo com um clique. */
import { limparOcultas, visivel } from "./blocos";
import { linkSeguro } from "./mapa-link";
import { juntarTextos } from "./textos";
import type { Institucional, PacoteCliente, Proposta } from "./tipos";

export function montarPacote(p: Proposta, inst: Institucional, opcoes: { completo?: boolean } = {}): PacoteCliente {
  const ocultas = limparOcultas(p.ocultas);
  const ve = (id: string) => opcoes.completo || visivel(ocultas, id);
  const faixa = (f: { ref: number; min: number; max: number }) => ({ ref: f.ref, min: f.min, max: f.max });
  const comDistratos = p.distratos?.ativo === true;
  return {
    versao: 2,
    slug: p.slug,
    nome: p.nome,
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
    valorM2: faixa(p.valorM2),
    fases: p.fases.map((f) => ({ nome: f.nome, parte: f.parte, mesesAposPrimeira: f.mesesAposPrimeira })),
    cenarios: {
      pessimista: cenario(p.cenarios.pessimista, comDistratos),
      realista: cenario(p.cenarios.realista, comDistratos),
      otimista: cenario(p.cenarios.otimista, comDistratos),
    },
    // Distratos desligados: nem as premissas nem as razões de venda vão para o proprietário.
    distratos: comDistratos
      ? {
          mesesAteDistrato: p.distratos.mesesAteDistrato, recebidoPct: p.distratos.recebidoPct, retencaoPct: p.distratos.retencaoPct,
          custoPct: p.distratos.custoPct, comissaoPagaPct: p.distratos.comissaoPagaPct ?? 1, mesesAteRevenda: p.distratos.mesesAteRevenda,
        }
      : null,
    deducoes: {
      taxaAdm: p.deducoes.taxaAdm,
      comissao: p.deducoes.comissao,
      regime: p.deducoes.regime,
      retPct: p.deducoes.retPct,
      impostos: {
        pis: p.deducoes.impostos.pis, cofins: p.deducoes.impostos.cofins, csll: p.deducoes.impostos.csll,
        irpj: p.deducoes.impostos.irpj, irpjAdicional: p.deducoes.impostos.irpjAdicional,
      },
      // Vão as que descontam (com percentual) e as que só constam nas condições (sem percentual), na ordem cadastrada.
      outras: (p.deducoes.outras ?? []).filter((o) => o.nome.trim() !== "" && (o.pct === null || o.pct > 0)).map((o) => ({ nome: o.nome, pct: o.pct, base: o.base })),
    },
    // Marca que a página pode mostrar a ressalva da intermediação: pacote publicado antes de o bloco existir não a tem.
    intermediacao: ve("condicoes.intermediacao"),
    cronograma: p.cronograma.map((e) => ({ nome: e.nome, meses: e.meses })),
    dataProposta: p.dataProposta,
    validade: p.validade,
    // Da pesquisa vão só os campos de vitrine: sem o identificador de origem, sem observações internas.
    mercado: (ve("mercado.mapa") || ve("mercado.termometro")) && p.pesquisa.amostras.length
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
    regularizacoes: ve("proposta.regularizacoes") ? p.regularizacoes.map((r) => ({ item: r.item, situacao: r.situacao, nota: r.nota })) : [],
    // O custo base só sai do cadastro interno quando o bloco de custos de obra está visível, e só o do tipo da proposta.
    custos: ve("proposta.custos")
      ? {
          porM2: p.tipo === "loteamento" ? p.custoBase.loteamentoPorM2 : null,
          porLote: p.tipo === "condominio" ? p.custoBase.condominioPorLote : null,
          cidadeReferencia: p.custos.cidadeReferencia,
          obrasEspeciais: p.custos.obrasEspeciais,
          notaObrasEspeciais: p.custos.notaObrasEspeciais,
        }
      : null,
    ipcaAno: ve("fluxo.ipca") ? p.ipcaAno : null,
    responsavel: { nome: p.responsavel.nome, cargo: p.responsavel.cargo, contato: p.responsavel.contato },
    institucional: {
      apresentacao: ve("quem-somos.apresentacao") ? [...inst.apresentacao] : [],
      indicadores: ve("quem-somos.indicadores") ? inst.indicadores.map((i) => ({ valor: i.valor, rotulo: i.rotulo })) : [],
      seloGptw: ve("quem-somos.selo") && inst.seloGptw,
      seloGptwImagem: ve("quem-somos.selo") && inst.seloGptw ? inst.seloGptwImagem : "",
      lancamentos: ve("quem-somos.lancamentos")
        ? inst.lancamentos.map((l) => ({ ano: l.ano, nome: l.nome, cidade: l.cidade, lotes: l.lotes, vendasLancamento: l.vendasLancamento, video: l.video }))
        : [],
      // O link só vai se for do Google Maps; as coordenadas, só com o mapa dos empreendimentos visível.
      portfolio: ve("quem-somos.portfolio")
        ? inst.portfolio.map((e) => ({
            nome: e.nome, cidade: e.cidade, foto: e.foto, mapa: linkSeguro(e.mapa ?? ""),
            lat: ve("quem-somos.mapa") ? e.lat ?? null : null, lng: ve("quem-somos.mapa") ? e.lng ?? null : null,
          }))
        : [],
      cidades: ve("quem-somos.apresentacao") ? [...inst.cidades] : [],
    },
    ocultas,
    textos: juntarTextos(inst.textos, p.textos),
  };
}

function cenario(c: Proposta["cenarios"]["realista"], comDistratos: boolean) {
  return {
    ...(comDistratos ? { razaoVenda: c.razaoVenda ?? 1 } : {}),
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
  if (!p.nome.trim()) f.push("Nome da proposta");
  if (!(p.permutaPct > 0 && p.permutaPct < 1)) f.push("Taxa de permuta");
  if (!(p.areaGlebaM2 > 0)) f.push("Área da gleba");
  if (!faixaOk(p.aproveitamento) || p.aproveitamento.max > 1) f.push("Aproveitamento: referência dentro da faixa, até 100%");
  if (!faixaOk(p.tamanhoLote)) f.push("Tamanho do lote: referência dentro da faixa");
  if (!faixaOk(p.valorM2)) f.push("Valor por m² de lote: referência dentro da faixa");
  for (const k of ["pessimista", "realista", "otimista"] as const) {
    const c = p.cenarios[k];
    if (!(c.modoRitmo === "prazo" ? c.prazoMeses >= 1 : c.vendasMes > 0)) f.push(`Cenário ${k}: ritmo de venda`);
    if (c.vistaPct < 1 && !c.financiamentos.some((x) => x.pct > 0)) f.push(`Cenário ${k}: tipo de financiamento`);
  }
  if (p.deducoes.regime === "ret" && !(p.deducoes.retPct > 0)) f.push("Alíquota do RET");
  if ((p.deducoes.outras ?? []).some((o) => (o.pct === null || o.pct > 0) && !o.nome.trim())) f.push("Deduções: nome de cada dedução com percentual");
  if ((p.deducoes.outras ?? []).some((o) => o.pct !== null && !(o.pct >= 0 && o.pct < 1))) f.push("Deduções: percentuais entre 0% e 100%");
  if (p.distratos?.ativo) {
    const d = p.distratos;
    for (const k of ["pessimista", "realista", "otimista"] as const) {
      const r = p.cenarios[k].razaoVenda ?? 1;
      if (!(r >= 1 && r <= 3)) f.push(`Cenário ${k}: razão de venda entre 1 e 3`);
    }
    if (!(d.mesesAteDistrato >= 1) || !(d.mesesAteRevenda >= 0)) f.push("Distratos: prazos até o distrato e até a revenda");
    if (!(d.recebidoPct >= 0 && d.recebidoPct <= 1) || !(d.retencaoPct >= 0 && d.retencaoPct <= 1) || !(d.custoPct >= 0 && d.custoPct <= 1) || !((d.comissaoPagaPct ?? 1) >= 0 && (d.comissaoPagaPct ?? 1) <= 1)) f.push("Distratos: percentuais entre 0% e 100%");
  }
  if (!p.cronograma.length) f.push("Cronograma de licenciamento");
  if (!p.validade) f.push("Validade da proposta");
  if (!p.responsavel.nome.trim()) f.push("Quem assina a proposta");
  return f;
}
