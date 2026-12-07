/* Aba Mercado da viabilidade: as pesquisas de mercado vinculadas, o resumo do preço por m² dos terrenos delas e a
   lista de pesquisas para vincular (as da cidade da gleba; a busca alcança as outras cidades).
   A mediana é referência: o botão só preenche o preço por m², que continua editável na aba Premissas. */
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Link2, Link2Off, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Bloco, Marcar } from "@/components/painel-proprietario/campos";
import { resolver } from "@/painel-proprietario/motor/motor";
import type { Premissas } from "@/painel-proprietario/motor/tipos";
import type { PesquisaDaLista } from "@/viabilidade/dados";
import { dataBr, inteiro, reais, reaisCentavos } from "@/viabilidade/formato";
import { chaveDoTipo, precoPorM2, resumirMercado, tiposDosTerrenos, type Terreno } from "@/viabilidade/mercado";

export interface DadosDoMercado {
  cidadeId: string | null;                     // cidade da gleba
  cidade: string;
  pesquisas: PesquisaDaLista[] | null;         // todas as pesquisas de mercado; nulo = carregando
  vinculadas: string[];                        // ids das pesquisas vinculadas a esta viabilidade
  terrenos: Record<string, Terreno[] | undefined>; // terrenos já carregados, por pesquisa
  pedirTerrenos: (pesquisaId: string) => void; // carrega os terrenos de uma pesquisa (para ver antes de vincular)
  vincular: (pesquisaId: string) => Promise<void>;
  desvincular: (pesquisaId: string) => Promise<void>;
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function AbaMercado({ p, set, m }: { p: Premissas; set: (fn: (p: Premissas) => void) => void; m: DadosDoMercado }) {
  const [busca, setBusca] = useState("");
  const [abertas, setAbertas] = useState<string[]>([]);
  const [tipos, setTipos] = useState<string[] | null>(null); // chaves dos tipos marcados; nulo = todos
  const [ocupada, setOcupada] = useState<string | null>(null);

  const vinculadas = useMemo(() => new Set(m.vinculadas), [m.vinculadas]);
  const carregando = m.vinculadas.some((id) => !m.terrenos[id]);
  const terrenos = useMemo(() => m.vinculadas.flatMap((id) => m.terrenos[id] ?? []), [m.vinculadas, m.terrenos]);
  const tiposPresentes = useMemo(() => tiposDosTerrenos(terrenos), [terrenos]);
  // Tipo marcado que deixou de existir (pesquisa desvinculada) não conta.
  const marcados = tipos ? new Set(tipos.filter((t) => tiposPresentes.some((x) => x.chave === t))) : null;
  const filtro = marcados && marcados.size < tiposPresentes.length ? marcados : null;
  const resumo = resumirMercado(terrenos, filtro);
  const b = resolver(p);

  const lista = useMemo(() => {
    const todas = m.pesquisas ?? [];
    const q = semAcento(busca.trim());
    if (q) return todas.filter((x) => semAcento(x.nome + " " + x.cidade).includes(q));
    return todas.filter((x) => (m.cidadeId && x.cidadeId === m.cidadeId) || vinculadas.has(x.id));
  }, [m.pesquisas, m.cidadeId, busca, vinculadas]);

  async function alternar(id: string) {
    setOcupada(id);
    try {
      if (vinculadas.has(id)) await m.desvincular(id); else await m.vincular(id);
    } catch (e) {
      toast.error("Não foi possível alterar o vínculo: " + (e as Error).message);
    }
    setOcupada(null);
  }
  function abrir(id: string) {
    if (abertas.includes(id)) { setAbertas(abertas.filter((x) => x !== id)); return; }
    m.pedirTerrenos(id);
    setAbertas([...abertas, id]);
  }
  function usarMediana() {
    if (resumo.medianaM2 === null) return;
    const v = Math.round(resumo.medianaM2 * 100) / 100;
    set((q) => { q.precoModo = "m2"; q.precoM2 = v; });
    toast.success(`Preço de venda: ${reaisCentavos(v)} por m². Continua editável na aba Premissas.`);
  }
  const alternarTipo = (chave: string, marcar: boolean) => {
    const atual = marcados ?? new Set(tiposPresentes.map((t) => t.chave));
    if (marcar) atual.add(chave); else atual.delete(chave);
    setTipos(atual.size === tiposPresentes.length ? null : [...atual]);
  };

  return (
    <div className="space-y-4">
      <Bloco
        titulo="Preço por m² nas pesquisas vinculadas"
        nota="Referência para o preço de venda. São preços pedidos nos terrenos pesquisados; quem decide o preço da viabilidade é você."
      >
        {!m.vinculadas.length ? (
          <p className="text-sm text-muted-foreground">Nenhuma pesquisa de mercado vinculada. Vincule abaixo as que servem de referência para esta viabilidade.</p>
        ) : carregando ? (
          <p className="text-sm text-muted-foreground">Carregando os terrenos das pesquisas vinculadas…</p>
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Numero rotulo="Terrenos" valor={inteiro(resumo.terrenos)} nota={resumo.comPreco < resumo.terrenos ? `${inteiro(resumo.comPreco)} com preço e tamanho; só estes entram na conta` : `em ${inteiro(m.vinculadas.length)} ${m.vinculadas.length === 1 ? "pesquisa" : "pesquisas"}`} />
              <Numero rotulo="Mediana do preço por m²" valor={resumo.medianaM2 === null ? "—" : reaisCentavos(resumo.medianaM2)} destaque />
              <Numero rotulo="Faixa do preço por m²" valor={resumo.minM2 === null ? "—" : `${reaisCentavos(resumo.minM2)} a ${reaisCentavos(resumo.maxM2!)}`} />
              <Numero rotulo="Tamanho mediano do terreno" valor={resumo.tamanhoMediano === null ? "—" : inteiro(resumo.tamanhoMediano) + " m²"} nota={resumo.precoMediano === null ? undefined : "preço mediano: " + reais(resumo.precoMediano)} />
            </dl>
            {tiposPresentes.length > 1 && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Tipos de terreno considerados</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {tiposPresentes.map((t) => (
                    <Marcar key={t.chave} marcado={!marcados || marcados.has(t.chave)} onChange={(v) => alternarTipo(t.chave, v)}>
                      {t.nome} <span className="text-muted-foreground">({inteiro(t.terrenos)})</span>
                    </Marcar>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">O tipo é como foi digitado em cada pesquisa. Grafias diferentes do mesmo tipo aparecem separadas: para juntar, corrija na pesquisa.</p>
              </fieldset>
            )}
            <div className="flex flex-wrap items-center gap-3 border-t pt-4">
              <Button type="button" variant="outline" size="sm" disabled={resumo.medianaM2 === null} onClick={usarMediana}>Usar a mediana como preço de venda por m²</Button>
              <p className="text-sm text-muted-foreground">
                Preço da viabilidade hoje: {b.precoM2 > 0 ? reaisCentavos(b.precoM2) + " por m²" : "não definido"}
                {p.precoModo === "lote" && b.precoLote > 0 ? ` (${reais(b.precoLote)} por lote)` : ""}.
                {" "}O botão troca o preço para “valor por m²”.
                {p.produtoModo === "quadro" && !(p.areaVendavel > 0) && " Informe a área vendável na aba Premissas para o preço por m² valer."}
              </p>
            </div>
          </>
        )}
      </Bloco>

      <Bloco
        titulo={busca.trim() ? "Pesquisas de mercado encontradas" : m.cidade ? `Pesquisas de mercado de ${m.cidade}` : "Pesquisas de mercado"}
        nota={busca.trim() ? "Busca em todas as cidades." : "As da cidade da gleba e as já vinculadas. Use a busca para achar pesquisas de outras cidades."}
        acoes={
          <div className="relative w-64 max-w-full">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou cidade" aria-label="Buscar pesquisa de mercado por nome ou cidade" className="pl-8" />
          </div>
        }
      >
        {m.pesquisas === null ? (
          <p className="text-sm text-muted-foreground">Carregando as pesquisas…</p>
        ) : !lista.length ? (
          <p className="text-sm text-muted-foreground">
            {busca.trim() ? "Nenhuma pesquisa com esse nome ou cidade." : m.cidade ? `Não há pesquisa de mercado cadastrada para ${m.cidade}. Busque acima pesquisas de outras cidades, ou cadastre uma em Pesq. Mercado.` : "A gleba não tem cidade. Busque acima a pesquisa pelo nome."}
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {lista.map((x) => {
              const vinc = vinculadas.has(x.id);
              const aberta = abertas.includes(x.id);
              const ts = m.terrenos[x.id];
              const r = ts ? resumirMercado(ts) : null;
              return (
                <li key={x.id}>
                  <div className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded" aria-expanded={aberta} onClick={() => abrir(x.id)}>
                      {aberta ? <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /> : <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{x.nome || "Pesquisa sem nome"}</span>
                        <span className="block text-xs text-muted-foreground">
                          {[x.cidade, dataBr(x.data ? x.data + "T12:00:00" : ""), r ? `${inteiro(r.terrenos)} ${r.terrenos === 1 ? "terreno" : "terrenos"}` : "", r?.medianaM2 != null ? "mediana " + reaisCentavos(r.medianaM2) + "/m²" : ""].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </button>
                    {vinc && <Badge variant="secondary">Vinculada</Badge>}
                    <Button type="button" size="sm" variant={vinc ? "ghost" : "outline"} disabled={ocupada === x.id} onClick={() => alternar(x.id)}>
                      {vinc ? <><Link2Off className="mr-1 h-4 w-4" />Desvincular</> : <><Link2 className="mr-1 h-4 w-4" />Vincular</>}
                    </Button>
                  </div>
                  {aberta && (
                    <div className="border-t bg-muted/20 px-3 py-2">
                      {!ts ? <p className="text-sm text-muted-foreground">Carregando os terrenos…</p>
                        : !ts.length ? <p className="text-sm text-muted-foreground">Esta pesquisa não tem terrenos cadastrados.</p>
                        : <TabelaDeTerrenos terrenos={ts} filtro={vinc ? filtro : null} />}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Bloco>
    </div>
  );
}

const Numero = ({ rotulo, valor, nota, destaque }: { rotulo: string; valor: string; nota?: string; destaque?: boolean }) => (
  <div className={"rounded-md border p-3 " + (destaque ? "border-primary/40 bg-primary/5" : "")}>
    <dt className="text-xs text-muted-foreground">{rotulo}</dt>
    <dd className="text-lg font-semibold tabular-nums">{valor}</dd>
    {nota && <dd className="text-xs text-muted-foreground">{nota}</dd>}
  </div>
);

/* Terrenos de uma pesquisa. Com filtro de tipo ativo, os que ficaram de fora do resumo aparecem esmaecidos. */
function TabelaDeTerrenos({ terrenos, filtro }: { terrenos: Terreno[]; filtro: ReadonlySet<string> | null }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Terreno</TableHead><TableHead>Tipo</TableHead><TableHead className="text-right">Tamanho</TableHead>
            <TableHead className="text-right">Preço</TableHead><TableHead className="text-right">Preço por m²</TableHead><TableHead>Condições</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {terrenos.map((t) => {
            const m2 = precoPorM2(t);
            const fora = !!filtro && !filtro.has(chaveDoTipo(t.tipo));
            return (
              <TableRow key={t.id} className={fora ? "opacity-50" : ""}>
                <TableCell>{t.nome}{fora && <span className="sr-only"> (fora do resumo: tipo desmarcado)</span>}</TableCell>
                <TableCell>{t.tipo || "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{t.tamanhoM2 > 0 ? inteiro(t.tamanhoM2) + " m²" : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{t.preco > 0 ? reais(t.preco) : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{m2 === null ? "—" : reaisCentavos(m2)}</TableCell>
                <TableCell className="max-w-64 text-xs text-muted-foreground">{t.condicoes || "—"}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
