import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { decimal, inteiro, lotes as fLotes, meses, mesCurto, pct, reaisCurto } from "../../formato";
import { mesDeIndice, indiceMes } from "../../motor/motor";
import {
  comLancamento, comRitmo, corrigirPeloIpca, fluxoFinanceira, limitesDeVelocidade, mesesLicenciamento, porAno, ritmo,
} from "../../proposta/calculo";
import type { Cenario } from "../../proposta/tipos";
import type { Contexto } from "../contexto";
import { Bloco, T, useTexto } from "../edicao";
import { GraficoAnual, type BarraAno } from "../Grafico";
import { PlanilhaFluxo, PremissasCenarios } from "../PlanilhaFluxo";
import { Numero, Regua, Secao, Segmentado } from "../pecas";

const soma = (v: number[]) => v.reduce((x, y) => x + y, 0);
type Modo = "financeira" | "fisica";

export function Fluxo({ c }: { c: Contexto }) {
  const { p, a, pr } = c;
  const tx = useTexto();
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
  const nomeCenario = tx("fluxo.cenario." + c.cenario);
  const corrigir = (serie: number[]) => (comIpca ? corrigirPeloIpca(serie, p.ipcaAno as number) : serie);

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
        <T k="fluxo.licenciamento.total" como="p" className="crono-total" />
        <T k="fluxo.licenciamento.aviso" como="p" className="aviso neutro" />
      </Bloco>

      {(temFinanceira || temFisica) && (
        <div className="bloco">
          <T k="fluxo.recebe.titulo" como="h3" />
          {temFinanceira && temFisica && (
            <Segmentado<Modo>
              rotulo={tx("fluxo.recebe.titulo")} valor={modo} onChange={setModo}
              opcoes={[{ id: "financeira", nome: tx("fluxo.modo.financeira") }, { id: "fisica", nome: tx("fluxo.modo.fisica") }]}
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
                  rotulo={tx("fluxo.premissas.titulo")} valor={c.cenario} onChange={(v: Cenario) => c.setCenario(v)}
                  opcoes={(["pessimista", "realista", "otimista"] as const).map((k) => ({ id: k, nome: tx("fluxo.cenario." + k) }))}
                />
                {p.ipcaAno !== null && (
                  <Bloco id="fluxo.ipca" como="label" className="chave">
                    <input type="checkbox" checked={c.ipca} onChange={(e) => c.setIpca(e.target.checked)} />
                    <span>{tx("fluxo.ipca", { ipca: pct(p.ipcaAno) })}</span>
                  </Bloco>
                )}
              </div>

              <Bloco id="fluxo.premissas">
                <PremissasCenarios p={p} a={a} lotes={pr.lotes} cenario={c.cenario} venda={c.venda} mexida={c.velocidadeMexida} mes={mes} />
              </Bloco>

              <div className="numeros">
                <Numero
                  destaque rotulo={<T k={comIpca ? "fluxo.numero.total-corrigido" : "fluxo.numero.total"} />} valor={reaisCurto(total)}
                  nota={comIpca ? <T k="fluxo.numero.total-corrigido.nota" v={{ valor: reaisCurto(f.total) }} /> : <T k="fluxo.numero.total.nota" />}
                />
                <Numero rotulo={<T k="fluxo.numero.primeiro" />} valor={f.primeiroMes !== null ? mes(f.primeiroMes) : "—"} nota={<T k="fluxo.numero.primeiro.nota" />} />
                <Numero rotulo={<T k="fluxo.numero.ultimo" />} valor={f.ultimoMes !== null ? mes(f.ultimoMes) : "—"} nota={<T k="fluxo.numero.ultimo.nota" v={{ prazo: meses(f.mesesDeVenda) }} />} />
                <Numero rotulo={<T k="fluxo.numero.cinco" />} valor={reaisCurto(cinco)} nota={total > 0 ? <T k="fluxo.numero.cinco.nota" v={{ parte: pct(cinco / total, 0) }} /> : undefined} />
              </div>

              <div className="grafico-topo">
                <T k={`fluxo.grafico.${acumulado ? "acumulado" : "ano"}.${comIpca ? "ipca" : "hoje"}`} como="h4" />
                <Segmentado rotulo={tx("fluxo.grafico.ano.hoje")} valor={acumulado ? "ac" : "ano"} onChange={(v) => setAcumulado(v === "ac")} opcoes={[{ id: "ano", nome: tx("fluxo.grafico.opcao.ano") }, { id: "ac", nome: tx("fluxo.grafico.opcao.acumulado") }]} />
              </div>
              <GraficoAnual barras={barras} acumulado={acumulado} licenciamentoMeses={lic} />

              <Bloco id="fluxo.deducoes" className="deducoes">
                <T k="fluxo.deducoes.titulo" como="h4" />
                <T k="fluxo.deducoes.texto" como="p" className="suave" />
                <PlanilhaFluxo p={p} f={f} corrigir={corrigir} corrigido={!!comIpca} mes={mes} />
              </Bloco>

              <Bloco id="fluxo.velocidade" className="velocidade">
                <T k="fluxo.velocidade.titulo" como="h4" />
                <p className="suave">
                  <T k="fluxo.velocidade.cenario" v={{ cenario: nomeCenario.toLowerCase(), lancamento: pct(refVenda.lancPct, 0), ritmo: decimal(rRef.vendasMes) }} /> <T k="fluxo.velocidade.texto" />
                </p>
                <Regua
                  rotulo={tx("fluxo.velocidade.regua.lancamento")} valor={c.venda.lancPct} passo={0.01} formato={(v) => `${pct(v, 0)} (${inteiro(pr.lotes * v)} lotes)`} formatoPe={(v) => pct(v, 0)}
                  faixa={{ ref: refVenda.lancPct, min: lim.lancMin, max: lim.lancMax }} onChange={mudarLancamento}
                />
                <Regua
                  rotulo={tx("fluxo.velocidade.regua.ritmo")} valor={Math.min(lim.ritmoMax, Math.max(lim.ritmoMin, r.vendasMes))} passo={0.1} formato={(v) => decimal(v) + " por mês"} formatoPe={decimal}
                  faixa={{ ref: rRef.vendasMes, min: lim.ritmoMin, max: lim.ritmoMax }} onChange={(v) => c.setVenda(comRitmo(c.venda, v))}
                />
                <p className="velocidade-saida">
                  <T k="fluxo.velocidade.saida" v={{ lotes: inteiro(pr.lotes), prazo: meses(r.prazoMeses + 1) }} />
                  {c.velocidadeMexida && (
                    <button type="button" className="botao-texto" onClick={() => c.setVenda(null)}><RotateCcw size={14} aria-hidden="true" /> {tx("fluxo.velocidade.voltar")}</button>
                  )}
                </p>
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
              <T k="fluxo.comparacao.fisica.titulo" como="h4" />
              <strong className="comp-valor">{fLotes(pr.lotesProprietario)}</strong>
              <T k="fluxo.comparacao.fisica.nota" className="comp-nota" v={{ valorProprietario: reaisCurto(pr.vgvProprietario) }} />
              <dl>
                <T k="fluxo.comparacao.rotulo.quando" como="dt" /><T k="fluxo.comparacao.fisica.quando" como="dd" />
                <T k="fluxo.comparacao.rotulo.quem" como="dt" /><T k="fluxo.comparacao.fisica.quem" como="dd" />
                <T k="fluxo.comparacao.rotulo.custos" como="dt" /><T k="fluxo.comparacao.fisica.custos" como="dd" />
                <T k="fluxo.comparacao.rotulo.perfil" como="dt" /><T k="fluxo.comparacao.fisica.perfil" como="dd" />
              </dl>
            </div>
            <div className={"comp" + (modo === "financeira" ? " ativa" : "")}>
              <T k="fluxo.comparacao.financeira.titulo" como="h4" />
              <strong className="comp-valor">{reaisCurto(f.total)}</strong>
              <T k="fluxo.comparacao.financeira.nota" className="comp-nota" v={{ cenario: nomeCenario.toLowerCase() }} />
              <dl>
                <T k="fluxo.comparacao.rotulo.quando" como="dt" />
                <T k="fluxo.comparacao.financeira.quando" como="dd" v={{ primeiroRepasse: f.primeiroMes !== null ? mes(f.primeiroMes) : "—", ultimoRepasse: f.ultimoMes !== null ? mes(f.ultimoMes) : "—" }} />
                <T k="fluxo.comparacao.rotulo.quem" como="dt" /><T k="fluxo.comparacao.financeira.quem" como="dd" />
                <T k="fluxo.comparacao.rotulo.custos" como="dt" /><T k="fluxo.comparacao.financeira.custos" como="dd" />
                <T k="fluxo.comparacao.rotulo.perfil" como="dt" /><T k="fluxo.comparacao.financeira.perfil" como="dd" />
              </dl>
            </div>
          </div>
          <T k="fluxo.comparacao.aviso" como="p" className="aviso neutro" />
        </Bloco>
      )}
    </Secao>
  );
}
