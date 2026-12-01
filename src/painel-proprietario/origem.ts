/* O que o painel do proprietário aproveita do próprio Perdigueiro, para não redigitar: a proposta, a gleba dela e a
   pesquisa de mercado. Só funções puras (sem banco), para poderem ser testadas. */
import { nomeDaProposta, propostaNova } from "./proposta/padrao";
import type { Amostra, Proposta } from "./proposta/tipos";

export interface LinhaTerreno {
  id: string; nome: string | null; preco: number | string | null; tamanho_m2: number | string | null;
  condicoes_pagamento: string | null; tipo_terreno: string | null; latitude: number | string | null; longitude: number | string | null;
}

export const numero = (v: number | string | null | undefined) => (v === null || v === undefined || v === "" ? null : Number(v));

/* O tipo do terreno é texto livre na pesquisa ("Residecial", "Residencial Cond.", "rESIDENCIAL"…): aqui só se arruma
   o espaço e a caixa da primeira letra. Quem monta o painel ajusta o resto na tabela. */
export function amostraDoTerreno(t: LinhaTerreno): Amostra {
  const tipo = (t.tipo_terreno ?? "").trim().replace(/\s+/g, " ");
  return {
    id: t.id,
    nome: (t.nome ?? "").trim() || "Sem nome",
    tipo: tipo ? tipo[0].toUpperCase() + tipo.slice(1) : "",
    preco: numero(t.preco) ?? 0,
    tamanhoM2: numero(t.tamanho_m2) ?? 0,
    condicoes: (t.condicoes_pagamento ?? "").trim(),
    lat: numero(t.latitude),
    lng: numero(t.longitude),
  };
}

/* A proposta e a gleba a que o painel pertence. */
export interface OrigemPerdigueiro {
  propostaId: string;
  tipo: string;                       // compra | parceria | mista
  dataProposta: string;               // AAAA-MM-DD
  percentualProposto: number | null;  // em pontos percentuais (20 = 20%)
  glebaApelido: string;
  glebaNumero: number | null;
  proprietario: string;
  cidade: string;
  tamanhoM2: number | null;
  loteMinimoM2: number | null;
  poligono: unknown;                  // GeoJSON da gleba (Polygon, Point, LineString ou FeatureCollection)
  responsavel: string;                // nome de quem cadastrou a proposta (user_profiles), ou vazio
}

/* Centro aproximado de um GeoJSON: média de todas as coordenadas [longitude, latitude] encontradas. */
export function centroDoGeoJson(g: unknown): { lat: number; lng: number } | null {
  let sLat = 0, sLng = 0, n = 0;
  const andar = (x: unknown) => {
    if (Array.isArray(x)) {
      if (x.length >= 2 && typeof x[0] === "number" && typeof x[1] === "number") { sLng += x[0]; sLat += x[1]; n++; }
      else x.forEach(andar);
    } else if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      for (const k of ["coordinates", "geometry", "geometries", "features"]) if (k in o) andar(o[k]);
    }
  };
  andar(g);
  if (!n) return null;
  const lat = sLat / n, lng = sLng / n;
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 } : null;
}

/* Campos do painel que vêm da proposta e da gleba: proprietário, cidade, área, localização, taxa de permuta e data. */
export function camposDoPerdigueiro(o: OrigemPerdigueiro): Pick<Proposta, "proprietario" | "cidade" | "gleba" | "lat" | "lng" | "permutaPct" | "areaGlebaM2" | "dataProposta"> {
  // O responsável não entra aqui: "buscar de novo" não deve trocar quem assina uma proposta já montada.
  const centro = centroDoGeoJson(o.poligono);
  return {
    proprietario: o.proprietario.trim(),
    cidade: o.cidade.trim(),
    gleba: [o.glebaNumero !== null ? `Gleba ${o.glebaNumero}` : "", o.glebaApelido.trim()].filter(Boolean).join(" · "),
    lat: centro?.lat ?? null,
    lng: centro?.lng ?? null,
    permutaPct: o.percentualProposto !== null && o.percentualProposto > 0 ? o.percentualProposto / 100 : 0,
    areaGlebaM2: o.tamanhoM2 !== null && o.tamanhoM2 > 0 ? o.tamanhoM2 : 0,
    dataProposta: o.dataProposta,
  };
}

/* Painel novo de uma proposta: os padrões da carta-proposta, com os campos acima já preenchidos.
   O id do painel é o id da proposta. Quem assina começa sendo quem cadastrou a proposta. A validade começa em 30 dias
   (a contar de hoje ou da data da proposta, o que for maior). `ocultasPadrao`: os blocos ocultos no padrão da Young.
   Com `copiarDe` (outro painel da mesma gleba), os parâmetros vêm dele; o que é da proposta (data, permuta, nome,
   código, validade) é sempre novo, para o proprietário distinguir uma proposta da outra. */
export function painelInicial(o: OrigemPerdigueiro, ocultasPadrao?: string[], copiarDe?: Proposta): Proposta {
  const base = propostaNova();
  const d = new Date(o.dataProposta + "T12:00:00");
  d.setDate(d.getDate() + 30);
  const pelaProposta = d.toISOString().slice(0, 10);
  const doPerdigueiro = camposDoPerdigueiro(o);
  const novo: Proposta = {
    ...base,
    ...(copiarDe ? structuredClone(copiarDe) : {}),
    ...doPerdigueiro,
    esquema: base.esquema,
    id: o.propostaId,
    slug: base.slug,
    nome: nomeDaProposta(o.dataProposta),
    ficticia: false,
    criadaEm: base.criadaEm,
    atualizadaEm: base.atualizadaEm,
    validade: base.validade > pelaProposta ? base.validade : pelaProposta,
    ocultas: copiarDe ? [...copiarDe.ocultas] : ocultasPadrao ? [...ocultasPadrao] : base.ocultas,
    responsavel: { ...(copiarDe?.responsavel ?? base.responsavel), nome: o.responsavel.trim() || copiarDe?.responsavel.nome || "" },
  };
  // Se a proposta nova não trouxe permuta ou área, valem as do painel copiado.
  if (copiarDe && !(doPerdigueiro.permutaPct > 0)) novo.permutaPct = copiarDe.permutaPct;
  if (copiarDe && !(doPerdigueiro.areaGlebaM2 > 0)) novo.areaGlebaM2 = copiarDe.areaGlebaM2;
  return novo;
}
