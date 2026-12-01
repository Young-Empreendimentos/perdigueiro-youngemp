/* Página do proprietário. Recebe só o PacoteCliente: nada do cadastro interno da Young chega aqui. */
import { useEffect, useMemo, useState } from "react";
import { FileDown, RotateCcw } from "lucide-react";
import { dataBr } from "../formato";
import { naReferencia, produto, referencia } from "../proposta/calculo";
import type { Ajustes, Cenario, CenarioVenda, PacoteCliente } from "../proposta/tipos";
import type { Contexto } from "./contexto";
import { Logo } from "./pecas";
import { Resumo } from "./Resumo";
import { Condicoes } from "./secoes/Condicoes";
import { Fluxo } from "./secoes/Fluxo";
import { Mercado } from "./secoes/Mercado";
import { PropostaExecutiva } from "./secoes/PropostaExecutiva";
import { QuemSomos } from "./secoes/QuemSomos";

const NAV = [
  { id: "quem-somos", nome: "Quem somos" },
  { id: "proposta", nome: "Proposta" },
  { id: "mercado", nome: "Mercado" },
  { id: "fluxo", nome: "Liquidez e fluxo" },
  { id: "condicoes", nome: "Condições" },
];

export function Pagina({ pacote: p, previa = false }: { pacote: PacoteCliente; previa?: boolean }) {
  const [a, setA] = useState<Ajustes>(() => referencia(p));
  const [cenario, setCenario] = useState<Cenario>("realista");
  const [vendas, setVendas] = useState<Partial<Record<Cenario, CenarioVenda>>>({});
  const [ipca, setIpca] = useState(false);
  const [ativa, setAtiva] = useState(NAV[0].id);

  const pr = useMemo(() => produto(p, a), [p, a]);
  const prRef = useMemo(() => produto(p, referencia(p)), [p]);
  const reguasMexidas = !naReferencia(p, a);
  const velocidadeMexida = !!vendas[cenario];
  const redefinir = () => { setA(referencia(p)); setVendas({}); };
  const c: Contexto = {
    p, a, pr, prRef, reguasMexidas, cenario, setCenario, ipca, setIpca, redefinir,
    mudar: (parte) => setA((x) => ({ ...x, ...parte })),
    venda: vendas[cenario] ?? p.cenarios[cenario],
    setVenda: (v) => setVendas((x) => { const n = { ...x }; if (v) n[cenario] = v; else delete n[cenario]; return n; }),
    velocidadeMexida,
    simulando: reguasMexidas || velocidadeMexida,
  };

  useEffect(() => {
    document.title = `Proposta para ${p.proprietario} | Young Empreendimentos`;
    const obs = new IntersectionObserver(
      (es) => { for (const e of es) if (e.isIntersecting) setAtiva(e.target.id); },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    NAV.forEach((n) => { const el = document.getElementById(n.id); if (el) obs.observe(el); });
    const topo = () => { if (window.scrollY < 200) setAtiva(NAV[0].id); };
    window.addEventListener("scroll", topo, { passive: true });
    return () => { obs.disconnect(); window.removeEventListener("scroll", topo); };
  }, [p.proprietario]);

  return (
    <>
      <div className="tela">
        {(p.ficticia || previa) && (
          <p className="faixa-topo">
            {p.ficticia ? "Exemplo com dados fictícios: nomes, áreas, preços e pesquisa de mercado são inventados." : ""}
            {previa ? " Prévia interna: é assim que o proprietário vê a proposta." : ""}
          </p>
        )}
        <header className="capa">
          <div className="capa-dentro">
            <Logo className="clara" />
            <p className="capa-sobre">Proposta de parceria</p>
            <h1>{p.proprietario}</h1>
            <p className="capa-local">{p.gleba ? p.gleba + " · " : ""}{p.cidade}</p>
            <div className="capa-pe">
              <span>Apresentada em {dataBr(p.dataProposta)}</span>
              <span className="capa-validade">Válida até {dataBr(p.validade)}</span>
            </div>
          </div>
          <span className="capa-forma" aria-hidden="true" />
        </header>

        <nav className="indice" aria-label="Seções da proposta">
          <div className="indice-dentro">
            {NAV.map((n) => (
              <a key={n.id} href={"#" + n.id} className={ativa === n.id ? "ativa" : ""} aria-current={ativa === n.id ? "true" : undefined}>{n.nome}</a>
            ))}
          </div>
        </nav>

        <main className="corpo">
          <QuemSomos p={p} />
          <PropostaExecutiva c={c} />
          <Mercado c={c} />
          <Fluxo c={c} />
          <Condicoes p={p} />

          <section className="fecho">
            <h2>Próximo passo</h2>
            <p>
              Havendo interesse, seguimos para a estruturação do negócio e o início do licenciamento. Convidamos a família a visitar a nossa sede, em Santo
              Antônio da Patrulha, e conhecer os empreendimentos e a equipe.
            </p>
            <p className="fecho-assina">
              <strong>{p.responsavel.nome}</strong>
              <span>{p.responsavel.cargo}</span>
              {p.responsavel.contato && <span>{p.responsavel.contato}</span>}
            </p>
            <button type="button" className="botao-cheio" onClick={() => window.print()}>
              <FileDown size={18} aria-hidden="true" /> Salvar resumo em PDF
            </button>
            <p className="suave">O resumo traz os valores de referência da Young e não tem valor de compromisso.{c.simulando ? " A sua simulação sai à parte, marcada como simulação." : ""}</p>
          </section>
        </main>

        <footer className="rodape">
          <Logo className="clara" />
          <p>Valorizando sonhos, construindo o futuro.</p>
          <p className="rodape-fino">Conteúdo reservado ao destinatário desta proposta.</p>
        </footer>

        {c.simulando && (
          <div className="barra-sim" role="status">
            <span>Você está vendo uma <strong>simulação</strong></span>
            <button type="button" onClick={redefinir}><RotateCcw size={15} aria-hidden="true" /> Redefinir para o padrão</button>
          </div>
        )}
      </div>
      <Resumo c={c} />
    </>
  );
}
