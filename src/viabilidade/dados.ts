/* Leitura e gravação das viabilidades do Perdigueiro (tabelas perdigueiro.viabilidade e perdigueiro.viabilidade_pesquisa)
   e leitura, só leitura, dos critérios e parâmetros do sistema de Viabilidade (schema viabilidade).

   A API devolve no máximo 1.000 linhas por consulta: tudo o que pode crescer é lido em páginas, com ordem estável. */
import { perdigueiroDb, supabase } from "@/integrations/supabase/client";
import type { Criterio } from "@/painel-proprietario/motor/criterios";
import type { Cenario, Parametros, Premissas } from "@/painel-proprietario/motor/tipos";
import type { Terreno } from "./mercado";
import { normalizarPremissas, type Checklist, type GlebaDaViabilidade } from "./premissas";

const LOTE = 1000;      // linhas por página
const POR_FILTRO = 100; // ids por consulta com filtro "in" (limite do tamanho do endereço)
const falha = (e: { message: string } | null) => { if (e) throw new Error(e.message); };
const numero = (v: unknown): number | null => (v === null || v === undefined || v === "" ? null : Number(v));
const fatias = <T,>(v: T[], n: number) => Array.from({ length: Math.ceil(v.length / n) }, (_, i) => v.slice(i * n, (i + 1) * n));

export interface Viabilidade {
  id: string;
  glebaId: string;
  nome: string;
  principal: boolean;
  premissas: Premissas;
  checklist: Checklist;
  criadoEm: string;
  criadoPor: string | null;
  atualizadoEm: string;
  atualizadoPor: string | null;
}
/* Linha da lista de viabilidades: com a gleba e os nomes de quem criou e alterou. */
export interface ViabilidadeDaLista extends Viabilidade {
  gleba: GlebaDaViabilidade | null;
  criadoPorNome: string;
  atualizadoPorNome: string;
}

const COLUNAS = "id, gleba_id, nome, principal, premissas, checklist, criado_em, criado_por, atualizado_em, atualizado_por";
interface Linha {
  id: string; gleba_id: string; nome: string; principal: boolean; premissas: unknown; checklist: unknown;
  criado_em: string; criado_por: string | null; atualizado_em: string; atualizado_por: string | null;
}
const checklistDe = (x: unknown): Checklist =>
  x && typeof x === "object" && !Array.isArray(x)
    ? Object.fromEntries(Object.entries(x as Record<string, unknown>).filter(([, v]) => typeof v === "boolean")) as Checklist
    : {};
const daLinha = (l: Linha): Viabilidade => ({
  id: l.id, glebaId: l.gleba_id, nome: l.nome, principal: !!l.principal,
  premissas: normalizarPremissas(l.premissas), checklist: checklistDe(l.checklist),
  criadoEm: l.criado_em, criadoPor: l.criado_por, atualizadoEm: l.atualizado_em, atualizadoPor: l.atualizado_por,
});

/* ── Glebas e nomes ────────────────────────────────────────────────────────────────────────────────────── */

const COLUNAS_GLEBA = "id, numero, apelido, cidade_id, tamanho_m2, percentual_permuta, tamanho_lote_minimo";

export async function buscarGlebas(ids: string[]): Promise<Map<string, GlebaDaViabilidade>> {
  const unicos = [...new Set(ids)].filter(Boolean);
  const linhas: { id: string; numero: unknown; apelido: string | null; cidade_id: string | null; tamanho_m2: unknown; percentual_permuta: unknown; tamanho_lote_minimo: unknown }[] = [];
  for (const parte of fatias(unicos, POR_FILTRO)) {
    const { data, error } = await perdigueiroDb.from("glebas").select(COLUNAS_GLEBA).in("id", parte);
    falha(error);
    linhas.push(...(data ?? []));
  }
  const cidades = new Map<string, string>();
  const idsCidade = [...new Set(linhas.map((g) => g.cidade_id).filter((x): x is string => !!x))];
  for (const parte of fatias(idsCidade, POR_FILTRO)) {
    const { data, error } = await perdigueiroDb.from("cidades").select("id, nome").in("id", parte);
    falha(error);
    for (const c of data ?? []) cidades.set(c.id, c.nome ?? "");
  }
  return new Map(linhas.map((g) => [g.id, {
    id: g.id, numero: numero(g.numero), apelido: g.apelido ?? "", cidadeId: g.cidade_id, cidade: g.cidade_id ? cidades.get(g.cidade_id) ?? "" : "",
    tamanho: numero(g.tamanho_m2), percentualPermuta: numero(g.percentual_permuta), loteMinimoM2: numero(g.tamanho_lote_minimo),
  }]));
}

export async function buscarGleba(id: string): Promise<GlebaDaViabilidade | null> {
  return (await buscarGlebas([id])).get(id) ?? null;
}

/* Nome de cada usuário, do perfil (public.user_profiles, que todo usuário logado lê). Sem perfil = sem nome. */
async function nomesDosUsuarios(ids: (string | null)[]): Promise<Map<string, string>> {
  const unicos = [...new Set(ids.filter((x): x is string => !!x))];
  const nomes = new Map<string, string>();
  for (const parte of fatias(unicos, POR_FILTRO)) {
    const { data, error } = await supabase.from("user_profiles").select("user_id, nome").in("user_id", parte);
    falha(error);
    for (const p of (data ?? []) as { user_id: string; nome: string | null }[]) nomes.set(p.user_id, p.nome ?? "");
  }
  return nomes;
}

/* ── Viabilidades ──────────────────────────────────────────────────────────────────────────────────────── */

/* Todas as viabilidades, com a gleba de cada uma. */
export async function listarViabilidades(): Promise<ViabilidadeDaLista[]> {
  const tudo: Viabilidade[] = [];
  for (let de = 0; ; de += LOTE) {
    const { data, error } = await perdigueiroDb.from("viabilidade").select(COLUNAS).order("id").range(de, de + LOTE - 1);
    falha(error);
    tudo.push(...((data ?? []) as Linha[]).map(daLinha));
    if (!data || data.length < LOTE) break;
  }
  const [glebas, nomes] = await Promise.all([
    buscarGlebas(tudo.map((v) => v.glebaId)),
    nomesDosUsuarios(tudo.flatMap((v) => [v.criadoPor, v.atualizadoPor])),
  ]);
  return tudo
    .map((v) => ({ ...v, gleba: glebas.get(v.glebaId) ?? null, criadoPorNome: nomes.get(v.criadoPor ?? "") ?? "", atualizadoPorNome: nomes.get(v.atualizadoPor ?? "") ?? "" }))
    .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}

/* As viabilidades de uma gleba: a principal primeiro, depois da mais recente para a mais antiga. */
export async function listarDaGleba(glebaId: string): Promise<Viabilidade[]> {
  const tudo: Viabilidade[] = [];
  for (let de = 0; ; de += LOTE) {
    const { data, error } = await perdigueiroDb.from("viabilidade").select(COLUNAS).eq("gleba_id", glebaId).order("id").range(de, de + LOTE - 1);
    falha(error);
    tudo.push(...((data ?? []) as Linha[]).map(daLinha));
    if (!data || data.length < LOTE) break;
  }
  return tudo.sort((a, b) => Number(b.principal) - Number(a.principal) || b.atualizadoEm.localeCompare(a.atualizadoEm));
}

export async function buscarViabilidade(id: string): Promise<Viabilidade | null> {
  const { data, error } = await perdigueiroDb.from("viabilidade").select(COLUNAS).eq("id", id).maybeSingle();
  falha(error);
  return data ? daLinha(data as Linha) : null;
}

/* Cria a viabilidade. A primeira de uma gleba já nasce como a principal. Quem criou e quando: o banco preenche. */
export async function criarViabilidade(v: { glebaId: string; nome: string; premissas: Premissas; checklist?: Checklist }): Promise<Viabilidade> {
  const { count, error: e1 } = await perdigueiroDb.from("viabilidade").select("id", { count: "exact", head: true }).eq("gleba_id", v.glebaId);
  falha(e1);
  const { data, error } = await perdigueiroDb.from("viabilidade")
    .insert({ gleba_id: v.glebaId, nome: v.nome.trim(), principal: !count, premissas: v.premissas, checklist: v.checklist ?? {} })
    .select(COLUNAS).single();
  falha(error);
  return daLinha(data as Linha);
}

const SEM_EFEITO = "A viabilidade não foi encontrada ou você não tem permissão para alterá-la. Nada foi gravado.";

export async function salvarViabilidade(id: string, v: { nome: string; premissas: Premissas; checklist: Checklist }): Promise<void> {
  const { error, count } = await perdigueiroDb.from("viabilidade")
    .update({ nome: v.nome.trim(), premissas: v.premissas, checklist: v.checklist }, { count: "exact" }).eq("id", id);
  falha(error);
  if (!count) throw new Error(SEM_EFEITO);
}

/* Marca ou desmarca como a principal da gleba. Ao marcar, o banco desmarca a que era a principal. */
export async function marcarPrincipal(id: string, principal: boolean): Promise<void> {
  const { error, count } = await perdigueiroDb.from("viabilidade").update({ principal }, { count: "exact" }).eq("id", id);
  falha(error);
  if (!count) throw new Error(SEM_EFEITO);
}

export async function excluirViabilidade(id: string): Promise<void> {
  const { error, count } = await perdigueiroDb.from("viabilidade").delete({ count: "exact" }).eq("id", id);
  falha(error);
  if (!count) throw new Error(SEM_EFEITO);
}

/* Cópia de uma viabilidade na mesma gleba, com as mesmas premissas, respostas e pesquisas vinculadas. Nunca nasce principal. */
export async function duplicarViabilidade(origem: Viabilidade, nome: string): Promise<Viabilidade> {
  const { data, error } = await perdigueiroDb.from("viabilidade")
    .insert({ gleba_id: origem.glebaId, nome: nome.trim(), principal: false, premissas: origem.premissas, checklist: origem.checklist })
    .select(COLUNAS).single();
  falha(error);
  const nova = daLinha(data as Linha);
  const pesquisas = await listarVinculos(origem.id);
  if (pesquisas.length) {
    const { error: e2 } = await perdigueiroDb.from("viabilidade_pesquisa").insert(pesquisas.map((pesquisa_id) => ({ viabilidade_id: nova.id, pesquisa_id })));
    falha(e2);
  }
  return nova;
}

/* ── Pesquisas de mercado ──────────────────────────────────────────────────────────────────────────────── */

export interface PesquisaDaLista { id: string; nome: string; data: string; cidadeId: string | null; cidade: string }

/* Todas as pesquisas de mercado, da mais recente para a mais antiga. */
export async function listarPesquisas(): Promise<PesquisaDaLista[]> {
  const tudo: PesquisaDaLista[] = [];
  for (let de = 0; ; de += LOTE) {
    const { data, error } = await perdigueiroDb.from("pesquisas_mercado").select("id, nome, data_pesquisa, cidade_id, cidades(nome)").order("id").range(de, de + LOTE - 1);
    falha(error);
    for (const r of data ?? []) {
      const cid = r.cidades;
      tudo.push({ id: r.id, nome: r.nome ?? "", data: r.data_pesquisa ?? "", cidadeId: r.cidade_id ?? null, cidade: (Array.isArray(cid) ? cid[0]?.nome : cid?.nome) ?? "" });
    }
    if (!data || data.length < LOTE) break;
  }
  return tudo.sort((a, b) => (b.data || "").localeCompare(a.data || "") || a.nome.localeCompare(b.nome, "pt-BR"));
}

/* Ids das pesquisas vinculadas à viabilidade. */
export async function listarVinculos(viabilidadeId: string): Promise<string[]> {
  const ids: string[] = [];
  for (let de = 0; ; de += LOTE) {
    const { data, error } = await perdigueiroDb.from("viabilidade_pesquisa").select("pesquisa_id").eq("viabilidade_id", viabilidadeId).order("pesquisa_id").range(de, de + LOTE - 1);
    falha(error);
    ids.push(...(data ?? []).map((l: { pesquisa_id: string }) => l.pesquisa_id));
    if (!data || data.length < LOTE) break;
  }
  return ids;
}

export async function vincularPesquisa(viabilidadeId: string, pesquisaId: string): Promise<void> {
  const { error } = await perdigueiroDb.from("viabilidade_pesquisa").upsert({ viabilidade_id: viabilidadeId, pesquisa_id: pesquisaId }, { onConflict: "viabilidade_id,pesquisa_id", ignoreDuplicates: true });
  falha(error);
}

export async function desvincularPesquisa(viabilidadeId: string, pesquisaId: string): Promise<void> {
  const { error } = await perdigueiroDb.from("viabilidade_pesquisa").delete().eq("viabilidade_id", viabilidadeId).eq("pesquisa_id", pesquisaId);
  falha(error);
}

/* Os terrenos de uma pesquisa de mercado. */
export async function carregarTerrenos(pesquisaId: string): Promise<Terreno[]> {
  const tudo: Terreno[] = [];
  for (let de = 0; ; de += LOTE) {
    const { data, error } = await perdigueiroDb.from("pesquisa_mercado_terrenos")
      .select("id, pesquisa_id, nome, preco, tamanho_m2, condicoes_pagamento, tipo_terreno")
      .eq("pesquisa_id", pesquisaId).order("id").range(de, de + LOTE - 1);
    falha(error);
    for (const t of data ?? []) {
      tudo.push({
        id: t.id, pesquisaId: t.pesquisa_id, nome: (t.nome ?? "").trim() || "Sem nome", tipo: (t.tipo_terreno ?? "").trim(),
        preco: numero(t.preco) ?? 0, tamanhoM2: numero(t.tamanho_m2) ?? 0, condicoes: (t.condicoes_pagamento ?? "").trim(),
      });
    }
    if (!data || data.length < LOTE) break;
  }
  return tudo;
}

/* ── Critérios e parâmetros do sistema de Viabilidade (só leitura) ─────────────────────────────────────── */

/* Onde os critérios de investimento e a taxa de desconto são alterados. */
export const SISTEMA_DE_VIABILIDADE = "https://viabilidade.youngempreendimentos.com.br";

/* acesso "sem_acesso": a conta logada não lê o schema viabilidade. Lá a regra é o e-mail da Young
   (@youngempreendimentos.com.br): conta de fora recebe zero linhas, sem erro. */
export type Referencias =
  | { acesso: "ok"; criterios: Criterio[]; parametros: Parametros; parametrosEm: string | null }
  | { acesso: "sem_acesso" }
  | { acesso: "erro"; mensagem: string };

interface LinhaCriterio { id: string; nome: string; tipo: string; indicador: string | null; comparacao: string | null; limite: unknown; cenario: string | null; ativo: boolean }

export async function lerReferencias(): Promise<Referencias> {
  try {
    // Os tipos gerados só conhecem o schema public: o cast é só de tipagem.
    const db = (supabase as unknown as { schema: (s: string) => typeof perdigueiroDb }).schema("viabilidade");
    const [par, cri] = await Promise.all([
      db.from("parametros").select("taxa_desconto_ano, overhead_mensal, vgv_demais_em_obra, atualizado_em").maybeSingle(),
      db.from("criterio").select("id, nome, tipo, indicador, comparacao, limite, cenario, ativo, ordem").order("ordem").order("id"),
    ]);
    const erro = par.error ?? cri.error;
    if (erro) return erro.code === "42501" ? { acesso: "sem_acesso" } : { acesso: "erro", mensagem: erro.message };
    if (!par.data) return { acesso: "sem_acesso" };
    return {
      acesso: "ok",
      parametros: {
        taxaDescontoAno: numero(par.data.taxa_desconto_ano) ?? 0,
        overheadMensal: numero(par.data.overhead_mensal) ?? 0,
        vgvDemaisEmObra: numero(par.data.vgv_demais_em_obra) ?? 0,
      },
      parametrosEm: par.data.atualizado_em ?? null,
      criterios: ((cri.data ?? []) as LinhaCriterio[]).map((c) => ({
        id: c.id, nome: c.nome, tipo: c.tipo === "checklist" ? "checklist" : "indicador",
        indicador: c.indicador ?? undefined,
        comparacao: c.comparacao === "ate" || c.comparacao === "pelo_menos" ? c.comparacao : undefined,
        limite: numero(c.limite),
        cenario: (c.cenario ?? undefined) as Cenario | undefined,
        ativo: !!c.ativo,
      })),
    };
  } catch (e) {
    return { acesso: "erro", mensagem: (e as Error).message };
  }
}
