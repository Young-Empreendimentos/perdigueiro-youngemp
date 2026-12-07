import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Calculator, Copy, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { DadosDoMercado } from "@/components/viabilidade/AbaMercado";
import { ViabilidadeEditor, type ViabilidadeEmEdicao } from "@/components/viabilidade/ViabilidadeEditor";
import { CHAVE_VIABILIDADES, chaveDaGleba, useReferencias } from "@/hooks/useViabilidade";
import {
  buscarGleba, buscarViabilidade, carregarTerrenos, desvincularPesquisa, duplicarViabilidade, excluirViabilidade, listarPesquisas, listarVinculos,
  marcarPrincipal, salvarViabilidade, vincularPesquisa,
} from "@/viabilidade/dados";
import type { Terreno } from "@/viabilidade/mercado";

const ESPERA_MS = 800; // pausa na digitação antes de gravar
type Gravacao = "parado" | "gravando" | "gravado" | "erro";

/**
 * Uma viabilidade de uma gleba: nome, premissas, cenários, pesquisas de mercado vinculadas e resultado.
 * Grava sozinha depois de uma pausa na digitação. Marcar como principal, duplicar e excluir ficam no cabeçalho.
 */
export default function ViabilidadeDetalhe() {
  const { id } = useParams<{ id: string }>();
  // Outra viabilidade (depois de duplicar, por exemplo) = outra tela: nada do que estava em edição passa de uma para a outra.
  return <Detalhe key={id} id={id} />;
}

function Detalhe({ id }: { id: string | undefined }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: referencias } = useReferencias();

  const consulta = useQuery({
    queryKey: ["viabilidade", id],
    enabled: !!id,
    // Não reler ao voltar o foco da aba: reescreveria o que a pessoa está digitando.
    refetchOnWindowFocus: false,
    staleTime: Infinity,
    gcTime: 0,
    queryFn: async () => {
      const v = await buscarViabilidade(id!);
      if (!v) return null;
      const [gleba, vinculos] = await Promise.all([buscarGleba(v.glebaId), listarVinculos(v.id)]);
      return { v, gleba, vinculos };
    },
  });
  const pesquisas = useQuery({ queryKey: ["viabilidade-pesquisas"], queryFn: listarPesquisas, staleTime: 5 * 60 * 1000 });

  const [nome, setNome] = useState("");
  const [edicao, setEdicao] = useState<ViabilidadeEmEdicao | null>(null);
  const [principal, setPrincipal] = useState(false);
  const [vinculadas, setVinculadas] = useState<string[]>([]);
  const [abertas, setAbertas] = useState<string[]>([]);
  const [gravacao, setGravacao] = useState<Gravacao>("parado");
  const [ocupado, setOcupado] = useState(false);
  const pendente = useRef<{ timer: number; gravar: () => Promise<void> } | null>(null);
  const excluida = useRef(false);

  useEffect(() => {
    if (!consulta.data) return;
    setNome(consulta.data.v.nome);
    setEdicao({ premissas: consulta.data.v.premissas, checklist: consulta.data.v.checklist });
    setPrincipal(consulta.data.v.principal);
    setVinculadas(consulta.data.vinculos);
  }, [consulta.data]);

  const glebaId = consulta.data?.v.glebaId ?? "";
  const atualizarListas = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: CHAVE_VIABILIDADES });
    if (glebaId) queryClient.invalidateQueries({ queryKey: chaveDaGleba(glebaId) });
  }, [queryClient, glebaId]);

  // Grava depois de uma pausa na digitação. Nome em branco não é gravado (o banco recusa): fica o último nome válido.
  function agendar(novoNome: string, nova: ViabilidadeEmEdicao) {
    if (!id) return;
    if (pendente.current) window.clearTimeout(pendente.current.timer);
    setGravacao("gravando");
    const gravar = async () => {
      pendente.current = null;
      if (excluida.current) return;
      try {
        await salvarViabilidade(id, { nome: novoNome.trim() || consulta.data?.v.nome || "Viabilidade", premissas: nova.premissas, checklist: nova.checklist });
        if (!pendente.current) setGravacao("gravado");
      } catch (e) {
        setGravacao("erro");
        toast.error("A última alteração não foi gravada: " + (e as Error).message);
      }
    };
    pendente.current = { timer: window.setTimeout(gravar, ESPERA_MS), gravar };
  }
  async function gravarJa() {
    const p = pendente.current;
    if (p) { window.clearTimeout(p.timer); await p.gravar(); }
  }
  // Ao sair da tela: grava o que estiver esperando e manda reler as listas (página Viabilidades e detalhe da gleba).
  const aoSair = useRef(atualizarListas);
  aoSair.current = atualizarListas;
  useEffect(() => () => {
    const p = pendente.current;
    if (p) { window.clearTimeout(p.timer); void p.gravar().finally(() => aoSair.current()); } else aoSair.current();
  }, []);
  useEffect(() => {
    const avisar = (e: BeforeUnloadEvent) => { if (pendente.current) e.preventDefault(); };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, []);

  // Terrenos: das pesquisas vinculadas (para o resumo) e das que a pessoa abriu para ver.
  const idsDeTerrenos = useMemo(() => [...new Set([...vinculadas, ...abertas])], [vinculadas, abertas]);
  const consultasDeTerrenos = useQueries({
    queries: idsDeTerrenos.map((pesquisaId) => ({ queryKey: ["viabilidade-terrenos", pesquisaId], queryFn: () => carregarTerrenos(pesquisaId), staleTime: 5 * 60 * 1000 })),
  });
  const terrenos = useMemo(() => {
    const out: Record<string, Terreno[] | undefined> = {};
    idsDeTerrenos.forEach((pesquisaId, i) => { out[pesquisaId] = consultasDeTerrenos[i]?.data; });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsDeTerrenos, consultasDeTerrenos.map((c) => c.dataUpdatedAt).join()]);

  const gleba = consulta.data?.gleba ?? null;
  const mercado: DadosDoMercado = {
    cidadeId: gleba?.cidadeId ?? null,
    cidade: gleba?.cidade ?? "",
    pesquisas: pesquisas.data ?? null,
    vinculadas,
    terrenos,
    pedirTerrenos: (pesquisaId) => setAbertas((a) => (a.includes(pesquisaId) ? a : [...a, pesquisaId])),
    vincular: async (pesquisaId) => { await vincularPesquisa(id!, pesquisaId); setVinculadas((v) => (v.includes(pesquisaId) ? v : [...v, pesquisaId])); },
    desvincular: async (pesquisaId) => { await desvincularPesquisa(id!, pesquisaId); setVinculadas((v) => v.filter((x) => x !== pesquisaId)); },
  };

  async function alternarPrincipal() {
    if (!id) return;
    setOcupado(true);
    try {
      await marcarPrincipal(id, !principal);
      setPrincipal(!principal);
      atualizarListas();
      toast.success(!principal ? "Esta é agora a viabilidade principal da gleba: é a que aparece no detalhe dela." : "Esta viabilidade deixou de ser a principal. A gleba ficou sem viabilidade principal.");
    } catch (e) {
      toast.error("Não foi possível alterar a principal: " + (e as Error).message);
    }
    setOcupado(false);
  }
  async function duplicar() {
    if (!consulta.data || !edicao) return;
    setOcupado(true);
    try {
      await gravarJa();
      const copia = await duplicarViabilidade({ ...consulta.data.v, premissas: edicao.premissas, checklist: edicao.checklist }, `${nome.trim() || consulta.data.v.nome} (cópia)`.slice(0, 120));
      atualizarListas();
      toast.success("Cópia criada, com as mesmas premissas e pesquisas vinculadas. Você está na cópia.");
      navigate(`/viabilidades/${copia.id}`);
    } catch (e) {
      toast.error("Não foi possível duplicar: " + (e as Error).message);
    }
    setOcupado(false);
  }
  async function excluir() {
    if (!id) return;
    if (pendente.current) { window.clearTimeout(pendente.current.timer); pendente.current = null; }
    try {
      await excluirViabilidade(id);
      excluida.current = true;
      atualizarListas();
      toast.success("Viabilidade excluída. A gleba e as pesquisas de mercado continuam como estavam.");
      navigate("/viabilidades");
    } catch (e) {
      toast.error("Não foi possível excluir: " + (e as Error).message);
    }
  }

  const titulo = gleba ? [gleba.numero !== null ? `Gleba ${gleba.numero}` : "", gleba.apelido, gleba.cidade].filter(Boolean).join(" · ") : "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/viabilidades"><ArrowLeft className="mr-1 h-4 w-4" />Viabilidades</Link>
          </Button>
          <Calculator className="h-6 w-6 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            {edicao ? (
              <Input
                value={nome} maxLength={120} aria-label="Nome da viabilidade" aria-invalid={!nome.trim()}
                className="h-9 max-w-xl text-lg font-semibold"
                onChange={(e) => { setNome(e.target.value); agendar(e.target.value, edicao); }}
              />
            ) : <h1 className="text-2xl font-bold">Viabilidade</h1>}
            {titulo && <p className="truncate text-sm text-muted-foreground">{titulo}</p>}
          </div>
        </div>
        {edicao && (
          <div className="flex flex-wrap items-center gap-2">
            <span className={"text-sm " + (gravacao === "erro" ? "font-semibold text-destructive" : "text-muted-foreground")} role="status">
              {!nome.trim() ? "Informe um nome" : gravacao === "gravando" ? "Gravando…" : gravacao === "gravado" ? "Alterações gravadas" : gravacao === "erro" ? "Não gravou" : ""}
            </span>
            <Button variant={principal ? "default" : "outline"} size="sm" disabled={ocupado} aria-pressed={principal} onClick={alternarPrincipal}
              title={principal ? "É a viabilidade que aparece no detalhe da gleba. Clique para desmarcar." : "Marcar como a viabilidade que aparece no detalhe da gleba. A que for a principal hoje é desmarcada."}>
              <Star className={"mr-1 h-4 w-4 " + (principal ? "fill-current" : "")} />{principal ? "Principal da gleba" : "Marcar como principal"}
            </Button>
            <Button variant="outline" size="sm" disabled={ocupado} onClick={duplicar}><Copy className="mr-1 h-4 w-4" />Duplicar</Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive"><Trash2 className="mr-1 h-4 w-4" />Excluir</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir esta viabilidade?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Apaga as premissas, as respostas dos critérios e os vínculos com pesquisas de mercado de “{nome.trim() || "sem nome"}”. A gleba e as pesquisas não mudam.
                    {principal && " Ela é a principal: a gleba fica sem viabilidade principal até outra ser marcada."} Não dá para desfazer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={excluir}>Excluir viabilidade</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {consulta.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : consulta.isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar a viabilidade: {(consulta.error as Error).message}</p>
      ) : !consulta.data || !edicao ? (
        <p className="text-sm text-muted-foreground">Viabilidade não encontrada. Pode ter sido excluída.</p>
      ) : (
        <ViabilidadeEditor
          valor={edicao}
          onChange={(nova) => { setEdicao(nova); agendar(nome, nova); }}
          referencias={referencias ?? null}
          mercado={mercado}
        />
      )}
    </div>
  );
}
