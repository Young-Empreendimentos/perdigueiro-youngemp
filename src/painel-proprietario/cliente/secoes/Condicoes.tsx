/* Condições da proposta: validade, estruturas jurídicas, deduções, comercialização, assessoria tributária e avisos.
   Os textos vêm da carta-proposta modelo de novos negócios. */
import { dataBr, pct, pct2 } from "../../formato";
import { impostoTotal } from "../../proposta/calculo";
import type { PacoteCliente } from "../../proposta/tipos";
import { Secao } from "../pecas";

export function Condicoes({ p }: { p: PacoteCliente }) {
  const i = p.deducoes.impostos;
  const maiorPrazo = Math.max(0, ...p.cenarios.realista.financiamentos.map((f) => f.parcelas));
  const juros = Math.max(0, ...p.cenarios.realista.financiamentos.map((f) => f.jurosAno));
  return (
    <Secao id="condicoes" numero="05" titulo="Condições" resumo="Como o negócio é formalizado, o que é descontado na permuta financeira e até quando esta proposta vale.">
      <div className="validade">
        <span>Proposta válida até</span>
        <strong>{dataBr(p.validade)}</strong>
        <em>Apresentada em {dataBr(p.dataProposta)}</em>
      </div>

      <div className="bloco">
        <h3>Estrutura jurídica</h3>
        <p className="suave">A Young trabalha nos dois formatos. A escolha é sua, com a orientação dos seus assessores.</p>
        <div className="opcoes">
          <article>
            <span className="opcao-n">Opção 1</span>
            <h4>Permuta física: escritura de permuta</h4>
            <p>
              Lavra-se a escritura de promessa de permuta. Você continua proprietário do imóvel até o fim do licenciamento, e a promessa é averbada na matrícula
              quando o licenciamento começa. A permuta definitiva acontece junto com o registro do parcelamento do solo no Cartório de Registro de Imóveis.
            </p>
            <p>
              Concluído o licenciamento, os lotes de cada parte têm matrículas emitidas em nome de cada proprietário. Os seus ficam sob sua propriedade e posse:
              você decide se os coloca à venda no lançamento ou não, conforme a sua estratégia patrimonial.
            </p>
          </article>
          <article>
            <span className="opcao-n">Opção 2</span>
            <h4>Permuta financeira: sociedade em conta de participação (SCP)</h4>
            <p>
              Em vez de receber lotes, você recebe o seu percentual por repasses, à medida que os lotes são vendidos e as parcelas, pagas. Constitui-se uma SCP
              com acordo de sócios: você como sócio participante e a SPE controlada pela Young como sócia ostensiva.
            </p>
            <p>
              Você participa dos resultados do empreendimento sem cuidar de vendas e recebíveis. A sua parte é um percentual dos recebimentos líquidos, depois
              dos custos de administração, dos impostos e das comissões.
            </p>
          </article>
        </div>
      </div>

      <div className="bloco">
        <h3>Deduções na permuta financeira</h3>
        <p className="suave">
          Na permuta financeira a Young recebe as vendas de todos os lotes e assume a gestão: atendimento, cobrança, honorários advocatícios, emolumentos,
          cartórios e registros, impostos, taxas, roçadas e assessoria contábil. O repasse é a receita recebida no período menos as deduções abaixo.
        </p>
        <div className="tabela-rolavel">
          <table>
            <tbody>
              <tr><td>Taxa de administração</td><td className="num">{pct2(p.deducoes.taxaAdm)}</td></tr>
              <tr><td>Comissão de venda</td><td className="num">{pct2(p.deducoes.comissao)}</td></tr>
              <tr className="total"><td>Impostos</td><td className="num">{pct2(impostoTotal(i))}</td></tr>
              <tr className="sub"><td>PIS</td><td className="num">{pct2(i.pis)}</td></tr>
              <tr className="sub"><td>COFINS</td><td className="num">{pct2(i.cofins)}</td></tr>
              <tr className="sub"><td>CSLL</td><td className="num">{pct2(i.csll)}</td></tr>
              <tr className="sub"><td>IRPJ</td><td className="num">{pct2(i.irpj)}</td></tr>
              {i.irpjAdicional > 0 && <tr className="sub"><td>Adicional de IRPJ¹</td><td className="num">{pct2(i.irpjAdicional)}</td></tr>}
            </tbody>
          </table>
        </div>
        {i.irpjAdicional > 0 && (
          <p className="rodape-tabela">¹ O adicional incide sobre o lucro presumido que passa de R$ 60 mil no trimestre, por isso varia. Usamos a alíquota superior no cálculo.</p>
        )}
      </div>

      <div className="bloco prosa">
        <h3>Comercialização</h3>
        <p>
          Propomos um pré-lançamento de cerca de 45 dias antes do lançamento de cada fase, com equipe de vendas própria da Young e parceria com as principais
          imobiliárias da região. A equipe própria tem dado velocidade às vendas nos nossos lançamentos no interior do Rio Grande do Sul.
        </p>
        {maiorPrazo > 0 && (
          <p>
            Nas condições de pagamento, trabalhamos no mínimo com o que o mercado oferece hoje: financiamento direto em até {maiorPrazo} parcelas
            {juros > 0 ? `, com juros de ${pct(juros)} ao ano mais correção monetária` : ""}. As condições são ajustadas na estratégia de lançamento.
          </p>
        )}
        <h3>Assessoria tributária</h3>
        <p>
          Nossos profissionais e parceiros acompanham a família e seus assessores em cada etapa, para construir em conjunto o melhor planejamento tributário,
          sempre dentro do que a lei permite.
        </p>
      </div>

      <div className="bloco avisos">
        <h3>Sobre os números desta página</h3>
        <ul>
          <li>São estimativas e projeções feitas na data da proposta. Dependem do cenário econômico, do mercado local, do projeto urbanístico e das particularidades do terreno, e podem variar para cima ou para baixo.</li>
          <li>Os valores estão em reais de hoje, salvo quando a correção pelo IPCA está ligada. A correção é uma estimativa.</li>
          <li>As simulações feitas nas réguas servem para você explorar possibilidades. A proposta da Young é a dos valores de referência.</li>
          <li>Esta página não é contrato. As condições definitivas são as do instrumento que as partes assinarem.</li>
        </ul>
      </div>
    </Secao>
  );
}
