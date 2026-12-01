/* Entrada da página do proprietário: pede a senha do link e abre o pacote. */
import { useEffect, useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { abrir, situacao, type Situacao } from "../dados/abertura";
import { dataBr } from "../formato";
import type { PacoteCliente } from "../proposta/tipos";
import { Logo } from "./pecas";

export function Porta({ slug, aoAbrir }: { slug: string | null; aoAbrir: (p: PacoteCliente) => void }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [abrindo, setAbrindo] = useState(false);
  const [sit, setSit] = useState<Situacao | null>(slug ? null : { estado: "nao_encontrada" });

  useEffect(() => {
    if (!slug) return;
    let vivo = true;
    situacao(slug).then((s) => { if (vivo) setSit(s); });
    return () => { vivo = false; };
  }, [slug]);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    if (!slug || !senha.trim()) return;
    setAbrindo(true);
    setErro("");
    const r = await abrir(slug, senha);
    setAbrindo(false);
    if (r.estado === "ok") aoAbrir(r.pacote);
    else if (r.estado === "senha_incorreta") {
      setErro(
        r.restam === 0 ? "Senha incorreta. Por segurança, aguarde 15 minutos para tentar de novo."
          : "Senha incorreta. Confira com quem enviou a proposta." + (r.restam !== undefined && r.restam <= 2 ? ` Restam ${r.restam} ${r.restam === 1 ? "tentativa" : "tentativas"}.` : ""),
      );
    } else if (r.estado === "bloqueada") setErro(`Muitas senhas erradas. Tente de novo em ${r.minutos} ${r.minutos === 1 ? "minuto" : "minutos"}.`);
    else if (r.estado === "vencida" || r.estado === "nao_encontrada") setSit(r);
    else setErro("Não foi possível abrir a proposta agora. Verifique a internet e tente de novo.");
  }

  return (
    <div className="porta">
      <div className="porta-cartao">
        <Logo />
        {!sit ? (
          <p className="porta-espera" role="status">Carregando…</p>
        ) : sit.estado === "nao_encontrada" ? (
          <>
            <h1>Proposta não encontrada</h1>
            <p>Este link não corresponde a uma proposta disponível. Confira o endereço recebido ou fale com a Young Empreendimentos.</p>
          </>
        ) : sit.estado === "vencida" ? (
          <>
            <h1>Proposta fora da validade</h1>
            <p>Esta proposta valeu até {dataBr(sit.validade)}. Fale com a Young Empreendimentos para receber uma versão atualizada.</p>
          </>
        ) : sit.estado === "erro" ? (
          <>
            <h1>Não foi possível carregar</h1>
            <p>Verifique a sua conexão com a internet e tente de novo em instantes.</p>
            <button type="button" className="botao-cheio" onClick={() => window.location.reload()}>Tentar de novo</button>
          </>
        ) : (
          <form onSubmit={entrar}>
            <h1>Proposta reservada</h1>
            <p>Digite a senha que você recebeu junto com o link.</p>
            <label htmlFor="senha">Senha</label>
            <input
              id="senha" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              placeholder="ex.: abcd-2345" aria-invalid={!!erro} aria-describedby={erro ? "senha-erro" : undefined} autoFocus
            />
            {erro && <p id="senha-erro" className="porta-erro" role="alert">{erro}</p>}
            <button type="submit" className="botao-cheio" disabled={abrindo || !senha.trim()}>
              <Lock size={16} aria-hidden="true" /> {abrindo ? "Abrindo…" : "Abrir proposta"}
            </button>
            <p className="suave">Maiúsculas, espaços e hifens não fazem diferença.</p>
          </form>
        )}
      </div>
    </div>
  );
}
