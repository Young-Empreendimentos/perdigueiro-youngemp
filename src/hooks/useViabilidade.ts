import { useQuery } from "@tanstack/react-query";
import { lerReferencias, listarDaGleba } from "@/viabilidade/dados";

export const CHAVE_VIABILIDADES = ["viabilidades"] as const;
export const chaveDaGleba = (glebaId: string) => ["viabilidades-gleba", glebaId] as const;

/* Critérios de investimento e parâmetros do sistema de Viabilidade (só leitura). Mudam raramente: valem por cinco minutos. */
export function useReferencias() {
  return useQuery({ queryKey: ["viabilidade-referencias"], queryFn: lerReferencias, staleTime: 5 * 60 * 1000, refetchOnWindowFocus: false });
}

/* As viabilidades de uma gleba, a principal primeiro. */
export function useViabilidadesDaGleba(glebaId: string | null | undefined) {
  return useQuery({ queryKey: chaveDaGleba(glebaId ?? ""), queryFn: () => listarDaGleba(glebaId!), enabled: !!glebaId });
}
