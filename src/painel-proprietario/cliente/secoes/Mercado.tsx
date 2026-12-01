import { dataBr, enumerar, m2, meses, pct, reais, reaisCentavos } from "../../formato";
import { aderencia, termometro } from "../../proposta/calculo";
import type { Contexto } from "../contexto";
import { Bloco, T } from "../edicao";
import { Mapa } from "../Mapa";
import { Secao } from "../pecas";

export function Mercado({ c }: { c: Contexto }) {
  const { p, a, pr } = c;
  const amostras = p.mercado?.amostras ?? [];
  const t = termometro(amostras, pr.valorM2);
  const ad = aderencia(pr.valorLote, p.aderencia);
  const ordem = [...p.aderencia.classes].sort((x, y) => y.rendaRef - x.rendaRef);
  return (
    <Secao id="mercado" numero="03">
      {p.mercado && (
        <Bloco id="mercado.mapa" className="bloco">
          <T k="mercado.mapa.titulo" como="h3" />
          <p className="suave">{p.mercado.nome}{p.mercado.data ? `, levantada em ${dataBr(p.mercado.data)}` : ""}: {amostras.length} ofertas pesquisadas pela Young.</p>
          <Mapa amostras={amostras} gleba={p.lat !== null && p.lng !== null ? { lat: p.lat, lng: p.lng } : null} nomeGleba={p.gleba || "Área da proposta"} />
        </Bloco>
      )}

      {p.mercado && t && (
        <Bloco id="mercado.termometro" className="bloco">
          <T k="mercado.termometro.titulo" como="h3" />
          <T k="mercado.termometro.texto" como="p" className="suave" />
          <div className="termometro" role="img" aria-label={`Valor da proposta: ${reais(pr.valorM2)} por m². Pesquisa: de ${reais(t.piso)} a ${reais(t.teto)} por m².`}>
            <div className="termo-trilho">
              <span className="termo-mediana" style={{ left: `${t.teto > t.piso ? ((t.mediana - t.piso) / (t.teto - t.piso)) * 100 : 50}%` }} />
              <span className="termo-marca" style={{ left: `${t.posicao * 100}%` }}>
                <b>{reais(pr.valorM2)}/m²</b>
              </span>
            </div>
            <div className="termo-pes">
              <span><em>Piso</em>{reais(t.piso)}/m²</span>
              <span className="centro"><em>Mediana</em>{reais(t.mediana)}/m²</span>
              <span className="direita"><em>Teto</em>{reais(t.teto)}/m²</span>
            </div>
          </div>
          <p className="leitura">
            {t.situacao === "dentro"
              ? `Com lote de ${m2(a.tamanhoLote)} a ${reais(pr.valorLote)}, o projeto fica ${pr.valorM2 <= t.mediana ? "na metade de baixo" : "na metade de cima"} da faixa de preços da região.`
              : t.situacao === "abaixo"
                ? "O valor simulado fica abaixo do menor preço por m² encontrado na pesquisa."
                : "O valor simulado fica acima do maior preço por m² encontrado na pesquisa."}
          </p>
          <details className="detalhe">
            <summary>Ver as {amostras.length} referências</summary>
            <div className="tabela-rolavel">
              <table>
                <thead><tr><th>Referência</th><th>Tipo</th><th className="num">Preço</th><th className="num">Tamanho</th><th className="num">R$/m²</th><th>Condições</th></tr></thead>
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
          <li><span>Valor do lote</span><strong>{reais(pr.valorLote)}</strong></li>
          <li><span>Parcela mensal</span><strong>{reaisCentavos(ad.parcela)}</strong></li>
          <li><span>Renda familiar mínima</span><strong>{reais(ad.rendaMinima)}</strong></li>
        </ol>
        <div className="classes" role="img" aria-label={`Classes atendidas: ${enumerar(ad.classes)}${ad.classeParcial ? " e parte da " + ad.classeParcial : ""}`}>
          {ordem.map((k) => (
            <span key={k.nome} className={ad.classes.includes(k.nome) ? "cheia" : ad.classeParcial === k.nome ? "parcial" : ""}>{k.nome}</span>
          ))}
        </div>
        <p className="leitura">
          {ad.classes.length
            ? `Nesse valor, o lote alcança famílias ${ad.classes.length > 1 ? "das classes" : "da classe"} ${enumerar(ad.classes)}${ad.classeParcial ? ` e parte da classe ${ad.classeParcial}` : ""}.`
            : ad.classeParcial ? `Nesse valor, o lote alcança apenas parte da classe ${ad.classeParcial}.` : ""}
        </p>
        <T k="mercado.aderencia.aviso" como="p" className="aviso neutro" v={{ fonte: p.aderencia.fonteClasses }} />
      </Bloco>
    </Secao>
  );
}
