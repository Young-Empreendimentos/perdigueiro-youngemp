/* Permuta financeira em detalhe: as premissas de cada cenário de vendas e a planilha do fluxo, da receita total do
   empreendimento até a distribuição ao proprietário, por ano ou mês a mês. Tudo sai do PacoteCliente. */
import { useMemo, useState } from "react";
import { decimal, inteiro, meses, NOME_CENARIO, pct, pct2, reaisCurto } from "../formato";
import { agrupar, distratosDoCenario, fluxoFinanceira, impostoTotal, REGIME_CURTO, ritmo, type FluxoFinanceira } from "../proposta/calculo";
import type { Ajustes, Cenario, CenarioVenda, PacoteCliente } from "../proposta/tipos";
import { T } from "./edicao";
import { Segmentado } from "./pecas";

const CENARIOS: Cenario[] = ["pessimista", "realista", "otimista"];
const soma = (v: number[]) => v.reduce((x, y) => x + y, 0);

/* Parte das vendas que é desfeita, para uma razão de venda (1,30 → 23%). */
const fracaoDistratada = (razao: number) => 1 - 1 / razao;

/* Uma frase com o essencial do cenário escolhido. `razao`: razão de venda, só quando a proposta considera distratos. */
export function resumoDoCenario(v: CenarioVenda, lotes: number, razao: number | null = null): string {
  const r = ritmo(v, lotes);
  const partes = [`${pct(v.lancPct, 0)} dos lotes vendidos no lançamento`];
  if (v.lancPct < 1) partes.push(`o restante em ${meses(r.prazoMeses)}`);
  return partes.join(", ") + `; ${pct(v.vistaPct, 0)} das vendas à vista` + (razao ? `; distratos estimados em ${pct(fracaoDistratada(razao), 0)} das vendas.` : ".");
}

/* Premissas dos três cenários, lado a lado, com o resultado de cada um. Fica recolhido: abre com um toque. */
export function PremissasCenarios({ p, a, lotes, cenario, venda, mexida, mes }: {
  p: PacoteCliente; a: Ajustes; lotes: number; cenario: Cenario; venda: CenarioVenda; mexida: boolean; mes: (t: number) => string;
}) {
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
        <small>entrada {pct(f.entrada, 0)}, juros {pct(f.jurosAno)} a.a.</small>
      </>
    );
  };
  const linha = (rotulo: string, valor: (k: Cenario, i: number) => React.ReactNode, classe = "", nota = "") => (
    <tr className={classe}>
      <th scope="row">{rotulo}{nota && <small>{nota}</small>}</th>
      {CENARIOS.map((k, i) => <td key={k} className={k === cenario ? "escolhido" : ""}>{valor(k, i)}</td>)}
    </tr>
  );
  return (
    <div className="premissas">
      <p className="premissas-resumo">
        <strong>{NOME_CENARIO[cenario]}{mexida ? ", com a velocidade que você alterou" : ""}:</strong> {resumoDoCenario(venda, lotes, dz(cenario)?.razao ?? null)}
      </p>
      <details className="detalhe">
        <summary><T k="fluxo.premissas.titulo" /></summary>
        <div className="tabela-rolavel">
          <table className="tabela-cenarios">
            <thead>
              <tr>
                <th />
                {CENARIOS.map((k) => <th key={k} scope="col" className={k === cenario ? "escolhido" : ""}>{NOME_CENARIO[k]}</th>)}
              </tr>
            </thead>
            <tbody>
              {linha("Vendas no lançamento", (k) => <strong>{pct(p.cenarios[k].lancPct, 0)}</strong>, "", "parte dos lotes")}
              {linha("Prazo para vender o restante", (k) => meses(ritmo(p.cenarios[k], lotes).prazoMeses))}
              {linha("Lotes por mês, depois", (k) => decimal(ritmo(p.cenarios[k], lotes).vendasMes))}
              {linha("Vendas à vista", (k) => pct(p.cenarios[k].vistaPct, 0), "", "parte das vendas")}
              {Array.from({ length: maxFin }, (_, i) => (
                <tr key={i}>
                  <th scope="row">{maxFin > 1 ? `Financiamento ${i + 1}` : "Financiamento"}<small>parte das vendas a prazo</small></th>
                  {CENARIOS.map((k) => <td key={k} className={k === cenario ? "escolhido" : ""}>{financiamento(k, i)}</td>)}
                </tr>
              ))}
              {comDistratos && linha("Distratos estimados", (k) => {
                const x = dz(k);
                return x ? <><strong>{pct(fracaoDistratada(x.razao), 0)}</strong><small>{decimal(x.razao * 100).replace(/,0$/, "")} contratos para cada 100 lotes</small></> : <span className="suave">—</span>;
              }, "", "parte das vendas desfeita")}
              {linha("Total a receber", (_, i) => <strong>{reaisCurto(fluxos[i].total)}</strong>, "resultado", "em reais de hoje")}
              {linha("Último repasse", (_, i) => (fluxos[i].ultimoMes !== null ? mes(fluxos[i].ultimoMes as number) : "—"))}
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
  const [periodo, setPeriodo] = useState<Periodo>("ano");
  const tamanho = periodo === "ano" ? 12 : 1;
  const d = useMemo(() => {
    const receita = corrigir(f.linhas.receita), imposto = corrigir(f.linhas.imposto), comissao = corrigir(f.linhas.comissao);
    const taxaAdm = corrigir(f.linhas.taxaAdm), liquida = corrigir(f.linhas.liquida), distribuicao = corrigir(f.mensal);
    const devolucao = corrigir(f.linhas.devolucao), custoDistrato = corrigir(f.linhas.custoDistrato);
    return { lotes: f.lotesMes, distratos: f.distratosMes, receita, devolucao, imposto, comissao, custoDistrato, taxaAdm, liquida, distribuicao };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, corrigido]);

  // A planilha começa no primeiro período com venda: antes dele é licenciamento, sem movimento.
  const inicioMes = Math.max(0, d.receita.findIndex((x, t) => x > 1e-6 || d.lotes[t] > 1e-9));
  const pulados = Math.floor(inicioMes / tamanho);      // períodos sem movimento, no começo
  const g = (serie: number[]) => agrupar(serie, tamanho).slice(pulados);
  const colunas = g(d.receita).map((_, i) => {
    const t = (pulados + i) * tamanho;
    return { chave: t, titulo: periodo === "ano" ? `Ano ${pulados + i + 1}` : mes(t), sub: periodo === "ano" ? `${mes(t)} a ${mes(t + 11)}` : `ano ${Math.floor(t / 12) + 1}` };
  });
  let ac = 0;
  const acumulada = g(d.distribuicao).map((x) => (ac += x));

  const numero = (x: number, negativo = false) => (Math.abs(x) < 0.5 ? <span className="vazio">–</span> : (negativo ? "− " : "") + inteiro(x));
  const linha = (rotulo: string, nota: string | null, serie: number[], o: { classe?: string; negativo?: boolean; qtd?: boolean; total?: React.ReactNode } = {}) => {
    const v = g(serie);
    return (
      <tr className={o.classe ?? ""}>
        <th scope="row">{rotulo}{nota && <small>{nota}</small>}</th>
        <td className="num col-total">{o.total ?? (o.qtd ? inteiro(soma(serie)) : numero(soma(serie), o.negativo))}</td>
        {v.map((x, i) => <td key={colunas[i].chave} className="num">{o.qtd ? (x > 1e-9 ? decimal(x).replace(/,0$/, "") : <span className="vazio">–</span>) : numero(x, o.negativo)}</td>)}
      </tr>
    );
  };
  const imp = impostoTotal(p.deducoes);
  const comDistratos = f.razaoVenda > 1;   // só com os distratos ligados na proposta

  return (
    <>
      <div className="planilha-topo">
        <Segmentado<Periodo> rotulo="Período da planilha" valor={periodo} onChange={setPeriodo} opcoes={[{ id: "ano", nome: "Por ano" }, { id: "mes", nome: "Mês a mês" }]} />
        <span className="suave">Valores em reais{corrigido ? ", corrigidos pelo IPCA estimado" : " de hoje"}.</span>
      </div>
      <div className="tabela-rolavel planilha-caixa" tabIndex={0} role="region" aria-label="Planilha do fluxo da permuta financeira">
        <table className="planilha">
          <thead>
            <tr>
              <th scope="col" className="col-rotulo">Linha</th>
              <th scope="col" className="num col-total">Total</th>
              {colunas.map((c) => <th key={c.chave} scope="col" className="num">{c.titulo}<small>{c.sub}</small></th>)}
            </tr>
          </thead>
          <tbody>
            {linha("Lotes vendidos", comDistratos ? "contratos assinados" : null, d.lotes, { qtd: true, classe: "leve" })}
            {comDistratos && linha("Lotes distratados", "voltam ao estoque", d.distratos, { qtd: true, classe: "leve" })}
            {linha("Receita total", "recebido dos compradores, com os juros", d.receita, { classe: "forte" })}
            {comDistratos && linha("(−) Devoluções de distratos", "parte devolvida a quem desistiu", d.devolucao, { negativo: true })}
            {linha("(−) Impostos", `${pct2(imp)} do recebido, ${REGIME_CURTO[p.deducoes.regime]}`, d.imposto, { negativo: true })}
            {linha("(−) Comissão de venda", `${pct2(p.deducoes.comissao)} do valor do lote, na venda`, d.comissao, { negativo: true })}
            {comDistratos && linha("(−) Custos de distratos", "tabelionato, registro e leilão", d.custoDistrato, { negativo: true })}
            {linha("(−) Taxa de administração", pct2(p.deducoes.taxaAdm), d.taxaAdm, { negativo: true })}
            {linha("(=) Receita líquida", null, d.liquida, { classe: "forte" })}
            <tr className="leve">
              <th scope="row">Sua participação</th>
              <td className="num col-total">{pct(f.participacao)}</td>
              {colunas.map((c) => <td key={c.chave} className="num">{pct(f.participacao)}</td>)}
            </tr>
            {linha("(=) Distribuição a você", null, d.distribuicao, { classe: "destaque" })}
            <tr className="leve">
              <th scope="row">Distribuição acumulada</th>
              <td className="num col-total" />
              {acumulada.map((x, i) => <td key={colunas[i].chave} className="num">{numero(x)}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="rodape-tabela">
        {colunas.length > 3 ? "Arraste a planilha para o lado para ver os demais períodos. " : ""}
        {inicioMes > 0 ? `Sem movimento antes de ${mes(inicioMes)}: é o período de licenciamento. ` : ""}
        {periodo === "ano" ? "Os anos são contados a partir da data da proposta." : ""}
      </p>
      {comDistratos && <T k="fluxo.distratos.nota" como="p" className="rodape-tabela" />}
    </>
  );
}
