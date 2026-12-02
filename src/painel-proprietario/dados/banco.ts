/* Leitura e gravação do painel do proprietário no banco (tabelas perdigueiro.proposta_painel*).
   Só o app interno usa este arquivo (precisa de login de membro do Perdigueiro). A página pública usa abertura.ts.

   - proposta_painel: os parâmetros (um painel por proposta; a chave é o id da proposta). Publicar FECHA o painel:
     os parâmetros não mudam mais (o banco recusa), para o proprietário não ver a proposta mudar com o link no ar.
     Mudou a proposta? Cadastra-se outra proposta para a gleba e cria-se o painel dela (pode copiar os parâmetros):
     nome e código novos. Só administrador reabre um painel fechado.
   - proposta_painel_institucional: o padrão da Young (linha única): "Quem somos", textos e seções ocultas. Só
     administrador grava.
   - proposta_painel_publicacao: a versão no ar. Gravada só pela função proposta_painel_publicar; a senha vira hash
     no banco e não fica guardada em lugar nenhum. Apagar a linha tira a página do ar.
   - proposta_painel_abertura: uma linha por tentativa de abertura pelo proprietário.

   A API devolve no máximo 1.000 linhas por consulta: o que pode crescer é contado no banco ou paginado. */
import { perdigueiroDb, supabase } from "@/integrations/supabase/client";
import { amostraDoTerreno, numero, type LinhaTerreno, type OrigemPerdigueiro } from "../origem";
import { coordenadasDoLink, linkCurto, linkDoGoogleMaps } from "../proposta/mapa-link";
import { normalizarInstitucional, normalizarPainel } from "../proposta/normalizar";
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

export interface PainelGravado { painel: Proposta; fechadoEm: string | null }
export interface PesquisaResumo { id: string; nome: string; data: string; cidade: string }
/* Outro painel da mesma gleba, de onde os parâmetros podem ser copiados. */
export interface PainelDaGleba { painel: Proposta; dataProposta: string; fechadoEm: string | null }

export async function buscarOrigem(propostaId: string): Promise<(OrigemPerdigueiro & { glebaId: string | null }) | null> {
  const { data: p, error } = await perdigueiroDb.from("propostas")
    .select("id, tipo, data_proposta, percentual_proposto, gleba_id, created_by").eq("id", propostaId).maybeSingle();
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
  // Quem cadastrou a proposta assina o painel. O nome vem do perfil (user_profiles, que todo usuário logado lê).
  let responsavel = "";
  if (p.created_by) {
    const { data: perfil } = await supabase.from("user_profiles").select("nome").eq("user_id", p.created_by).maybeSingle();
    responsavel = (perfil as { nome?: string } | null)?.nome ?? "";
  }
  return {
    propostaId: p.id,
    glebaId: p.gleba_id ?? null,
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
    responsavel,
  };
}

export async function buscarPainel(propostaId: string): Promise<PainelGravado | null> {
  const { data, error } = await perdigueiroDb.from("proposta_painel").select("dados, fechado_em").eq("proposta_id", propostaId).maybeSingle();
  falha(error);
  return data ? { painel: normalizarPainel(data.dados), fechadoEm: data.fechado_em ?? null } : null;
}

/* Painéis de outras propostas da mesma gleba, do mais novo para o mais antigo. */
export async function buscarPaineisDaGleba(glebaId: string, excetoPropostaId: string): Promise<PainelDaGleba[]> {
  const { data: outras, error } = await perdigueiroDb.from("propostas").select("id, data_proposta").eq("gleba_id", glebaId).neq("id", excetoPropostaId);
  falha(error);
  const ids = (outras ?? []).map((x: { id: string }) => x.id);
  if (!ids.length) return [];
  const { data, error: e2 } = await perdigueiroDb.from("proposta_painel").select("proposta_id, dados, fechado_em").in("proposta_id", ids);
  falha(e2);
  const datas = new Map((outras ?? []).map((x: { id: string; data_proposta: string }) => [x.id, x.data_proposta]));
  return (data ?? [])
    .map((l: { proposta_id: string; dados: unknown; fechado_em: string | null }) => ({ painel: normalizarPainel(l.dados), dataProposta: String(datas.get(l.proposta_id) ?? ""), fechadoEm: l.fechado_em ?? null }))
    .sort((a: PainelDaGleba, b: PainelDaGleba) => b.dataProposta.localeCompare(a.dataProposta));
}

export async function salvarPainel(p: Proposta): Promise<void> {
  const { error } = await perdigueiroDb.from("proposta_painel").upsert({ proposta_id: p.id, identificador: p.slug, dados: p }, { onConflict: "proposta_id" });
  falha(error);
}

/* Apaga o painel, a publicação e o registro de aberturas. A proposta do Perdigueiro não é tocada.
   Painel fechado só administrador apaga (regra do banco). */
export async function excluirPainel(propostaId: string): Promise<void> {
  const { error, count } = await perdigueiroDb.from("proposta_painel").delete({ count: "exact" }).eq("proposta_id", propostaId);
  falha(error);
  if (!count) throw new Error("O painel está fechado: só um administrador pode excluí-lo.");
}

export async function buscarInstitucional(): Promise<Institucional> {
  const { data, error } = await perdigueiroDb.from("proposta_painel_institucional").select("dados").maybeSingle();
  falha(error);
  return normalizarInstitucional(data?.dados);
}

/* Só administrador grava o padrão (regra do banco). */
export async function salvarInstitucional(i: Institucional): Promise<void> {
  const { error, count } = await perdigueiroDb.from("proposta_painel_institucional").upsert({ id: true, dados: i }, { count: "exact" });
  if (error?.code === "42501") throw new Error("Só administradores do Perdigueiro alteram o padrão do painel.");
  falha(error);
  if (!count) throw new Error("Só administradores do Perdigueiro alteram o padrão do painel.");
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

/* Publica a página e fecha o painel. O painel precisa estar gravado: a função do banco confere o pacote contra ele.
   Com o painel já fechado, só a senha muda (o conteúdo publicado fica como está). Devolve quando o painel foi fechado. */
export async function publicar(p: Proposta, pacote: PacoteCliente, senha: string | null, jaFechado: boolean): Promise<{ info: InfoPublicacao; fechadoEm: string | null }> {
  if (!jaFechado) await salvarPainel(p);
  const { error } = await perdigueiroDb.rpc("proposta_painel_publicar", { p_proposta_id: p.id, p_pacote: pacote, p_senha: senha });
  falha(error);
  const info = await buscarPublicacao(p.id);
  if (!info) throw new Error("A publicação não foi encontrada depois de gravar.");
  const gravado = await buscarPainel(p.id);
  return { info, fechadoEm: gravado?.fechadoEm ?? null };
}

/* Reabre um painel fechado para edição. Só administrador (regra do banco). A página continua no ar com o conteúdo
   publicado, até ser publicada de novo. */
export async function reabrir(propostaId: string): Promise<void> {
  const { error } = await perdigueiroDb.rpc("proposta_painel_reabrir", { p_proposta_id: propostaId });
  falha(error);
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

/* ── Localização dos empreendimentos (link do Google Maps) ──────────────────────────────────────────────
   Tira a latitude e a longitude do link. Link completo já traz as coordenadas; link curto (maps.app.goo.gl) é aberto
   no servidor, pela função `mapa-link`, que devolve o endereço completo. Nulo = o link não diz onde fica. */
export async function localizarPeloLink(link: string): Promise<{ lat: number; lng: number } | null> {
  if (!linkDoGoogleMaps(link)) throw new Error("O link precisa ser do Google Maps (google.com/maps ou maps.app.goo.gl).");
  const direto = coordenadasDoLink(link);
  if (direto && !linkCurto(link)) return direto;
  const { data, error } = await supabase.functions.invoke("mapa-link", { body: { url: link.trim() } });
  if (error) throw new Error("Não foi possível abrir o link agora. Tente de novo ou informe a latitude e a longitude.");
  const completo = typeof (data as { url?: unknown } | null)?.url === "string" ? (data as { url: string }).url : "";
  return coordenadasDoLink(completo) ?? direto;
}

/* ── Imagens do padrão (fotos dos empreendimentos e selo): balde público `proposta-painel` ───────────────
   Público de propósito: a página do proprietário, que não tem login, mostra essas imagens. Só administrador envia. */

const BALDE = "proposta-painel";

/* Reduz a imagem no navegador antes de enviar: foto aérea de câmera tem 10 MB ou mais, e o proprietário abre no celular. */
async function reduzir(arquivo: File, ladoMaximo: number, manterPng: boolean): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, ladoMaximo / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  tela.getContext("2d")!.drawImage(imagem, 0, 0, tela.width, tela.height);
  return new Promise((ok, erro) => tela.toBlob((b) => (b ? ok(b) : erro(new Error("Não foi possível preparar a imagem."))), manterPng ? "image/png" : "image/jpeg", 0.84));
}

/* Envia uma imagem e devolve o endereço público. tipo "foto": JPEG de até 1.600 px; "selo": PNG de até 480 px (mantém a transparência). */
export async function enviarImagem(arquivo: File, tipo: "foto" | "selo"): Promise<string> {
  if (!arquivo.type.startsWith("image/")) throw new Error("O arquivo precisa ser uma imagem.");
  const png = tipo === "selo";
  const blob = await reduzir(arquivo, png ? 480 : 1600, png);
  const caminho = `${tipo}/${crypto.randomUUID()}.${png ? "png" : "jpg"}`;
  const { error } = await supabase.storage.from(BALDE).upload(caminho, blob, { contentType: png ? "image/png" : "image/jpeg", cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message.includes("row-level security") ? "Só administradores do Perdigueiro enviam imagens do padrão." : error.message);
  return supabase.storage.from(BALDE).getPublicUrl(caminho).data.publicUrl;
}
