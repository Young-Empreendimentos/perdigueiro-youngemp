/* Leitura e gravação do painel do proprietário no banco (tabelas perdigueiro.proposta_painel*).
   Só o app interno usa este arquivo (precisa de login de membro do Perdigueiro). A página pública usa abertura.ts.

   - proposta_painel: os parâmetros (um painel por proposta; a chave é o id da proposta).
   - proposta_painel_institucional: conteúdo de "Quem somos" (linha única).
   - proposta_painel_publicacao: a versão no ar. Gravada só pela função proposta_painel_publicar; a senha vira hash
     no banco e não fica guardada em lugar nenhum. Apagar a linha tira a página do ar.
   - proposta_painel_abertura: uma linha por tentativa de abertura pelo proprietário.

   A API devolve no máximo 1.000 linhas por consulta: o que pode crescer é contado no banco ou paginado. */
import { perdigueiroDb } from "@/integrations/supabase/client";
import { amostraDoTerreno, numero, type LinhaTerreno, type OrigemPerdigueiro } from "../origem";
import { INSTITUCIONAL_PADRAO } from "../proposta/padrao";
import type { Amostra, Institucional, PacoteCliente, Proposta } from "../proposta/tipos";

const falha = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

export interface InfoPublicacao {
  publicadaEm: string;
  validade: string;
  aberturas: number;            // vezes em que o proprietário abriu com a senha certa
  ultimaAbertura: string | null;
  senhasErradas: number;
  bloqueadaAte: string | null;
}

export interface PesquisaResumo { id: string; nome: string; data: string; cidade: string }

export async function buscarOrigem(propostaId: string): Promise<OrigemPerdigueiro | null> {
  const { data: p, error } = await perdigueiroDb.from("propostas").select("id, tipo, data_proposta, percentual_proposto, gleba_id").eq("id", propostaId).maybeSingle();
  falha(error);
  if (!p) return null;
  const { data: g, error: e2 } = await perdigueiroDb.from("glebas")
    .select("apelido, numero, proprietario_nome, cidade_id, tamanho_m2, tamanho_lote_minimo, poligono_geojson").eq("id", p.gleba_id).maybeSingle();
  falha(e2);
  let cidade = "";
  if (g?.cidade_id) {
    const { data: c } = await perdigueiroDb.from("cidades").select("nome").eq("id", g.cidade_id).maybeSingle();
    cidade = c?.nome ?? "";
  }
  return {
    propostaId: p.id,
    tipo: String(p.tipo ?? ""),
    dataProposta: String(p.data_proposta ?? "").slice(0, 10),
    percentualProposto: numero(p.percentual_proposto),
    glebaApelido: g?.apelido ?? "",
    glebaNumero: numero(g?.numero),
    proprietario: g?.proprietario_nome ?? "",
    cidade,
    tamanhoM2: numero(g?.tamanho_m2),
    loteMinimoM2: numero(g?.tamanho_lote_minimo),
    poligono: g?.poligono_geojson ?? null,
  };
}

export async function buscarPainel(propostaId: string): Promise<Proposta | null> {
  const { data, error } = await perdigueiroDb.from("proposta_painel").select("dados").eq("proposta_id", propostaId).maybeSingle();
  falha(error);
  return (data?.dados as Proposta | undefined) ?? null;
}

export async function salvarPainel(p: Proposta): Promise<void> {
  const { error } = await perdigueiroDb.from("proposta_painel").upsert({ proposta_id: p.id, identificador: p.slug, dados: p }, { onConflict: "proposta_id" });
  falha(error);
}

/* Apaga o painel, a publicação e o registro de aberturas. A proposta do Perdigueiro não é tocada. */
export async function excluirPainel(propostaId: string): Promise<void> {
  const { error } = await perdigueiroDb.from("proposta_painel").delete().eq("proposta_id", propostaId);
  falha(error);
}

export async function buscarInstitucional(): Promise<Institucional> {
  const { data, error } = await perdigueiroDb.from("proposta_painel_institucional").select("dados").maybeSingle();
  falha(error);
  return (data?.dados as Institucional | undefined) ?? structuredClone(INSTITUCIONAL_PADRAO);
}

export async function salvarInstitucional(i: Institucional): Promise<void> {
  const { error } = await perdigueiroDb.from("proposta_painel_institucional").upsert({ id: true, dados: i });
  falha(error);
}

export async function buscarPublicacao(propostaId: string): Promise<InfoPublicacao | null> {
  const { data: pub, error } = await perdigueiroDb.from("proposta_painel_publicacao")
    .select("publicada_em, validade, bloqueada_ate").eq("proposta_id", propostaId).maybeSingle();
  falha(error);
  if (!pub) return null;
  const contar = async (resultado: string) => {
    const { count, error: e } = await perdigueiroDb.from("proposta_painel_abertura")
      .select("id", { count: "exact", head: true }).eq("proposta_id", propostaId).eq("resultado", resultado);
    falha(e);
    return count ?? 0;
  };
  const { data: ultima, error: e3 } = await perdigueiroDb.from("proposta_painel_abertura")
    .select("quando").eq("proposta_id", propostaId).eq("resultado", "ok").order("quando", { ascending: false }).limit(1);
  falha(e3);
  return {
    publicadaEm: pub.publicada_em,
    validade: pub.validade ?? "",
    aberturas: await contar("ok"),
    ultimaAbertura: ultima?.[0]?.quando ?? null,
    senhasErradas: await contar("senha_incorreta"),
    bloqueadaAte: pub.bloqueada_ate && pub.bloqueada_ate > new Date().toISOString() ? pub.bloqueada_ate : null,
  };
}

/* Publica ou atualiza a página. senha nula = manter a senha atual (atualiza só o conteúdo).
   O painel precisa estar gravado: a função do banco confere o pacote contra ele. */
export async function publicar(p: Proposta, pacote: PacoteCliente, senha: string | null): Promise<InfoPublicacao> {
  await salvarPainel(p);
  const { error } = await perdigueiroDb.rpc("proposta_painel_publicar", { p_proposta_id: p.id, p_pacote: pacote, p_senha: senha });
  falha(error);
  const info = await buscarPublicacao(p.id);
  if (!info) throw new Error("A publicação não foi encontrada depois de gravar.");
  return info;
}

export async function tirarDoAr(propostaId: string): Promise<void> {
  const { error } = await perdigueiroDb.from("proposta_painel_publicacao").delete().eq("proposta_id", propostaId);
  falha(error);
}

const LOTE = 1000;

export async function listarPesquisas(): Promise<PesquisaResumo[]> {
  const tudo: PesquisaResumo[] = [];
  for (let de = 0; ; de += LOTE) {
    const { data, error } = await perdigueiroDb.from("pesquisas_mercado").select("id, nome, data_pesquisa, cidades(nome)").order("id").range(de, de + LOTE - 1);
    falha(error);
    for (const r of data ?? []) {
      const cid = r.cidades;
      tudo.push({ id: r.id, nome: r.nome ?? "", data: r.data_pesquisa ?? "", cidade: (Array.isArray(cid) ? cid[0]?.nome : cid?.nome) ?? "" });
    }
    if (!data || data.length < LOTE) break;
  }
  return tudo.sort((a, b) => (b.data || "").localeCompare(a.data || ""));
}

export async function carregarAmostras(pesquisaId: string): Promise<Amostra[]> {
  const tudo: Amostra[] = [];
  for (let de = 0; ; de += LOTE) {
    const { data, error } = await perdigueiroDb.from("pesquisa_mercado_terrenos")
      .select("id, nome, preco, tamanho_m2, condicoes_pagamento, tipo_terreno, latitude, longitude")
      .eq("pesquisa_id", pesquisaId).order("id").range(de, de + LOTE - 1);
    falha(error);
    for (const t of data ?? []) tudo.push(amostraDoTerreno(t as LinhaTerreno));
    if (!data || data.length < LOTE) break;
  }
  return tudo;
}
