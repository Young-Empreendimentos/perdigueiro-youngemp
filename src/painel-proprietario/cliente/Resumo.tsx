/* Resumo para impressão ou PDF (o navegador salva em PDF pela janela de impressão).
   Regra de Eduardo: o PDF é só um resumo, sem valor de compromisso. Traz sempre os valores de referência da
   Young; o que o proprietário simulou aparece à parte, marcado como simulação, com ressalva. */
import { codigoDaProposta, dataBr, hectares, hojeIso, inteiro, m2, meses, mesCurto, NOME_CENARIO, pct, pct2, reais } from "../formato";
import { indiceMes, mesDeIndice } from "../motor/motor";
import { deducoesSemPercentual, fluxoFinanceira, impostoTotal, mesesLicenciamento, outrasDeducoes, referencia, REGIME_CURTO, ritmo } from "../proposta/calculo";
import type { Contexto } from "./contexto";
import { useTexto } from "./edicao";
import { Logo } from "./pecas";

export function Resumo({ c }: { c: Contexto }) {
  const { p, prRef } = c;
  const tx = useTexto();
  const ref = referencia(p);
  const lic = mesesLicenciamento(p.cronograma);
  const base = indiceMes(p.dataProposta.slice(0, 7));
  const mes = (t: number | null) => (t === null ? "—" : mesCurto(mesDeIndice(base + t)));
  const comFinanceira = c.ve("fluxo") && c.ve("fluxo.financeira");
  // A ressalva da intermediação sai com o mesmo texto da página (o da proposta, o do padrão ou o do sistema).
  const comIntermediacao = p.intermediacao === true && c.ve("condicoes") && c.ve("condicoes.intermediacao");
  const cenarios = (["pessimista", "realista", "otimista"] as const).map((k) => ({ k, v: p.cenarios[k], f: fluxoFinanceira(p, ref, p.cenarios[k]) }));
  const sim = c.simulando ? fluxoFinanceira(p, c.a, c.venda) : null;
  const rSim = ritmo(c.venda, c.pr.lotes);
  return (
    <div className="resumo">
      <header>
        <Logo />
        <div>
          <h1>Resumo da proposta</h1>
          <p>{p.proprietario} · {p.cidade}{p.gleba ? " · " + p.gleba : ""}</p>
          <p>{p.nome} · código {codigoDaProposta(p.slug)}</p>
          <p>Apresentada em {dataBr(p.dataProposta)} · válida até {dataBr(p.validade)}</p>
        </div>
      </header>
      {p.ficticia && <p className="resumo-ficticio">Exemplo com dados fictícios. Não é uma proposta real.</p>}
      <p className="resumo-ressalva">
        Este resumo é informativo e <strong>não tem valor de compromisso</strong>. Os números são estimativas feitas na data da proposta e podem variar.
        As condições definitivas são as do instrumento que as partes assinarem.
      </p>

      <h2>Proposta da Young (valores de referência)</h2>
      <table>
        <tbody>
          <tr><td>Empreendimento</td><td>{p.tipo === "loteamento" ? "Loteamento residencial" : "Condomínio fechado de lotes"}{p.fases.length > 1 ? `, em ${p.fases.length} fases` : ""}</td></tr>
          <tr><td>Participação do proprietário em permuta</td><td>{pct(p.permutaPct)}</td></tr>
          <tr><td>Área da gleba</td><td>{hectares(p.areaGlebaM2)} ({m2(p.areaGlebaM2)})</td></tr>
          <tr><td>Aproveitamento em lotes</td><td>{pct(ref.aproveitamento)}</td></tr>
          <tr><td>Tamanho médio do lote</td><td>{m2(ref.tamanhoLote)}</td></tr>
          <tr><td>Valor de venda por m² de lote</td><td>{reais(ref.valorM2)}</td></tr>
          <tr><td>Valor médio do lote</td><td>{reais(prRef.valorLote)}</td></tr>
          <tr><td>Total de lotes</td><td>{inteiro(prRef.lotes)}</td></tr>
          <tr><td>Lotes do proprietário (permuta física)</td><td>{inteiro(prRef.lotesProprietario)}</td></tr>
          <tr><td>Valor estimado dos lotes do proprietário</td><td>{reais(prRef.vgvProprietario)}</td></tr>
        </tbody>
      </table>

      {comFinanceira && (
        <>
          <h2>Permuta financeira: repasses estimados, em reais de hoje</h2>
          <table>
            <thead><tr><th>Cenário</th><th>Vendas no lançamento</th><th>Prazo de vendas</th><th>Primeiro repasse</th><th>Último repasse</th><th className="num">Total estimado</th></tr></thead>
            <tbody>
              {cenarios.map(({ k, v, f }) => (
                <tr key={k}>
                  <td>{NOME_CENARIO[k]}</td><td>{pct(v.lancPct, 0)}</td><td>{meses(f.mesesDeVenda)}</td><td>{mes(f.primeiroMes)}</td><td>{mes(f.ultimoMes)}</td>
                  <td className="num">{reais(f.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <p className="resumo-nota">
        Licenciamento estimado em {meses(lic)}; início das vendas previsto para {mes(lic)}.
        {comFinanceira && ` Deduções na permuta financeira: taxa de administração de ${pct2(p.deducoes.taxaAdm)}, comissão de venda de ${pct2(p.deducoes.comissao)}, impostos de ${pct2(impostoTotal(p.deducoes))} (${REGIME_CURTO[p.deducoes.regime]})${outrasDeducoes(p.deducoes).map((o) => `, ${o.nome.toLowerCase()} de ${pct2(o.pct ?? 0)} ${o.base === "venda" ? "do valor da venda" : "do recebido"}`).join("")}.${deducoesSemPercentual(p.deducoes).length ? ` Sem percentual definido e fora destas projeções: ${deducoesSemPercentual(p.deducoes).map((o) => o.nome.toLowerCase()).join(", ")}.` : ""}`}
        {comFinanceira && p.distratos ? " A projeção considera distratos estimados: parte das vendas é desfeita e o lote é vendido de novo." : ""}
      </p>
      {comIntermediacao && (
        <p className="resumo-nota"><strong>{tx("condicoes.intermediacao.titulo")}.</strong> {tx("condicoes.intermediacao.texto")}</p>
      )}

      {sim && (
        <div className="resumo-sim">
          <h2>Simulação feita pelo proprietário em {dataBr(hojeIso())}</h2>
          <p>
            <strong>Não faz parte da proposta.</strong> Os valores abaixo foram escolhidos pelo proprietário nas réguas da página, dentro dos limites definidos pela Young,
            e servem só para estudo. Valem os valores de referência acima.
          </p>
          <table>
            <tbody>
              <tr><td>Aproveitamento em lotes</td><td>{pct(c.a.aproveitamento)}</td></tr>
              <tr><td>Tamanho médio do lote</td><td>{m2(c.a.tamanhoLote)}</td></tr>
              <tr><td>Valor de venda por m² de lote</td><td>{reais(c.a.valorM2)}</td></tr>
              <tr><td>Valor médio do lote</td><td>{reais(c.pr.valorLote)}</td></tr>
              <tr><td>Total de lotes / lotes do proprietário</td><td>{inteiro(c.pr.lotes)} / {inteiro(c.pr.lotesProprietario)}</td></tr>
              <tr><td>Valor estimado dos lotes do proprietário</td><td>{reais(c.pr.vgvProprietario)}</td></tr>
              {comFinanceira && (
                <>
                  <tr><td>Vendas consideradas (cenário {NOME_CENARIO[c.cenario].toLowerCase()}{c.velocidadeMexida ? ", velocidade alterada" : ""})</td><td>{pct(c.venda.lancPct, 0)} no lançamento; resto em {meses(rSim.prazoMeses)}</td></tr>
                  <tr><td>Permuta financeira: total estimado, em reais de hoje</td><td>{reais(sim.total)}</td></tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      )}

      <footer>
        <p>{p.responsavel.nome}{p.responsavel.cargo ? " · " + p.responsavel.cargo : ""}{p.responsavel.contato ? " · " + p.responsavel.contato : ""}</p>
        <p>Young Empreendimentos · youngempreendimentos.com.br</p>
      </footer>
    </div>
  );
}
