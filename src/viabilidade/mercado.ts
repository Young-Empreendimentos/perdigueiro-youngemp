/* Resumo dos terrenos das pesquisas de mercado vinculadas a uma viabilidade: quantidade, mediana e faixa do preço
   por m². Serve de referência ao preço de venda; quem decide o preço é quem monta a viabilidade.
   Só funções puras (sem banco), para serem testadas. */

export interface Terreno {
  id: string;
  pesquisaId: string;
  nome: string;
  tipo: string;       // como foi digitado na pesquisa (texto livre)
  preco: number;      // R$; 0 = não informado
  tamanhoM2: number;  // m²; 0 = não informado
  condicoes: string;
}

/* O tipo do terreno é texto livre na pesquisa ("Residencial", "Residencial ", "rESIDENCIAL", "Residencial Cond.",
   "Residencial condominio", "Residencial / Comercial"…). Para o filtro, juntam-se as grafias que só diferem em
   maiúsculas, acentos, espaços, ponto final e na abreviação de condomínio. Erro de digitação ("Residecial") continua
   sendo outro tipo: corrige-se na pesquisa. */
export function chaveDoTipo(tipo: string | null | undefined): string {
  return (tipo ?? "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s*\/\s*/g, "/")
    .replace(/\bcondominio\b|\bcond\b\.?/g, "cond.")
    .replace(/\s+/g, " ")
    .trim();
}

/* Preço por m² do terreno; nulo quando falta preço ou tamanho. */
export const precoPorM2 = (t: Pick<Terreno, "preco" | "tamanhoM2">): number | null =>
  t.preco > 0 && t.tamanhoM2 > 0 ? t.preco / t.tamanhoM2 : null;

export function mediana(v: number[]): number | null {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export interface TipoDeTerreno { chave: string; nome: string; terrenos: number }
export const SEM_TIPO = "Sem tipo informado";

/* Os tipos presentes, do mais frequente para o menos. O nome mostrado é a grafia mais usada do grupo. */
export function tiposDosTerrenos(terrenos: Terreno[]): TipoDeTerreno[] {
  const grupos = new Map<string, Map<string, number>>();
  for (const t of terrenos) {
    const chave = chaveDoTipo(t.tipo);
    const grafia = t.tipo.trim().replace(/\s+/g, " ");
    const g = grupos.get(chave) ?? new Map<string, number>();
    g.set(grafia, (g.get(grafia) ?? 0) + 1);
    grupos.set(chave, g);
  }
  return [...grupos.entries()]
    .map(([chave, grafias]) => {
      const ordenadas = [...grafias.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"));
      return { chave, nome: chave ? ordenadas[0][0] : SEM_TIPO, terrenos: ordenadas.reduce((a, x) => a + x[1], 0) };
    })
    .sort((a, b) => b.terrenos - a.terrenos || a.nome.localeCompare(b.nome, "pt-BR"));
}

/* Terrenos dos tipos escolhidos. `tipos` nulo = todos. */
export function filtrarPorTipo(terrenos: Terreno[], tipos: ReadonlySet<string> | null): Terreno[] {
  return tipos ? terrenos.filter((t) => tipos.has(chaveDoTipo(t.tipo))) : terrenos;
}

export interface ResumoMercado {
  terrenos: number;                // terrenos considerados (depois do filtro de tipo)
  comPreco: number;                // os que têm preço e tamanho: só estes entram nas contas
  medianaM2: number | null;        // mediana do preço por m²
  minM2: number | null;
  maxM2: number | null;
  tamanhoMediano: number | null;   // m², dos terrenos com tamanho
  precoMediano: number | null;     // R$ por terreno, dos terrenos com preço
}

export function resumirMercado(terrenos: Terreno[], tipos: ReadonlySet<string> | null = null): ResumoMercado {
  const lista = filtrarPorTipo(terrenos, tipos);
  const m2 = lista.map(precoPorM2).filter((x): x is number => x !== null);
  return {
    terrenos: lista.length,
    comPreco: m2.length,
    medianaM2: mediana(m2),
    minM2: m2.length ? Math.min(...m2) : null,
    maxM2: m2.length ? Math.max(...m2) : null,
    tamanhoMediano: mediana(lista.filter((t) => t.tamanhoM2 > 0).map((t) => t.tamanhoM2)),
    precoMediano: mediana(lista.filter((t) => t.preco > 0).map((t) => t.preco)),
  };
}
