// Edge Function `proposta-abrir`: única porta de entrada do proprietário, que não tem login.
// Recebe o identificador do link e a senha, e devolve o pacote da proposta só se a senha conferir e a
// proposta estiver na validade. A conferência é feita no banco (função perdigueiro.proposta_painel_abrir),
// chamada com a service role; nada é liberado para `anon`. Sem senha no pedido, responde só a situação do link.
//
// Publicada com verify_jwt = false de propósito: quem chama é o navegador do proprietário, sem conta nem chave.
// A proteção é a senha, com bloqueio de 15 minutos depois de 5 erros (no banco).
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Só o tipo de aparelho é guardado: nem o endereço IP nem a identificação completa do navegador.
function aparelho(ua: string): string {
  if (!ua) return "";
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone/i.test(ua)) return "celular";
  return "computador";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ estado: "erro" }, 405);
  let corpo: { identificador?: unknown; senha?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return json({ estado: "erro" }, 400);
  }
  const identificador = typeof corpo?.identificador === "string" ? corpo.identificador.trim() : "";
  const senha = typeof corpo?.senha === "string" ? corpo.senha : null;
  if (!/^[a-z0-9-]{4,64}$/.test(identificador) || (senha !== null && senha.length > 200)) return json({ estado: "nao_encontrada" });

  const banco = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    db: { schema: "perdigueiro" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = senha === null
    ? await banco.rpc("proposta_painel_situacao", { p_identificador: identificador })
    : await banco.rpc("proposta_painel_abrir", { p_identificador: identificador, p_senha: senha, p_aparelho: aparelho(req.headers.get("user-agent") ?? "") });
  if (error) {
    console.error("proposta-abrir:", error.code, error.message);
    return json({ estado: "erro" }, 500);
  }
  return json(data);
});
