import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { decimal, inteiro, lotes as fLotes, meses, mesCurto, NOME_CENARIO, pct, pct2, reais, reaisCurto } from "../../formato";
import { mesDeIndice, indiceMes } from "../../motor/motor";
import {
  comLancamento, comRitmo, corrigirPeloIpca, ETAPA_OBRAS, fluxoFinanceira, impostoTotal, limitesDeVelocidade, mesesLicenciamento, porAno, ritmo,
} from "../../proposta/calculo";
import type { Cenario } from "../../proposta/tipos";
import type { Contexto } from "../contexto";
import { GraficoAnual, type BarraAno } from "../Grafico";
import { Aviso, Numero, Regua, Secao, Segmentado } from "../pecas";

const soma = (v: number[]) => v.reduce((x, y) => x + y, 0);

export function Fluxo({ c }: { c: Contexto }) {
  const { p, a, pr } = c;
  const [modo, setModo] = useState<"financeira" | "fisica">("financeira");
  const [acumulado, setAcumulado] = useState(false);
  const lic = mesesLicenciamento(p.cronograma);
  const base = indiceMes(p.dataProposta.slice(0, 7));
  const mes = (t: number) => mesCurto(mesDeIndice(base + t));

  const f = useMemo(() => fluxoFinanceira(p, a, c.venda), [p, a, c.venda]);
  const comIpca = c.ipca && p.ipcaAno !== null;
  const mensal = useMemo(() => (comIpca ? corrigirPeloIpca(f.mensal, p.ipcaAno as number) : f.mensal), [f, comIpca, p.ipcaAno]);
  const total = soma(mensal);
  // Quanto chega nos cinco primeiros anos de vendas: mostra a diferença de velocidade entre os cenários,
  // que o total sozinho esconde (venda mais lenta e mais financiada soma mais juros no total).
  const cinco = soma(mensal.slice(0, lic + 60));
  const barras: BarraAno[] = useMemo(() => {
    let ac = 0;
    return porAno(mensal).map((v, i) => ({ ano: i + 1, periodo: `${mes(i * 12)} a ${mes(i * 12 + 11)}`, valor: v, acumulado: (ac += v) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mensal, base]);

  const lim = limitesDeVelocidade(p.cenarios, pr.lotes);
  const r = ritmo(c.venda, pr.lotes);
  const refVenda = p.cenarios[c.cenario], rRef = ritmo(refVenda, pr.lotes);
  const mudarLancamento = (v: number) => {
    let n = comLancamento(c.venda, v, pr.lotes);
    const novo = ritmo(n, pr.lotes).vendasMes;
    if (novo < lim.ritmoMin || novo > lim.ritmoMax) n = comRitmo(n, Math.min(lim.ritmoMax, Math.max(lim.ritmoMin, novo)));
    c.setVenda(n);
  };
  const imp = impostoTotal(p.deducoes.impostos);

  let acMeses = 0;
  const etapas = p.cronograma.map((e) => ({ ...e, fim: (acMeses += Math.max(0, Math.round(e.meses))) }));
  const obras = etapas.find((e) => e.nome.includes(ETAPA_OBRAS));

  return (
    <Secao id="fluxo" numero="04" titulo="Liquidez e fluxo" resumo="Quando o empreendimento começa a vender e como a sua parte chega até você, em lotes ou em dinheiro.">
      <div className="bloco">
        <h3>Antes das vendas: licenciamento</h3>
        <p className="suave">
          Do aceite da proposta ao registro do loteamento estimamos {meses(lic)}. As vendas só começam depois do registro, como manda a Lei 6.766/79
          {obras ? `; as obras podem começar no ${obras.fim}º mês, com o alvará` : ""}.
        </p>
        <ol className="cronograma">
          {etapas.map((e, i) => (
            <li key={i}>
              <span className="crono-n">{i + 1}</span>
              <span className="crono-nome">{e.nome}</span>
              <span className="crono-dur">{meses(e.meses)}</span>
              <span className="crono-barra" aria-hidden="true">
                <i style={{ left: `${lic ? ((e.fim - e.meses) / lic) * 100 : 0}%`, width: `${lic ? (e.meses / lic) * 100 : 0}%` }} />
              </span>
            </li>
          ))}
        </ol>
        <p className="crono-total"><strong>Total estimado: {meses(lic)}</strong> · início das vendas previsto para {mes(lic)}</p>
        <Aviso>Prazos estimados com base em outros licenciamentos da Young. Dependem de prefeitura, órgãos ambientais, concessionárias e cartório.</Aviso>
      </div>

      <div className="bloco">
        <h3>Como você recebe</h3>
        <Segmentado
          rotulo="Tipo de permuta" valor={modo} onChange={(v) => setModo(v as "financeira" | "fisica")}
          opcoes={[{ id: "financeira", nome: "Permuta financeira" }, { id: "fisica", nome: "Permuta física" }]}
        />

        {modo === "fisica" ? (
          <div className="painel">
            <p className="leitura">
              Você recebe <strong>{fLotes(pr.lotesProprietario)}</strong> com matrícula em seu nome, com valor estimado de <strong>{reaisCurto(pr.vgvProprietario)}</strong> a
              preço à vista de lançamento. Pode vendê-los no lançamento, aos poucos ou guardá-los como patrimônio.
            </p>
            <ol className="passos">
              <li><strong>Escritura de promessa de permuta</strong><span>Formaliza o negócio. A área continua sendo sua.</span></li>
              <li><strong>Licenciamento</strong><span>A promessa é averbada na matrícula no início do licenciamento, que leva cerca de {meses(lic)}.</span></li>
              <li><strong>Parcelamento do solo</strong><span>Registro no Cartório de Registro de Imóveis; a permuta definitiva acontece junto.</span></li>
              <li><strong>Matrículas individuais</strong><span>Cada lote sai com matrícula própria, em seu nome ou em nome da Young, previsto para {mes(lic)}.</span></li>
            </ol>
          </div>
        ) : (
          <div className="painel">
            <div className="linha-controles">
              <Segmentado
                rotulo="Cenário de vendas" valor={c.cenario} onChange={(v: Cenario) => c.setCenario(v)}
                opcoes={(["pessimista", "realista", "otimista"] as const).map((k) => ({ id: k, nome: NOME_CENARIO[k] }))}
              />
              {p.ipcaAno !== null && (
                <label className="chave">
                  <input type="checkbox" checked={c.ipca} onChange={(e) => c.setIpca(e.target.checked)} />
                  <span>Corrigir pelo IPCA estimado ({pct(p.ipcaAno)} ao ano)</span>
                </label>
              )}
            </div>

            <div className="numeros">
              <Numero destaque rotulo={comIpca ? "Total a receber, corrigido" : "Total a receber"} valor={reaisCurto(total)} nota={comIpca ? `${reaisCurto(f.total)} em reais de hoje` : "em reais de hoje"} />
              <Numero rotulo="Primeiro repasse" valor={f.primeiroMes !== null ? mes(f.primeiroMes) : "—"} nota={`${meses(lic)} depois do aceite`} />
              <Numero rotulo="Último repasse" valor={f.ultimoMes !== null ? mes(f.ultimoMes) : "—"} nota={`vendas em ${meses(f.mesesDeVenda)}`} />
              <Numero rotulo="Nos 5 primeiros anos de vendas" valor={reaisCurto(cinco)} nota={total > 0 ? `${pct(cinco / total, 0)} do total` : undefined} />
            </div>

            <div className="grafico-topo">
              <h4>{acumulado ? "Recebimentos acumulados" : "Recebimentos por ano"}{comIpca ? ", corrigidos pelo IPCA" : ", em reais de hoje"}</h4>
              <Segmentado rotulo="Visão do gráfico" valor={acumulado ? "ac" : "ano"} onChange={(v) => setAcumulado(v === "ac")} opcoes={[{ id: "ano", nome: "Por ano" }, { id: "ac", nome: "Acumulado" }]} />
            </div>
            <GraficoAnual barras={barras} acumulado={acumulado} licenciamentoMeses={lic} />
            <details className="detalhe">
              <summary>Ver em tabela</summary>
              <div className="tabela-rolavel">
                <table>
                  <thead><tr><th>Ano</th><th>Período</th><th className="num">Recebimento</th><th className="num">Acumulado</th></tr></thead>
                  <tbody>
                    {barras.map((b) => (
                      <tr key={b.ano}><td>{b.ano}</td><td>{b.periodo}</td><td className="num">{reais(b.valor)}</td><td className="num">{reais(b.acumulado)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            <div className="velocidade">
              <h4>Velocidade de venda</h4>
              <p className="suave">
                No cenário {NOME_CENARIO[c.cenario].toLowerCase()}: {pct(refVenda.lancPct, 0)} dos lotes no lançamento e {decimal(rRef.vendasMes)} por mês depois.
                Ao mudar um, o outro se ajusta. Os limites vão do cenário pessimista ao otimista.
              </p>
              <Regua
                rotulo="Vendas no lançamento" valor={c.venda.lancPct} passo={0.01} formato={(v) => `${pct(v, 0)} (${inteiro(pr.lotes * v)} lotes)`} formatoPe={(v) => pct(v, 0)}
                faixa={{ ref: refVenda.lancPct, min: lim.lancMin, max: lim.lancMax }} onChange={mudarLancamento}
              />
              <Regua
                rotulo="Lotes vendidos por mês, depois" valor={Math.min(lim.ritmoMax, Math.max(lim.ritmoMin, r.vendasMes))} passo={0.1} formato={(v) => decimal(v) + " por mês"} formatoPe={decimal}
                faixa={{ ref: rRef.vendasMes, min: lim.ritmoMin, max: lim.ritmoMax }} onChange={(v) => c.setVenda(comRitmo(c.venda, v))}
              />
              <p className="velocidade-saida">
                Todos os {inteiro(pr.lotes)} lotes vendidos em <strong>{meses(r.prazoMeses + 1)}</strong>
                {c.velocidadeMexida && (
                  <button type="button" className="botao-texto" onClick={() => c.setVenda(null)}><RotateCcw size={14} aria-hidden="true" /> voltar ao cenário</button>
                )}
              </p>
            </div>

            <div className="deducoes">
              <h4>Do valor recebido até a sua parte</h4>
              <p className="suave">A Young recebe as vendas, paga as despesas de gestão e repassa a sua parte líquida. Valores do período todo, em reais de hoje.</p>
              <table className="conta">
                <tbody>
                  <tr><td>Sua participação nos recebimentos ({pct(p.permutaPct)})</td><td className="num">{reais(f.bruto)}</td></tr>
                  <tr><td>Impostos ({pct2(imp)} do recebido)</td><td className="num">− {reais(f.imposto)}</td></tr>
                  <tr><td>Comissão de venda ({pct2(p.deducoes.comissao)} do valor do lote)</td><td className="num">− {reais(f.comissao)}</td></tr>
                  <tr><td>Taxa de administração ({pct2(p.deducoes.taxaAdm)})</td><td className="num">− {reais(f.taxaAdm)}</td></tr>
                  <tr className="total"><td>Você recebe</td><td className="num">{reais(f.total)}</td></tr>
                </tbody>
              </table>
            </div>
            {c.simulando ? (
              <Aviso tom="simulacao">Simulação: algum valor está fora da referência da Young. A proposta vale pelos valores de referência.</Aviso>
            ) : (
              <Aviso>
                Projeção, não promessa de resultado. Os repasses incluem os juros do financiamento aos compradores e dependem do ritmo de vendas e da adimplência.
                {comIpca ? " A correção pelo IPCA é uma estimativa." : " As parcelas são corrigidas pela inflação: em valores nominais, os repasses tendem a ser maiores."}
              </Aviso>
            )}
          </div>
        )}
      </div>

      <div className="bloco">
        <h3>As duas permutas, lado a lado</h3>
        <div className="comparacao">
          <div className={"comp" + (modo === "fisica" ? " ativa" : "")}>
            <h4>Permuta física</h4>
            <strong className="comp-valor">{fLotes(pr.lotesProprietario)}</strong>
            <span className="comp-nota">valor estimado de {reaisCurto(pr.vgvProprietario)}, a preço à vista</span>
            <dl>
              <dt>Quando</dt><dd>Lotes em seu nome ao fim do licenciamento ({mes(lic)}).</dd>
              <dt>Quem vende</dt><dd>Você, quando e como quiser. Também pode guardar os lotes.</dd>
              <dt>Custos de venda</dt><dd>Por sua conta: corretagem, cobrança e impostos sobre as suas vendas.</dd>
              <dt>Para quem é</dt><dd>Quem quer patrimônio em imóveis e liberdade para decidir o momento de vender.</dd>
            </dl>
          </div>
          <div className={"comp" + (modo === "financeira" ? " ativa" : "")}>
            <h4>Permuta financeira</h4>
            <strong className="comp-valor">{reaisCurto(f.total)}</strong>
            <span className="comp-nota">total estimado no cenário {NOME_CENARIO[c.cenario].toLowerCase()}, em reais de hoje</span>
            <dl>
              <dt>Quando</dt><dd>Repasses mensais conforme os compradores pagam{f.primeiroMes !== null && f.ultimoMes !== null ? `, de ${mes(f.primeiroMes)} a ${mes(f.ultimoMes)}` : ""}.</dd>
              <dt>Quem vende</dt><dd>A Young cuida de vendas, contratos, cobrança e carteira.</dd>
              <dt>Custos de venda</dt><dd>Já descontados do repasse: impostos, comissão e taxa de administração.</dd>
              <dt>Para quem é</dt><dd>Quem prefere renda ao longo do tempo, com os juros do financiamento, sem cuidar da gestão.</dd>
            </dl>
          </div>
        </div>
        <Aviso>
          Os dois valores partem das mesmas premissas e não são diretamente comparáveis: o da permuta física é o valor dos lotes à vista, antes dos custos
          de venda, que ficam com você; o da permuta financeira já vem líquido de impostos, comissão e administração, inclui os juros pagos pelos compradores
          e chega ao longo de anos.
        </Aviso>
      </div>
    </Secao>
  );
}
