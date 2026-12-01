/* O que a página do proprietário usa para chegar à proposta: a situação do link e a abertura com senha.
   A conferência é do servidor (Edge Function proposta-abrir): a página manda o identificador e a senha e só recebe
   o pacote se a senha conferir e a proposta estiver na validade. O proprietário não tem login nem chave.
   Este arquivo não importa o cliente do Supabase de propósito: a página pública não leva nada do app interno. */
import type { PacoteCliente } from "../proposta/tipos";

const API_ABRIR = "https://vvtympzatclvjaqucebr.supabase.co/functions/v1/proposta-abrir";

export type Situacao = { estado: "ok" } | { estado: "nao_encontrada" } | { estado: "vencida"; validade: string } | { estado: "erro" };
export type Abertura =
  | { estado: "ok"; pacote: PacoteCliente }
  | { estado: "nao_encontrada" }
  | { estado: "vencida"; validade: string }
  | { estado: "senha_incorreta"; restam?: number }
  | { estado: "bloqueada"; minutos: number }
  | { estado: "erro" };

async function chamar<T>(corpo: Record<string, string>): Promise<T | { estado: "erro" }> {
  try {
    const r = await fetch(API_ABRIR, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) });
    const dados = await r.json();
    return dados && typeof dados.estado === "string" ? (dados as T) : { estado: "erro" };
  } catch {
    return { estado: "erro" };
  }
}

export const situacao = (identificador: string) => chamar<Situacao>({ identificador });
export const abrir = (identificador: string, senha: string) => chamar<Abertura>({ identificador, senha });
