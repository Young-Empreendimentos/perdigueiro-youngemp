/* Página do proprietário. Recebe só o PacoteCliente: nada do cadastro interno da Young chega aqui.
   Com `edicao` (prévia aberta dentro do painel), os blocos podem ser ocultados e os textos alterados na própria
   página; cada mudança é avisada por `edicao.aoMudar`, e quem grava é o painel. */
import { useEffect, useMemo, useState } from "react";
import { FileDown, RotateCcw } from "lucide-react";
import { codigoDaProposta, dataBr, hectares, lotes, meses, mesCurto, pct, reaisCurto } from "../formato";
import { indiceMes, mesDeIndice } from "../motor/motor";
import { SECOES, visivel } from "../proposta/blocos";
import { ETAPA_OBRAS, mesesLicenciamento, naReferencia, produto, referencia } from "../proposta/calculo";
import type { Ajustes, Cenario, CenarioVenda, PacoteCliente } from "../proposta/tipos";
import type { Contexto } from "./contexto";
import { Bloco, EdicaoCtx, T, type Edicao } from "./edicao";
import { molde, preencher } from "../proposta/textos";
import { Logo, Secao } from "./pecas";
import { Resumo } from "./Resumo";
import { Condicoes } from "./secoes/Condicoes";
import { Fluxo } from "./secoes/Fluxo";
import { Mercado } from "./secoes/Mercado";
import { PropostaExecutiva } from "./secoes/PropostaExecutiva";
import { QuemSomos } from "./secoes/QuemSomos";

const TIPO = { loteamento: "loteamento residencial", condominio: "condomínio fechado de lotes" } as const;
const NAV = SECOES.filter((s) => s.id !== "fecho");

export interface EdicaoDaPrevia { aoMudar: (m: { ocultas?: string[]; texto?: { chave: string; valor: string } }) => void }

export function Pagina({ pacote: p, previa = false, edicao }: { pacote: PacoteCliente; previa?: boolean; edicao?: EdicaoDaPrevia }) {
  const [a, setA] = useState<Ajustes>(() => referencia(p));
  const [cenario, setCenario] = useState<Cenario>("realista");
  const [vendas, setVendas] = useState<Partial<Record<Cenario, CenarioVenda>>>({});
  const [ipca, setIpca] = useState(false);
  const [ocultas, setOcultas] = useState<string[]>(p.ocultas);
  const [textos, setTextos] = useState<Record<string, string>>(p.textos);
  const [ativa, setAtiva] = useState<string>(NAV[0].id);
  const editando = !!edicao;

  const pr = useMemo(() => produto(p, a), [p, a]);
  const prRef = useMemo(() => produto(p, referencia(p)), [p]);
  const ve = (id: string) => editando || visivel(ocultas, id);
  const comReguas = ve("proposta") && ve("proposta.simulador");
  const comVelocidade = ve("fluxo") && ve("fluxo.financeira") && ve("fluxo.velocidade");
  const reguasMexidas = comReguas && !naReferencia(p, a);
  const velocidadeMexida = comVelocidade && !!vendas[cenario];
  const redefinir = () => { setA(referencia(p)); setVendas({}); };
  const c: Contexto = {
    p, a: comReguas ? a : referencia(p), pr: comReguas ? pr : prRef, prRef, reguasMexidas, cenario, setCenario, ipca, setIpca, redefinir, ve,
    mudar: (parte) => setA((x) => ({ ...x, ...parte })),
    venda: (comVelocidade ? vendas[cenario] : undefined) ?? p.cenarios[cenario],
    setVenda: (v) => setVendas((x) => { const n = { ...x }; if (v) n[cenario] = v; else delete n[cenario]; return n; }),
    velocidadeMexida,
    simulando: reguasMexidas || velocidadeMexida,
  };

  // Variáveis gerais que os textos podem usar, entre chaves.
  const lic = mesesLicenciamento(p.cronograma);
  const base = indiceMes(p.dataProposta.slice(0, 7));
  let ac = 0;
  const obras = p.cronograma.map((e) => ({ nome: e.nome, fim: (ac += Math.max(0, Math.round(e.meses))) })).find((e) => e.nome.includes(ETAPA_OBRAS));
  const vars = {
    proprietario: p.proprietario, cidade: p.cidade, gleba: p.gleba, tipo: TIPO[p.tipo], permuta: pct(p.permutaPct),
    licenciamento: meses(lic), inicioVendas: mesCurto(mesDeIndice(base + lic)), mesObras: obras ? obras.fim : lic,
    validade: dataBr(p.validade), responsavel: p.responsavel.nome, area: hectares(p.areaGlebaM2),
    lotesProprietario: lotes(c.pr.lotesProprietario), valorProprietario: reaisCurto(c.pr.vgvProprietario),
  };
  const ed: Edicao = {
    ativa: editando, ocultas, textos, vars,
    alternar: (id) => {
      const novo = ocultas.includes(id) ? ocultas.filter((x) => x !== id) : [...ocultas, id];
      setOcultas(novo);
      edicao?.aoMudar({ ocultas: novo });
    },
    mudarTexto: (chave, valor) => { setTextos((t) => ({ ...t, [chave]: valor })); edicao?.aoMudar({ texto: { chave, valor } }); },
  };
  const nav = NAV.filter((n) => ve(n.id));
  const tx = (chave: string) => preencher(molde(textos, chave), vars);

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
  }, [p.proprietario, ocultas]);

  return (
    <EdicaoCtx.Provider value={ed}>
      <div className={"tela" + (editando ? " editando" : "")}>
        {(p.ficticia || previa) && (
          <p className="faixa-topo">
            {p.ficticia ? "Exemplo com dados fictícios: nomes, áreas, preços e pesquisa de mercado são inventados. " : ""}
            {editando
              ? "Prévia com edição: clique num texto para alterar, ou use Ocultar/Mostrar em cada bloco."
              : previa ? "Prévia interna: é assim que o proprietário vê a proposta." : ""}
          </p>
        )}
        <header className="capa">
          <div className="capa-dentro">
            <Logo className="clara" />
            <T k="capa.sobre" como="p" className="capa-sobre" />
            <h1>{p.proprietario}</h1>
            <p className="capa-local">{p.gleba ? p.gleba + " · " : ""}{p.cidade}</p>
            <div className="capa-pe">
              <T k="capa.identificacao" className="capa-nome" v={{ nome: p.nome, codigo: codigoDaProposta(p.slug) }} />
              <T k="capa.apresentada" v={{ data: dataBr(p.dataProposta) }} />
              <T k="capa.validade" className="capa-validade" />
            </div>
          </div>
          <span className="capa-forma" aria-hidden="true" />
        </header>

        <nav className="indice" aria-label="Seções da proposta">
          <div className="indice-dentro">
            {nav.map((n) => (
              <a key={n.id} href={"#" + n.id} className={ativa === n.id ? "ativa" : ""} aria-current={ativa === n.id ? "true" : undefined}>{tx(n.id + ".titulo")}</a>
            ))}
          </div>
        </nav>

        <main className="corpo">
          <QuemSomos p={p} />
          <PropostaExecutiva c={c} />
          <Mercado c={c} />
          <Fluxo c={c} />
          <Condicoes p={p} />

          {ve("fecho") && (
            <div className="fecho-caixa">
              <Secao id="fecho" numero="" comResumo={false}>
                <T k="fecho.texto" como="p" />
                <p className="fecho-assina">
                  <strong>{p.responsavel.nome}</strong>
                  <span>{p.responsavel.cargo}</span>
                  {p.responsavel.contato && <span>{p.responsavel.contato}</span>}
                </p>
                <Bloco id="fecho.pdf">
                  <button type="button" className="botao-cheio" onClick={() => window.print()}>
                    <FileDown size={18} aria-hidden="true" /> {tx("fecho.botao")}
                  </button>
                  <p className="suave"><T k="fecho.pdf" />{c.simulando && <> <T k="fecho.pdf.simulacao" /></>}</p>
                </Bloco>
              </Secao>
            </div>
          )}
        </main>

        <footer className="rodape">
          <Logo className="clara" />
          <T k="rodape.frase" como="p" />
          <T k="rodape.reservado" como="p" className="rodape-fino" />
        </footer>

        {c.simulando && (
          <div className="barra-sim" role="status">
            <span>{tx("simulacao.barra")}</span>
            <button type="button" onClick={redefinir}><RotateCcw size={15} aria-hidden="true" /> {tx("simulacao.redefinir")}</button>
          </div>
        )}
      </div>
      <Resumo c={c} />
    </EdicaoCtx.Provider>
  );
}
