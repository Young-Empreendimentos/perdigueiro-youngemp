import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, FilePlus2, PanelsTopLeft, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PainelEditor } from "@/components/painel-proprietario/PainelEditor";
import { useAuth } from "@/contexts/AuthContext";
import {
  buscarInstitucional, buscarOrigem, buscarPaineisDaGleba, buscarPainel, buscarPublicacao, excluirPainel, publicar, reabrir, salvarPainel, tirarDoAr,
  type InfoPublicacao, type PainelDaGleba,
} from "@/painel-proprietario/dados/banco";
import { codigoDaProposta, dataBr, hectares } from "@/painel-proprietario/formato";
import { listarDaGleba } from "@/viabilidade/dados";
import { painelInicial, type OrigemPerdigueiro } from "@/painel-proprietario/origem";
import { montarPacote } from "@/painel-proprietario/proposta/pacote";
import type { Institucional, Proposta } from "@/painel-proprietario/proposta/tipos";
import { temPainelProprietario } from "@/painel-proprietario/rotas";

const ESPERA_MS = 800; // pausa na digitação antes de gravar
type Gravacao = "parado" | "gravando" | "gravado" | "erro";

/**
 * Painel do proprietário de uma proposta de parceria ou mista: os parâmetros que geram a página enviada ao dono da
 * gleba (link com senha), a prévia, a publicação e o registro de quando ele abriu. Um painel por proposta.
 * Publicar fecha o painel: ver PainelEditor.
 */
export default function PainelProprietario() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();

  const consulta = useQuery({
    queryKey: ["painel-proprietario-editor", id],
    enabled: !!id,
    // Não reler ao voltar o foco da aba: reescreveria o que a pessoa está digitando.
    refetchOnWindowFocus: false,
    staleTime: Infinity,
    gcTime: 0,
    queryFn: async () => {
      const [origem, gravado, institucional] = await Promise.all([buscarOrigem(id!), buscarPainel(id!), buscarInstitucional()]);
      // Sem painel ainda: os painéis das outras propostas da mesma gleba, para oferecer a cópia dos parâmetros.
      const outros = !gravado && origem?.glebaId ? await buscarPaineisDaGleba(origem.glebaId, id!) : [];
      // Viabilidades da gleba, para a ação "Trazer premissas". Se a leitura falhar, o painel abre sem a ação.
      const viabilidades = origem?.glebaId ? await listarDaGleba(origem.glebaId).catch(() => []) : [];
      return { origem, gravado, institucional, outros, viabilidades, publicacao: gravado ? await buscarPublicacao(id!) : null };
    },
  });

  const [painel, setPainel] = useState<Proposta | null>(null);
  const [fechadoEm, setFechadoEm] = useState<string | null>(null);
  const [publicacao, setPublicacao] = useState<InfoPublicacao | null>(null);
  const [gravacao, setGravacao] = useState<Gravacao>("parado");
  const pendentes = useRef(new Map<string, { timer: number; gravar: () => Promise<void> }>());

  useEffect(() => {
    if (!consulta.data) return;
    setPainel(consulta.data.gravado?.painel ?? null);
    setFechadoEm(consulta.data.gravado?.fechadoEm ?? null);
    setPublicacao(consulta.data.publicacao);
  }, [consulta.data]);

  // Grava depois de uma pausa na digitação.
  function agendar(chave: string, gravar: () => Promise<void>) {
    const anterior = pendentes.current.get(chave);
    if (anterior) window.clearTimeout(anterior.timer);
    setGravacao("gravando");
    const executar = async () => {
      pendentes.current.delete(chave);
      try {
        await gravar();
        if (!pendentes.current.size) setGravacao("gravado");
      } catch (e) {
        setGravacao("erro");
        toast.error("A última alteração não foi gravada: " + (e as Error).message);
      }
    };
    pendentes.current.set(chave, { timer: window.setTimeout(executar, ESPERA_MS), gravar: executar });
  }
  async function gravarJa() {
    for (const p of [...pendentes.current.values()]) { window.clearTimeout(p.timer); await p.gravar(); }
  }
  // Ao sair da tela: grava o que estiver esperando e manda reler a situação mostrada na proposta.
  useEffect(() => () => {
    for (const p of pendentes.current.values()) { window.clearTimeout(p.timer); void p.gravar(); }
    queryClient.invalidateQueries({ queryKey: ["painel-proprietario", id] });
  }, [id, queryClient]);
  useEffect(() => {
    const avisar = (e: BeforeUnloadEvent) => { if (pendentes.current.size) e.preventDefault(); };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, []);

  const origem = consulta.data?.origem ?? null;
  const institucional: Institucional | null = consulta.data?.institucional ?? null;
  const titulo = origem ? [origem.glebaNumero !== null ? `Gleba ${origem.glebaNumero}` : "", origem.glebaApelido, origem.cidade].filter(Boolean).join(" · ") : "";

  async function criar(copiarDe?: Proposta) {
    if (!origem || !institucional) return;
    const novo = painelInicial(origem, institucional.ocultas, copiarDe);
    try {
      await salvarPainel(novo);
      setPainel(novo);
      setFechadoEm(null);
      toast.success(copiarDe ? `Painel criado com os parâmetros da "${copiarDe.nome}". Esta é a "${novo.nome}", com código novo.` : "Painel criado com os dados da proposta e da gleba.");
    } catch (e) {
      toast.error("Não foi possível criar o painel: " + (e as Error).message);
    }
  }
  async function excluir() {
    if (!id) return;
    const pend = pendentes.current.get("painel");
    if (pend) { window.clearTimeout(pend.timer); pendentes.current.delete("painel"); }
    try {
      await excluirPainel(id);
      setPainel(null);
      setFechadoEm(null);
      setPublicacao(null);
      setGravacao("parado");
      toast.success("Painel excluído. A proposta continua como estava.");
    } catch (e) {
      toast.error("Não foi possível excluir o painel: " + (e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/propostas"><ArrowLeft className="mr-1 h-4 w-4" />Propostas</Link>
          </Button>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold"><PanelsTopLeft className="h-6 w-6 text-primary" />Painel do proprietário</h1>
            {titulo && <p className="truncate text-sm text-muted-foreground">{titulo}</p>}
          </div>
        </div>
        {isAdmin && !painel && (
          <Button variant="outline" size="sm" asChild><Link to="/propostas/painel-padrao"><Settings2 className="mr-1 h-4 w-4" />Padrão do painel</Link></Button>
        )}
        {painel && (
          <div className="flex items-center gap-3">
            {isAdmin && <Button variant="outline" size="sm" asChild><Link to="/propostas/painel-padrao"><Settings2 className="mr-1 h-4 w-4" />Padrão do painel</Link></Button>}
            <span className={"text-sm " + (gravacao === "erro" ? "font-semibold text-destructive" : "text-muted-foreground")} role="status">
              {gravacao === "gravando" ? "Gravando…" : gravacao === "gravado" ? "Alterações gravadas" : gravacao === "erro" ? "Não gravou" : ""}
            </span>
            {(!fechadoEm || isAdmin) && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive"><Trash2 className="mr-1 h-4 w-4" />Excluir painel</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir o painel desta proposta?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Apaga os parâmetros, tira a página do ar e apaga o registro de aberturas. A proposta e a gleba não mudam. Não dá para desfazer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={excluir}>Excluir painel</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            )}
          </div>
        )}
      </div>

      {consulta.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : consulta.isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar o painel: {(consulta.error as Error).message}</p>
      ) : !origem ? (
        <p className="text-sm text-muted-foreground">Proposta não encontrada.</p>
      ) : !painel || !institucional ? (
        <CriarPainel origem={origem} outros={consulta.data?.outros ?? []} criar={criar} />
      ) : (
        <PainelEditor
          painel={painel}
          onChange={(n) => { if (fechadoEm) return; setPainel(n); agendar("painel", () => salvarPainel(n)); }}
          institucional={institucional}
          origem={origem}
          viabilidades={consulta.data?.viabilidades ?? []}
          publicacao={publicacao}
          fechadoEm={fechadoEm}
          admin={isAdmin}
          publicar={async (senha) => {
            await gravarJa();
            const r = await publicar(painel, montarPacote(painel, institucional), senha, !!fechadoEm);
            setPublicacao(r.info);
            setFechadoEm(r.fechadoEm);
          }}
          tirarDoAr={async () => { await tirarDoAr(painel.id); setPublicacao(null); }}
          reabrir={async () => { await reabrir(painel.id); setFechadoEm(null); }}
        />
      )}
    </div>
  );
}

/* Proposta que ainda não tem painel: mostra o que será aproveitado dela e cria. Se outra proposta da mesma gleba já
   tem painel, oferece copiar os parâmetros dele: é o caminho para refazer uma proposta já publicada. */
function CriarPainel({ origem, outros, criar }: { origem: OrigemPerdigueiro; outros: PainelDaGleba[]; criar: (copiarDe?: Proposta) => void }) {
  const vazio = (t: string) => <span className="text-muted-foreground">{t}</span>;
  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-lg">Esta proposta ainda não tem painel</CardTitle>
        <CardDescription>
          O painel gera a página que o dono da área abre com link e senha: réguas de simulação, visão de mercado e fluxo de recebimentos da permuta.
          Estes dados da proposta e da gleba já entram preenchidos:
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid grid-cols-[110px_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Gleba</dt><dd>{[origem.glebaNumero !== null ? "nº " + origem.glebaNumero : "", origem.glebaApelido].filter(Boolean).join(" · ") || vazio("sem apelido")}</dd>
          <dt className="text-muted-foreground">Proprietário</dt><dd>{origem.proprietario || vazio("não informado na gleba")}</dd>
          <dt className="text-muted-foreground">Cidade</dt><dd>{origem.cidade || vazio("não informada")}</dd>
          <dt className="text-muted-foreground">Área</dt><dd>{origem.tamanhoM2 ? hectares(origem.tamanhoM2) : vazio("não informada")}</dd>
          <dt className="text-muted-foreground">Permuta</dt><dd>{origem.percentualProposto ? origem.percentualProposto.toLocaleString("pt-BR") + "%" : vazio("sem percentual na proposta")}</dd>
          <dt className="text-muted-foreground">Data</dt><dd>{dataBr(origem.dataProposta)}</dd>
          <dt className="text-muted-foreground">Quem assina</dt><dd>{origem.responsavel || vazio("quem cadastrou a proposta não tem nome no perfil")}</dd>
        </dl>
        {temPainelProprietario(origem.tipo) ? (
          <div className="space-y-3">
            <Button onClick={() => criar()}><FilePlus2 className="mr-2 h-4 w-4" />Criar o painel desta proposta</Button>
            {outros.length > 0 && (
              <div className="space-y-2 rounded-lg border p-3">
                <p className="text-sm font-medium">Ou copiar os parâmetros de outra proposta desta gleba</p>
                <p className="text-xs text-muted-foreground">Réguas, cenários, deduções, mercado, seções e textos vêm da proposta escolhida. Nome, código, link, data, permuta e validade são novos: para o proprietário, é outra proposta.</p>
                <ul className="space-y-1">
                  {outros.map((o) => (
                    <li key={o.painel.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span>{o.painel.nome} · {dataBr(o.dataProposta)} · código {codigoDaProposta(o.painel.slug)}{o.fechadoEm ? " · publicada" : " · não publicada"}</span>
                      <Button variant="outline" size="sm" onClick={() => criar(o.painel)}><Copy className="mr-1 h-3.5 w-3.5" />Copiar desta</Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Esta é uma proposta de compra. O painel do proprietário é para propostas de parceria ou mistas (permuta).</p>
        )}
      </CardContent>
    </Card>
  );
}
