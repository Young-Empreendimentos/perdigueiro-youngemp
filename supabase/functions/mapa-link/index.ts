// Edge Function `mapa-link`: abre um link curto do Google Maps (maps.app.goo.gl) e devolve o endereco completo,
// de onde o app tira a latitude e a longitude do empreendimento. O navegador nao consegue fazer isso sozinho,
// porque o Google nao deixa uma pagina de outro site seguir esse redirecionamento.
//
// Quem chama: a tela "Padrao do painel" do Perdigueiro, com o usuario logado (verify_jwt = true).
// Nao le nem grava nada no banco e nao recebe dado de pessoa: so o link.
// So segue enderecos do Google Maps, em https, por no maximo 6 saltos: nao serve para abrir outros sites.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const HOSTS = /^(?:(?:www|maps)\.)?google\.(?:com|com\.br)$|^maps\.app\.goo\.gl$|^goo\.gl$|^g\.co$/i;

function aceito(link: string): URL | null {
  try {
    const u = new URL(link);
    return u.protocol === "https:" && HOSTS.test(u.hostname) ? u : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ erro: "metodo" }, 405);
  let corpo: { url?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return json({ erro: "pedido" }, 400);
  }
  const inicial = typeof corpo?.url === "string" ? corpo.url.trim() : "";
  if (inicial.length > 2000) return json({ erro: "link" }, 400);
  let atual = aceito(inicial);
  if (!atual) return json({ erro: "link" }, 400);

  try {
    for (let salto = 0; salto < 6; salto++) {
      const r = await fetch(atual, { method: "GET", redirect: "manual", headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "pt-BR" } });
      await r.body?.cancel();
      const destino = r.headers.get("location");
      if (r.status < 300 || r.status >= 400 || !destino) break;
      const proximo = aceito(new URL(destino, atual).toString());
      if (!proximo) break; // saiu do Google Maps (tela de consentimento, por exemplo): fica no ultimo endereco aceito
      atual = proximo;
    }
  } catch {
    return json({ erro: "rede" }, 502);
  }
  return json({ url: atual.toString() });
});
