import { dataBr, enumerar, m2, meses, pct, reais, reaisCentavos } from "../../formato";
import { aderencia, termometro } from "../../proposta/calculo";
import type { Contexto } from "../contexto";
import { Bloco, T, useTexto } from "../edicao";
import { Mapa } from "../Mapa";
import { Secao } from "../pecas";

export function Mercado({ c }: { c: Contexto }) {
  const { p, a, pr } = c;
  const tx = useTexto();
  const amostras = p.mercado?.amostras ?? [];
  const t = termometro(amostras, pr.valorM2);
  const ad = aderencia(pr.valorLote, p.aderencia);
  const ordem = [...p.aderencia.classes].sort((x, y) => y.rendaRef - x.rendaRef);
  // "das classes A e B1 e parte da classe B2": monta-se aqui porque depende de quantas classes o lote alcança.
  const alcance = `${ad.classes.length > 1 ? "das classes" : "da classe"} ${enumerar(ad.classes)}${ad.classeParcial ? ` e parte da classe ${ad.classeParcial}` : ""}`;
  return (
    <Secao id="mercado" numero="03">
      {p.mercado && (
        <Bloco id="mercado.mapa" className="bloco">
          <T k="mercado.mapa.titulo" como="h3" />
          <T
            k={p.mercado.data ? "mercado.mapa.texto" : "mercado.mapa.texto-sem-data"} como="p" className="suave"
            v={{ pesquisa: p.mercado.nome, data: dataBr(p.mercado.data), amostras: amostras.length }}
          />
          <Mapa amostras={amostras} gleba={p.lat !== null && p.lng !== null ? { lat: p.lat, lng: p.lng } : null} nomeGleba={p.gleba || tx("mercado.mapa.gleba")} />
        </Bloco>
      )}

      {p.mercado && t && (
        <Bloco id="mercado.termometro" className="bloco">
          <T k="mercado.termometro.titulo" como="h3" />
          <T k="mercado.termometro.texto" como="p" className="suave" />
          <div className="termometro" role="img" aria-label={`${reais(pr.valorM2)}/m²: ${tx("mercado.termometro.piso")} ${reais(t.piso)}, ${tx("mercado.termometro.teto")} ${reais(t.teto)}`}>
            <div className="termo-trilho">
              <span className="termo-mediana" style={{ left: `${t.teto > t.piso ? ((t.mediana - t.piso) / (t.teto - t.piso)) * 100 : 50}%` }} />
              <span className="termo-marca" style={{ left: `${t.posicao * 100}%` }}>
                <b>{reais(pr.valorM2)}/m²</b>
              </span>
            </div>
            <div className="termo-pes">
              <span><em>{tx("mercado.termometro.piso")}</em>{reais(t.piso)}/m²</span>
              <span className="centro"><em>{tx("mercado.termometro.mediana")}</em>{reais(t.mediana)}/m²</span>
              <span className="direita"><em>{tx("mercado.termometro.teto")}</em>{reais(t.teto)}/m²</span>
            </div>
          </div>
          <T
            k={t.situacao === "dentro" ? (pr.valorM2 <= t.mediana ? "mercado.termometro.dentro-baixo" : "mercado.termometro.dentro-cima") : t.situacao === "abaixo" ? "mercado.termometro.abaixo" : "mercado.termometro.acima"}
            como="p" className="leitura" v={{ tamanho: m2(a.tamanhoLote), valorLote: reais(pr.valorLote) }}
          />
          <details className="detalhe">
            <summary>{tx("mercado.termometro.ver", { amostras: amostras.length })}</summary>
            <div className="tabela-rolavel">
              <table>
                <thead>
                  <tr>
                    <T k="mercado.tabela.col.referencia" como="th" /><T k="mercado.tabela.col.tipo" como="th" />
                    <T k="mercado.tabela.col.preco" como="th" className="num" /><T k="mercado.tabela.col.tamanho" como="th" className="num" />
                    <T k="mercado.tabela.col.m2" como="th" className="num" /><T k="mercado.tabela.col.condicoes" como="th" />
                  </tr>
                </thead>
                <tbody>
                  {amostras.map((x) => (
                    <tr key={x.id}>
                      <td>{x.nome}</td><td>{x.tipo}</td><td className="num">{reais(x.preco)}</td><td className="num">{m2(x.tamanhoM2)}</td>
                      <td className="num">{x.tamanhoM2 > 0 ? reais(x.preco / x.tamanhoM2) : ""}</td><td>{x.condicoes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </Bloco>
      )}

      <Bloco id="mercado.aderencia" className="bloco">
        <T k="mercado.aderencia.titulo" como="h3" />
        <T
          k="mercado.aderencia.texto" como="p" className="suave"
          v={{ entrada: pct(p.aderencia.entradaPct), prazo: meses(p.aderencia.prazoMeses), juros: pct(p.aderencia.jurosAno), comprometimento: pct(p.aderencia.comprometimento) }}
        />
        <ol className="escada">
          <li><T k="mercado.aderencia.lote" /><strong>{reais(pr.valorLote)}</strong></li>
          <li><T k="mercado.aderencia.parcela" /><strong>{reaisCentavos(ad.parcela)}</strong></li>
          <li><T k="mercado.aderencia.renda" /><strong>{reais(ad.rendaMinima)}</strong></li>
        </ol>
        <div className="classes" role="img" aria-label={alcance}>
          {ordem.map((k) => (
            <span key={k.nome} className={ad.classes.includes(k.nome) ? "cheia" : ad.classeParcial === k.nome ? "parcial" : ""}>{k.nome}</span>
          ))}
        </div>
        {ad.classes.length > 0
          ? <T k="mercado.aderencia.leitura" como="p" className="leitura" v={{ alcance }} />
          : ad.classeParcial && <T k="mercado.aderencia.leitura-parcial" como="p" className="leitura" v={{ classe: ad.classeParcial }} />}
        <T k="mercado.aderencia.aviso" como="p" className="aviso neutro" v={{ fonte: p.aderencia.fonteClasses }} />
      </Bloco>
    </Secao>
  );
}
