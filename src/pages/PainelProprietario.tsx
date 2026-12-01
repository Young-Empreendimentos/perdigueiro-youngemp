import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { perdigueiroDb } from "@/integrations/supabase/client";
import { temPainelProprietario, urlDoPainel } from "@/lib/painelProprietario";

/**
 * Painel do proprietário de uma proposta: parâmetros, prévia, link com senha e registro de aberturas.
 * A tela em si é do sistema de propostas (ver src/lib/painelProprietario.ts) e abre aqui numa moldura.
 */
export default function PainelProprietario() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data: proposta, isLoading, error } = useQuery({
    queryKey: ["proposta-do-painel", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await perdigueiroDb
        .from("propostas")
        .select("id, tipo, data_proposta, gleba:glebas(apelido, numero)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as { id: string; tipo: string; data_proposta: string; gleba: { apelido: string | null; numero: number | null } | null } | null;
    },
  });

  // Ao sair do painel, a situação mostrada na proposta (publicado, aberturas) é lida de novo.
  useEffect(() => () => { queryClient.invalidateQueries({ queryKey: ["painel-proprietario", id] }); }, [id, queryClient]);

  const titulo = proposta?.gleba
    ? [proposta.gleba.numero != null ? `Gleba ${proposta.gleba.numero}` : "", proposta.gleba.apelido ?? ""].filter(Boolean).join(" · ")
    : "";

  return (
    <div className="flex h-[calc(100vh-3rem)] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/propostas">
              <ArrowLeft className="mr-1 h-4 w-4" />
              Propostas
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold">
              <FileText className="h-5 w-5 text-primary" />
              Painel do proprietário
            </h1>
            {titulo && <p className="truncate text-sm text-muted-foreground">{titulo}</p>}
          </div>
        </div>
        {id && proposta && temPainelProprietario(proposta.tipo) && (
          <Button variant="outline" size="sm" asChild>
            <a href={urlDoPainel(id)} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-1 h-4 w-4" />
              Abrir em outra aba
            </a>
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-full w-full" />
      ) : error ? (
        <p className="text-sm text-destructive">Não foi possível carregar a proposta.</p>
      ) : !proposta ? (
        <p className="text-sm text-muted-foreground">Proposta não encontrada.</p>
      ) : !temPainelProprietario(proposta.tipo) ? (
        <p className="text-sm text-muted-foreground">
          O painel do proprietário é para propostas de parceria ou mistas (permuta). Esta é uma proposta de compra.
        </p>
      ) : (
        <iframe
          title="Painel do proprietário"
          src={urlDoPainel(proposta.id)}
          className="min-h-0 w-full flex-1 rounded-lg border bg-background"
          allow="clipboard-write"
        />
      )}
    </div>
  );
}
