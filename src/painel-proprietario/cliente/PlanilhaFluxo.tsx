/* Permuta financeira em detalhe: as premissas de cada cenário de vendas e a planilha do fluxo, da receita total do
   empreendimento até a distribuição ao proprietário, por ano ou mês a mês. Tudo sai do PacoteCliente.
   Todos os rótulos são textos editáveis (proposta/textos.ts). */
import { useMemo, useState, type ReactNode } from "react";
import { decimal, enumerar, inteiro, meses, pct, pct2, reaisCurto } from "../formato";
import { agrupar, deducoesSemPercentual, distratosDoCenario, fluxoFinanceira, impostoTotal, outrasDeducoes, REGIME_CURTO, ritmo, type FluxoFinanceira } from "../proposta/calculo";
import type { Ajustes, Cenario, CenarioVenda, PacoteCliente } from "../proposta/tipos";
import { T, useTexto } from "./edicao";
import { Segmentado } from "./pecas";

const CENARIOS: Cenario[] = ["pessimista", "realista", "otimista"];
const soma = (v: number[]) => v.reduce((x, y) => x + y, 0);

/* Parte das vendas que é desfeita, para uma razão de venda (1,30 → 23%). */
const fracaoDistratada = (razao: number) => 1 - 1 / razao;

/* Premissas dos três cenários, lado a lado, com o resultado de cada um. Fica recolhido: abre com um toque. */
export function PremissasCenarios({ p, a, lotes, cenario, venda, mexida, mes }: {
  p: PacoteCliente; a: Ajustes; lotes: number; cenario: Cenario; venda: CenarioVenda; mexida: boolean; mes: (t: number) => string;
}) {
  const tx = useTexto();
  const fluxos = useMemo(() => CENARIOS.map((k) => fluxoFinanceira(p, a, p.cenarios[k])), [p, a]);
  const dz = (k: Cenario) => distratosDoCenario(p, p.cenarios[k]);
  const comDistratos = CENARIOS.some((k) => dz(k));
  const maxFin = Math.max(...CENARIOS.map((k) => p.cenarios[k].financiamentos.filter((f) => f.pct > 0).length));
  const financiamento = (k: Cenario, i: number) => {
    const lista = p.cenarios[k].financiamentos.filter((f) => f.pct > 0);
    const f = lista[i];
    if (!f) return <span className="suave">—</span>;
    const total = soma(lista.map((x) => x.pct));
    return (
      <>
        <strong>{pct(total > 0 ? f.pct / total : 0, 0)}</strong> em {inteiro(f.parcelas)}x
        <small>{tx("fluxo.premissas.linha.financiamento.detalhe", { entrada: pct(f.entrada, 0), juros: pct(f.jurosAno) })}</small>
      </>
    );
  };
  const linha = (chave: string, valor: (k: Cenario, i: number) => ReactNode, classe = "", comNota = false, vars?: Record<string, string | number>) => (
    <tr className={classe}>
      <th scope="row"><T k={chave} v={vars} />{comNota && <T k={chave + ".nota"} como="small" />}</th>
      {CENARIOS.map((k, i) => <td key={k} className={k === cenario ? "escolhido" : ""}>{valor(k, i)}</td>)}
    </tr>
  );
  const r = ritmo(venda, lotes);
  const razao = dz(cenario)?.razao ?? null;
  return (
    <div className="premissas">
      <p className="premissas-resumo">
        <strong>{tx("fluxo.cenario." + cenario)}{mexida ? ", " + tx("fluxo.premissas.resumo.alterada") : ""}:</strong>{" "}
        <T k="fluxo.premissas.resumo" v={{ lancamento: pct(venda.lancPct, 0), prazo: meses(r.prazoMeses), vista: pct(venda.vistaPct, 0) }} />
        {razao && <> <T k="fluxo.premissas.resumo.distratos" v={{ distratos: pct(fracaoDistratada(razao), 0) }} /></>}
      </p>
      <details className="detalhe">
        <summary>{tx("fluxo.premissas.titulo")}</summary>
        <div className="tabela-rolavel">
          <table className="tabela-cenarios">
            <thead>
              <tr>
                <th />
                {CENARIOS.map((k) => <th key={k} scope="col" className={k === cenario ? "escolhido" : ""}>{tx("fluxo.cenario." + k)}</th>)}
              </tr>
            </thead>
            <tbody>
              {linha("fluxo.premissas.linha.lancamento", (k) => <strong>{pct(p.cenarios[k].lancPct, 0)}</strong>, "", true)}
              {linha("fluxo.premissas.linha.prazo", (k) => meses(ritmo(p.cenarios[k], lotes).prazoMeses))}
              {linha("fluxo.premissas.linha.ritmo", (k) => decimal(ritmo(p.cenarios[k], lotes).vendasMes))}
              {linha("fluxo.premissas.linha.vista", (k) => pct(p.cenarios[k].vistaPct, 0), "", true)}
              {Array.from({ length: maxFin }, (_, i) => (
                <tr key={i}>
                  <th scope="row"><T k="fluxo.premissas.linha.financiamento" v={{ n: maxFin > 1 ? i + 1 : "" }} /><T k="fluxo.premissas.linha.financiamento.nota" como="small" /></th>
                  {CENARIOS.map((k) => <td key={k} className={k === cenario ? "escolhido" : ""}>{financiamento(k, i)}</td>)}
                </tr>
              ))}
              {comDistratos && linha("fluxo.premissas.linha.distratos", (k) => {
                const x = dz(k);
                return x
                  ? <><strong>{pct(fracaoDistratada(x.razao), 0)}</strong><small>{tx("fluxo.premissas.linha.distratos.detalhe", { contratos: decimal(x.razao * 100).replace(/,0$/, "") })}</small></>
                  : <span className="suave">—</span>;
              }, "", true)}
              {linha("fluxo.premissas.linha.total", (_, i) => <strong>{reaisCurto(fluxos[i].total)}</strong>, "resultado", true)}
              {linha("fluxo.premissas.linha.ultimo", (_, i) => (fluxos[i].ultimoMes !== null ? mes(fluxos[i].ultimoMes as number) : "—"))}
            </tbody>
          </table>
        </div>
        <T k="fluxo.premissas.nota" como="p" className="rodape-tabela" />
        {comDistratos && <T k="fluxo.distratos.nota" como="p" className="rodape-tabela" />}
      </details>
    </div>
  );
}

type Periodo = "ano" | "mes";

/* A planilha: linhas = receita, deduções, receita líquida, participação e distribuição; colunas = total e períodos. */
export function PlanilhaFluxo({ p, f, corrigir, corrigido, mes }: {
  p: PacoteCliente; f: FluxoFinanceira; corrigir: (serie: number[]) => number[]; corrigido: boolean; mes: (t: number) => string;
}) {
  const tx = useTexto();
  const [periodo, setPeriodo] = useState<Periodo>("ano");
  const tamanho = periodo === "ano" ? 12 : 1;
  const d = useMemo(() => {
    const receita = corrigir(f.linhas.receita), imposto = corrigir(f.linhas.imposto), comissao = corrigir(f.linhas.comissao);
    const taxaAdm = corrigir(f.linhas.taxaAdm), liquida = corrigir(f.linhas.liquida), distribuicao = corrigir(f.mensal);
    const devolucao = corrigir(f.linhas.devolucao), custoDistrato = corrigir(f.linhas.custoDistrato), outras = f.linhas.outras.map(corrigir);
    return { lotes: f.lotesMes, distratos: f.distratosMes, receita, devolucao, imposto, comissao, custoDistrato, outras, taxaAdm, liquida, distribuicao };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, corrigido]);

  // A planilha começa no primeiro período com venda: antes dele é licenciamento, sem movimento.
  const inicioMes = Math.max(0, d.receita.findIndex((x, t) => x > 1e-6 || d.lotes[t] > 1e-9));
  const pulados = Math.floor(inicioMes / tamanho);      // períodos sem movimento, no começo
  const g = (serie: number[]) => agrupar(serie, tamanho).slice(pulados);
  const colunas = g(d.receita).map((_, i) => {
    const t = (pulados + i) * tamanho;
    return { chave: t, titulo: periodo === "ano" ? tx("fluxo.planilha.col.ano", { n: pulados + i + 1 }) : mes(t), sub: periodo === "ano" ? `${mes(t)} a ${mes(t + 11)}` : tx("fluxo.planilha.col.ano", { n: Math.floor(t / 12) + 1 }).toLowerCase() };
  });
  let ac = 0;
  const acumulada = g(d.distribuicao).map((x) => (ac += x));

  const numero = (x: number, negativo = false) => (Math.abs(x) < 0.5 ? <span className="vazio">–</span> : (negativo ? "− " : "") + inteiro(x));
  // `chave`: texto do rótulo; `nota`: texto da nota (opcional); `vars`: variáveis dos dois.
  const linha = (chave: string, nota: string | null, serie: number[], o: { classe?: string; negativo?: boolean; qtd?: boolean; vars?: Record<string, string | number> } = {}) => {
    const v = g(serie);
    return (
      <tr className={o.classe ?? ""}>
        <th scope="row"><T k={chave} v={o.vars} />{nota && <T k={nota} como="small" v={o.vars} />}</th>
        <td className="num col-total">{o.qtd ? inteiro(soma(serie)) : numero(soma(serie), o.negativo)}</td>
        {v.map((x, i) => <td key={colunas[i].chave} className="num">{o.qtd ? (x > 1e-9 ? decimal(x).replace(/,0$/, "") : <span className="vazio">–</span>) : numero(x, o.negativo)}</td>)}
      </tr>
    );
  };
  const comDistratos = f.razaoVenda > 1;   // só com os distratos ligados na proposta
  const extras = outrasDeducoes(p.deducoes);
  const semPercentual = deducoesSemPercentual(p.deducoes);

  return (
    <>
      <div className="planilha-topo">
        <Segmentado<Periodo> rotulo={tx("fluxo.deducoes.titulo")} valor={periodo} onChange={setPeriodo} opcoes={[{ id: "ano", nome: tx("fluxo.planilha.opcao.ano") }, { id: "mes", nome: tx("fluxo.planilha.opcao.mes") }]} />
        <T k={corrigido ? "fluxo.planilha.moeda.ipca" : "fluxo.planilha.moeda.hoje"} className="suave" />
      </div>
      <div className="tabela-rolavel planilha-caixa" tabIndex={0} role="region" aria-label={tx("fluxo.deducoes.titulo")}>
        <table className="planilha">
          <thead>
            <tr>
              <th scope="col" className="col-rotulo">{tx("fluxo.planilha.col.linha")}</th>
              <th scope="col" className="num col-total">{tx("fluxo.planilha.col.total")}</th>
              {colunas.map((c) => <th key={c.chave} scope="col" className="num">{c.titulo}<small>{c.sub}</small></th>)}
            </tr>
          </thead>
          <tbody>
            {linha("fluxo.planilha.lotes", comDistratos ? "fluxo.planilha.lotes.nota-distratos" : null, d.lotes, { qtd: true, classe: "leve" })}
            {comDistratos && linha("fluxo.planilha.distratados", "fluxo.planilha.distratados.nota", d.distratos, { qtd: true, classe: "leve" })}
            {linha("fluxo.planilha.receita", "fluxo.planilha.receita.nota", d.receita, { classe: "forte" })}
            {comDistratos && linha("fluxo.planilha.devolucao", "fluxo.planilha.devolucao.nota", d.devolucao, { negativo: true })}
            {linha("fluxo.planilha.imposto", "fluxo.planilha.imposto.nota", d.imposto, { negativo: true, vars: { aliquota: pct2(impostoTotal(p.deducoes)), regime: REGIME_CURTO[p.deducoes.regime] } })}
            {linha("fluxo.planilha.comissao", "fluxo.planilha.comissao.nota", d.comissao, { negativo: true, vars: { comissao: pct2(p.deducoes.comissao) } })}
            {comDistratos && linha("fluxo.planilha.custo-distrato", "fluxo.planilha.custo-distrato.nota", d.custoDistrato, { negativo: true })}
            {extras.map((o, k) => (
              <tr key={"outra" + k}>
                <th scope="row">{tx("fluxo.planilha.outra", { nome: o.nome })}<small>{tx(o.base === "venda" ? "fluxo.planilha.outra.venda" : "fluxo.planilha.outra.recebido", { pct: pct2(o.pct) })}</small></th>
                <td className="num col-total">{numero(soma(d.outras[k] ?? []), true)}</td>
                {g(d.outras[k] ?? []).map((x, i) => <td key={colunas[i].chave} className="num">{numero(x, true)}</td>)}
              </tr>
            ))}
            {linha("fluxo.planilha.taxa-adm", "fluxo.planilha.taxa-adm.nota", d.taxaAdm, { negativo: true, vars: { taxa: pct2(p.deducoes.taxaAdm) } })}
            {linha("fluxo.planilha.liquida", null, d.liquida, { classe: "forte" })}
            <tr className="leve">
              <th scope="row"><T k="fluxo.planilha.participacao" /></th>
              <td className="num col-total">{pct(f.participacao)}</td>
              {colunas.map((c) => <td key={c.chave} className="num">{pct(f.participacao)}</td>)}
            </tr>
            {linha("fluxo.planilha.distribuicao", null, d.distribuicao, { classe: "destaque" })}
            <tr className="leve">
              <th scope="row"><T k="fluxo.planilha.acumulada" /></th>
              <td className="num col-total" />
              {acumulada.map((x, i) => <td key={colunas[i].chave} className="num">{numero(x)}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="rodape-tabela">
        {colunas.length > 3 && <><T k="fluxo.planilha.arraste" /> </>}
        {inicioMes > 0 && <><T k="fluxo.planilha.sem-movimento" v={{ mes: mes(inicioMes) }} /> </>}
        {periodo === "ano" && <T k="fluxo.planilha.anos" />}
      </p>
      {comDistratos && <T k="fluxo.distratos.nota" como="p" className="rodape-tabela" />}
      {semPercentual.length > 0 && <T k="fluxo.planilha.nao-incluidas" como="p" className="rodape-tabela" v={{ nomes: enumerar(semPercentual.map((o) => o.nome)) }} />}
    </>
  );
}
