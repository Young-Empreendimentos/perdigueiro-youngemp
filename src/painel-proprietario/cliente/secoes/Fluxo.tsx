import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { decimal, inteiro, lotes as fLotes, meses, mesCurto, NOME_CENARIO, pct, pct2, reais, reaisCurto } from "../../formato";
import { mesDeIndice, indiceMes } from "../../motor/motor";
import {
  comLancamento, comRitmo, corrigirPeloIpca, fluxoFinanceira, impostoTotal, limitesDeVelocidade, mesesLicenciamento, porAno, REGIME_CURTO, ritmo,
} from "../../proposta/calculo";
import type { Cenario } from "../../proposta/tipos";
import type { Contexto } from "../contexto";
import { Bloco, T } from "../edicao";
import { GraficoAnual, type BarraAno } from "../Grafico";
import { Numero, Regua, Secao, Segmentado } from "../pecas";

const soma = (v: number[]) => v.reduce((x, y) => x + y, 0);
type Modo = "financeira" | "fisica";

export function Fluxo({ c }: { c: Contexto }) {
  const { p, a, pr } = c;
  const temFinanceira = c.ve("fluxo.financeira"), temFisica = c.ve("fluxo.fisica");
  const [escolhido, setModo] = useState<Modo>("financeira");
  const modo: Modo = escolhido === "financeira" ? (temFinanceira ? "financeira" : "fisica") : temFisica ? "fisica" : "financeira";
  const [acumulado, setAcumulado] = useState(false);
  const lic = mesesLicenciamento(p.cronograma);
  const base = indiceMes(p.dataProposta.slice(0, 7));
  const mes = (t: number) => mesCurto(mesDeIndice(base + t));

  const f = useMemo(() => fluxoFinanceira(p, a, c.venda), [p, a, c.venda]);
  const comIpca = c.ipca && p.ipcaAno !== null && c.ve("fluxo.ipca");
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
  const imp = impostoTotal(p.deducoes);

  let acMeses = 0;
  const etapas = p.cronograma.map((e) => ({ ...e, fim: (acMeses += Math.max(0, Math.round(e.meses))) }));

  return (
    <Secao id="fluxo" numero="04">
      <Bloco id="fluxo.licenciamento" className="bloco">
        <T k="fluxo.licenciamento.titulo" como="h3" />
        <T k="fluxo.licenciamento.texto" como="p" className="suave" />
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
        <T k="fluxo.licenciamento.aviso" como="p" className="aviso neutro" />
      </Bloco>

      {(temFinanceira || temFisica) && (
        <div className="bloco">
          <T k="fluxo.recebe.titulo" como="h3" />
          {temFinanceira && temFisica && (
            <Segmentado<Modo>
              rotulo="Tipo de permuta" valor={modo} onChange={setModo}
              opcoes={[{ id: "financeira", nome: "Permuta financeira" }, { id: "fisica", nome: "Permuta física" }]}
            />
          )}

          {modo === "fisica" ? (
            <Bloco id="fluxo.fisica" className="painel">
              <T k="fluxo.fisica.texto" como="p" className="leitura" v={{ lotesProprietario: fLotes(pr.lotesProprietario), valorProprietario: reaisCurto(pr.vgvProprietario) }} />
              <ol className="passos">
                {[1, 2, 3, 4].map((n) => (
                  <li key={n}><T k={`fluxo.fisica.passo${n}.titulo`} como="strong" /><T k={`fluxo.fisica.passo${n}.texto`} /></li>
                ))}
              </ol>
            </Bloco>
          ) : (
            <Bloco id="fluxo.financeira" className="painel">
              <div className="linha-controles">
                <Segmentado
                  rotulo="Cenário de vendas" valor={c.cenario} onChange={(v: Cenario) => c.setCenario(v)}
                  opcoes={(["pessimista", "realista", "otimista"] as const).map((k) => ({ id: k, nome: NOME_CENARIO[k] }))}
                />
                {p.ipcaAno !== null && (
                  <Bloco id="fluxo.ipca" como="label" className="chave">
                    <input type="checkbox" checked={c.ipca} onChange={(e) => c.setIpca(e.target.checked)} />
                    <span>Corrigir pelo IPCA estimado ({pct(p.ipcaAno)} ao ano)</span>
                  </Bloco>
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

              <Bloco id="fluxo.velocidade" className="velocidade">
                <T k="fluxo.velocidade.titulo" como="h4" />
                <p className="suave">
                  No cenário {NOME_CENARIO[c.cenario].toLowerCase()}: {pct(refVenda.lancPct, 0)} dos lotes no lançamento e {decimal(rRef.vendasMes)} por mês depois. <T k="fluxo.velocidade.texto" />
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
              </Bloco>

              <Bloco id="fluxo.deducoes" className="deducoes">
                <T k="fluxo.deducoes.titulo" como="h4" />
                <T k="fluxo.deducoes.texto" como="p" className="suave" />
                <table className="conta">
                  <tbody>
                    <tr><td>Sua participação nos recebimentos ({pct(p.permutaPct)})</td><td className="num">{reais(f.bruto)}</td></tr>
                    <tr><td>Impostos ({pct2(imp)} do recebido, {REGIME_CURTO[p.deducoes.regime]})</td><td className="num">− {reais(f.imposto)}</td></tr>
                    <tr><td>Comissão de venda ({pct2(p.deducoes.comissao)} do valor do lote)</td><td className="num">− {reais(f.comissao)}</td></tr>
                    <tr><td>Taxa de administração ({pct2(p.deducoes.taxaAdm)})</td><td className="num">− {reais(f.taxaAdm)}</td></tr>
                    <tr className="total"><td>Você recebe</td><td className="num">{reais(f.total)}</td></tr>
                  </tbody>
                </table>
              </Bloco>
              <T k={c.simulando ? "proposta.aviso.simulacao" : "fluxo.financeira.aviso"} como="p" className={"aviso " + (c.simulando ? "simulacao" : "neutro")} />
            </Bloco>
          )}
        </div>
      )}

      {temFinanceira && temFisica && (
        <Bloco id="fluxo.comparacao" className="bloco">
          <T k="fluxo.comparacao.titulo" como="h3" />
          <div className="comparacao">
            <div className={"comp" + (modo === "fisica" ? " ativa" : "")}>
              <h4>Permuta física</h4>
              <strong className="comp-valor">{fLotes(pr.lotesProprietario)}</strong>
              <span className="comp-nota">valor estimado de {reaisCurto(pr.vgvProprietario)}, a preço à vista</span>
              <dl>
                <dt>Quando</dt><dd>Lotes em seu nome ao fim do licenciamento ({mes(lic)}).</dd>
                <dt>Quem vende</dt><T k="fluxo.comparacao.fisica.quem" como="dd" />
                <dt>Custos de venda</dt><T k="fluxo.comparacao.fisica.custos" como="dd" />
                <dt>Para quem é</dt><T k="fluxo.comparacao.fisica.perfil" como="dd" />
              </dl>
            </div>
            <div className={"comp" + (modo === "financeira" ? " ativa" : "")}>
              <h4>Permuta financeira</h4>
              <strong className="comp-valor">{reaisCurto(f.total)}</strong>
              <span className="comp-nota">total estimado no cenário {NOME_CENARIO[c.cenario].toLowerCase()}, em reais de hoje</span>
              <dl>
                <dt>Quando</dt><dd>Repasses mensais conforme os compradores pagam{f.primeiroMes !== null && f.ultimoMes !== null ? `, de ${mes(f.primeiroMes)} a ${mes(f.ultimoMes)}` : ""}.</dd>
                <dt>Quem vende</dt><T k="fluxo.comparacao.financeira.quem" como="dd" />
                <dt>Custos de venda</dt><T k="fluxo.comparacao.financeira.custos" como="dd" />
                <dt>Para quem é</dt><T k="fluxo.comparacao.financeira.perfil" como="dd" />
              </dl>
            </div>
          </div>
          <T k="fluxo.comparacao.aviso" como="p" className="aviso neutro" />
        </Bloco>
      )}
    </Secao>
  );
}
