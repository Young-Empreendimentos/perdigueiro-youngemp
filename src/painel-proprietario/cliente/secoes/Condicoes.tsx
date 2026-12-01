/* Condições da proposta: validade, estruturas jurídicas, deduções, comercialização, assessoria tributária e avisos.
   Os textos padrão vêm da carta-proposta modelo de novos negócios (ver proposta/textos.ts). */
import { dataBr, pct, pct2 } from "../../formato";
import { impostoTotal, NOME_REGIME } from "../../proposta/calculo";
import type { PacoteCliente } from "../../proposta/tipos";
import { Bloco, T } from "../edicao";
import { Secao } from "../pecas";

export function Condicoes({ p }: { p: PacoteCliente }) {
  const i = p.deducoes.impostos;
  const ret = p.deducoes.regime === "ret";
  const maiorPrazo = Math.max(0, ...p.cenarios.realista.financiamentos.map((f) => f.parcelas));
  const juros = Math.max(0, ...p.cenarios.realista.financiamentos.map((f) => f.jurosAno));
  return (
    <Secao id="condicoes" numero="05">
      <Bloco id="condicoes.validade" className="validade">
        <span>Proposta válida até</span>
        <strong>{dataBr(p.validade)}</strong>
        <em>Apresentada em {dataBr(p.dataProposta)}</em>
      </Bloco>

      <Bloco id="condicoes.estrutura" className="bloco">
        <T k="condicoes.estrutura.titulo" como="h3" />
        <T k="condicoes.estrutura.texto" como="p" className="suave" />
        <div className="opcoes">
          {[1, 2].map((n) => (
            <article key={n}>
              <span className="opcao-n">Opção {n}</span>
              <T k={`condicoes.estrutura.opcao${n}.titulo`} como="h4" />
              <T k={`condicoes.estrutura.opcao${n}.p1`} como="p" />
              <T k={`condicoes.estrutura.opcao${n}.p2`} como="p" />
            </article>
          ))}
        </div>
      </Bloco>

      <Bloco id="condicoes.deducoes" className="bloco">
        <T k="condicoes.deducoes.titulo" como="h3" />
        <T k="condicoes.deducoes.texto" como="p" className="suave" />
        <div className="tabela-rolavel">
          <table>
            <tbody>
              <tr><td>Taxa de administração</td><td className="num">{pct2(p.deducoes.taxaAdm)}</td></tr>
              <tr><td>Comissão de venda</td><td className="num">{pct2(p.deducoes.comissao)}</td></tr>
              <tr className="total"><td>Impostos · regime: {NOME_REGIME[p.deducoes.regime]}{ret ? "" : "¹"}</td><td className="num">{pct2(impostoTotal(p.deducoes))}</td></tr>
              {!ret && (
                <>
                  <tr className="sub"><td>PIS</td><td className="num">{pct2(i.pis)}</td></tr>
                  <tr className="sub"><td>COFINS</td><td className="num">{pct2(i.cofins)}</td></tr>
                  <tr className="sub"><td>CSLL</td><td className="num">{pct2(i.csll)}</td></tr>
                  <tr className="sub"><td>IRPJ</td><td className="num">{pct2(i.irpj)}</td></tr>
                  {i.irpjAdicional > 0 && <tr className="sub"><td>Adicional de IRPJ¹</td><td className="num">{pct2(i.irpjAdicional)}</td></tr>}
                </>
              )}
            </tbody>
          </table>
        </div>
        {ret
          ? <T k="condicoes.deducoes.nota-ret" como="p" className="rodape-tabela" />
          : i.irpjAdicional > 0 && <p className="rodape-tabela">¹ <T k="condicoes.deducoes.nota-adicional" /></p>}
      </Bloco>

      <Bloco id="condicoes.comercializacao" className="bloco prosa">
        <T k="condicoes.comercializacao.titulo" como="h3" />
        <T k="condicoes.comercializacao.p1" como="p" />
        {maiorPrazo > 0 && <T k="condicoes.comercializacao.p2" como="p" v={{ parcelas: maiorPrazo, juros: pct(juros) }} />}
      </Bloco>

      <Bloco id="condicoes.tributaria" className="bloco prosa">
        <T k="condicoes.tributaria.titulo" como="h3" />
        <T k="condicoes.tributaria.texto" como="p" />
      </Bloco>

      <Bloco id="condicoes.avisos" className="bloco avisos">
        <T k="condicoes.avisos.titulo" como="h3" />
        <ul>
          {[1, 2, 3, 4].map((n) => <T key={n} k={`condicoes.avisos.${n}`} como="li" />)}
        </ul>
      </Bloco>
    </Secao>
  );
}
