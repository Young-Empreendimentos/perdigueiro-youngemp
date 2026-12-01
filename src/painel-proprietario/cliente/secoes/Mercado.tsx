import { dataBr, enumerar, m2, meses, pct, reais, reaisCentavos } from "../../formato";
import { aderencia, termometro } from "../../proposta/calculo";
import type { Contexto } from "../contexto";
import { Mapa } from "../Mapa";
import { Aviso, Secao } from "../pecas";

export function Mercado({ c }: { c: Contexto }) {
  const { p, a, pr } = c;
  const amostras = p.mercado?.amostras ?? [];
  const t = termometro(amostras, pr.valorM2);
  const ad = aderencia(a.valorLote, p.aderencia, p.conversaoJuros);
  const ordem = [...p.aderencia.classes].sort((x, y) => y.rendaRef - x.rendaRef);
  return (
    <Secao id="mercado" numero="03" titulo="Visão de mercado" resumo="Quanto os lotes da região custam hoje, onde o projeto se encaixa e que famílias conseguem comprar.">
      {p.mercado && (
        <>
          <div className="bloco">
            <h3>Referências na região</h3>
            <p className="suave">{p.mercado.nome}{p.mercado.data ? `, levantada em ${dataBr(p.mercado.data)}` : ""}: {amostras.length} ofertas pesquisadas pela Young.</p>
            <Mapa amostras={amostras} gleba={p.lat !== null && p.lng !== null ? { lat: p.lat, lng: p.lng } : null} nomeGleba={p.gleba || "Área da proposta"} />
          </div>

          {t && (
            <div className="bloco">
              <h3>Termômetro de preço</h3>
              <p className="suave">Valor por m² de lote: do menor ao maior encontrado na pesquisa, e onde fica o valor médio desta proposta.</p>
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
                  ? `Com lote de ${m2(a.tamanhoLote)} a ${reais(a.valorLote)}, o projeto fica ${pr.valorM2 <= t.mediana ? "na metade de baixo" : "na metade de cima"} da faixa de preços da região.`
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
            </div>
          )}
        </>
      )}

      <div className="bloco">
        <h3>Quem consegue comprar</h3>
        <p className="suave">
          Financiamento direto com a Young, com entrada de {pct(p.aderencia.entradaPct)}, saldo em {meses(p.aderencia.prazoMeses)}, juros de {pct(p.aderencia.jurosAno)} ao ano
          mais correção monetária, e parcela de até {pct(p.aderencia.comprometimento)} da renda da família.
        </p>
        <ol className="escada">
          <li><span>Valor do lote</span><strong>{reais(a.valorLote)}</strong></li>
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
        <Aviso>Classes de renda: {p.aderencia.fonteClasses}. É um estudo prévio de mercado; a precificação final é definida perto do lançamento.</Aviso>
      </div>
    </Secao>
  );
}
