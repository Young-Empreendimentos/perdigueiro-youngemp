import { useQuery } from "@tanstack/react-query";
import { perdigueiroDb } from "@/integrations/supabase/client";

export interface SituacaoPainel {
  /** A proposta já tem painel cadastrado? */
  existe: boolean;
  /** Publicar fecha o painel: os parâmetros não mudam mais. Nulo = aberto para edição. */
  fechadoEm: string | null;
  /** Está no ar (link com senha funcionando)? */
  publicadoEm: string | null;
  validade: string | null;
  /** Vezes em que o proprietário abriu a página com a senha certa. */
  aberturas: number;
  ultimaAbertura: string | null;
}

/**
 * Situação do painel do proprietário de uma proposta: se existe, se está publicado e se o dono da gleba já abriu.
 * Só leitura. A contagem de aberturas é feita no banco (count), sem trazer as linhas.
 */
export function usePainelProprietario(propostaId: string | null | undefined, ativo = true) {
  return useQuery({
    queryKey: ["painel-proprietario", propostaId],
    enabled: !!propostaId && ativo,
    queryFn: async (): Promise<SituacaoPainel> => {
      const { data: painel, error } = await perdigueiroDb
        .from("proposta_painel")
        .select("proposta_id, fechado_em")
        .eq("proposta_id", propostaId)
        .maybeSingle();
      if (error) throw error;
      if (!painel) return { existe: false, fechadoEm: null, publicadoEm: null, validade: null, aberturas: 0, ultimaAbertura: null };

      const { data: pub, error: e2 } = await perdigueiroDb
        .from("proposta_painel_publicacao")
        .select("publicada_em, validade")
        .eq("proposta_id", propostaId)
        .maybeSingle();
      if (e2) throw e2;

      const { count, error: e3 } = await perdigueiroDb
        .from("proposta_painel_abertura")
        .select("id", { count: "exact", head: true })
        .eq("proposta_id", propostaId)
        .eq("resultado", "ok");
      if (e3) throw e3;

      const { data: ultima, error: e4 } = await perdigueiroDb
        .from("proposta_painel_abertura")
        .select("quando")
        .eq("proposta_id", propostaId)
        .eq("resultado", "ok")
        .order("quando", { ascending: false })
        .limit(1);
      if (e4) throw e4;

      return {
        existe: true,
        fechadoEm: painel.fechado_em ?? null,
        publicadoEm: pub?.publicada_em ?? null,
        validade: pub?.validade ?? null,
        aberturas: count ?? 0,
        ultimaAbertura: ultima?.[0]?.quando ?? null,
      };
    },
  });
}
