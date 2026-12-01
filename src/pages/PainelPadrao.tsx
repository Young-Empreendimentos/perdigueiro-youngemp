import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Save, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { PadraoEditor } from "@/components/painel-proprietario/PadraoEditor";
import { buscarInstitucional, salvarInstitucional } from "@/painel-proprietario/dados/banco";
import { juntarTextos } from "@/painel-proprietario/proposta/textos";
import type { Institucional } from "@/painel-proprietario/proposta/tipos";

/**
 * Padrão do painel do proprietário: o que vale para TODAS as propostas novas. Textos da página, seções exibidas ou
 * ocultas, e o conteúdo de "Quem somos" (apresentação, indicadores, selo, vendas no lançamento e empreendimentos
 * com foto aérea). Só administradores alteram (regra do banco). Proposta já publicada não muda: o que o proprietário
 * recebeu fica como estava.
 */
export default function PainelPadrao() {
  const { isAdmin } = useAuth();
  const consulta = useQuery({
    queryKey: ["painel-proprietario-padrao"],
    queryFn: buscarInstitucional,
    // Não reler ao voltar o foco da aba: reescreveria o que a pessoa está digitando.
    refetchOnWindowFocus: false, staleTime: Infinity, gcTime: 0,
  });
  const [inst, setInst] = useState<Institucional | null>(null);
  const [sujo, setSujo] = useState(false);
  const [gravando, setGravando] = useState(false);
  useEffect(() => { if (consulta.data) { setInst(consulta.data); setSujo(false); } }, [consulta.data]);
  useEffect(() => {
    const avisar = (e: BeforeUnloadEvent) => { if (sujo) e.preventDefault(); };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [sujo]);

  const mudar = (parte: Partial<Institucional>) => { if (isAdmin) { setInst((i) => (i ? { ...i, ...parte } : i)); setSujo(true); } };
  async function salvar() {
    if (!inst) return;
    setGravando(true);
    try {
      const limpo = { ...inst, textos: juntarTextos(inst.textos) };
      await salvarInstitucional(limpo);
      setInst(limpo);
      setSujo(false);
      toast.success("Padrão salvo. Vale para as propostas ainda não publicadas.");
    } catch (e) { toast.error("Não foi possível salvar: " + (e as Error).message); }
    setGravando(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="sm" asChild><Link to="/propostas"><ArrowLeft className="mr-1 h-4 w-4" />Propostas</Link></Button>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold"><Settings2 className="h-6 w-6 text-primary" />Padrão do painel do proprietário</h1>
            <p className="text-sm text-muted-foreground">Textos, seções e "Quem somos" que valem para todas as propostas.</p>
          </div>
        </div>
        {isAdmin && inst && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground" role="status">{sujo ? "Há alterações não salvas" : "Tudo salvo"}</span>
            <Button onClick={salvar} disabled={!sujo || gravando}>{gravando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Salvar o padrão</Button>
          </div>
        )}
      </div>

      {consulta.isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar o padrão: {(consulta.error as Error).message}</p>
      ) : !inst ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <>
          {!isAdmin && (
            <Alert><AlertTitle>Só leitura</AlertTitle><AlertDescription>Só administradores do Perdigueiro alteram o padrão. Em cada proposta, você pode ocultar seções e alterar textos pela aba "Prévia" do painel.</AlertDescription></Alert>
          )}
          <Alert>
            <AlertDescription>
              Textos e "Quem somos" entram em cada proposta no momento em que ela é publicada. As seções ocultas valem para os painéis criados daqui em diante.
              Proposta já publicada não muda.
            </AlertDescription>
          </Alert>
          <PadraoEditor inst={inst} mudar={mudar} admin={isAdmin} />
        </>
      )}
    </div>
  );
}
