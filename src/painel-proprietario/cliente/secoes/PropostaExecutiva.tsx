import { Check, CircleHelp, RotateCcw, Wrench } from "lucide-react";
import { hectares, inteiro, lotes, m2, pct, reais, reaisCurto } from "../../formato";
import { custosDeObra } from "../../proposta/calculo";
import type { SituacaoRegularizacao } from "../../proposta/tipos";
import type { Contexto } from "../contexto";
import { Aviso, Numero, Regua, Secao } from "../pecas";

const TIPO = { loteamento: "loteamento residencial", condominio: "condomínio fechado de lotes" } as const;
const SITUACAO: Record<SituacaoRegularizacao, { nome: string; classe: string }> = {
  necessaria: { nome: "Necessária", classe: "fazer" },
  nao_necessaria: { nome: "Não é necessária", classe: "ok" },
  a_verificar: { nome: "A verificar", classe: "ver" },
};

export function PropostaExecutiva({ c }: { c: Contexto }) {
  const { p, a, pr, prRef } = c;
  const custos = p.custos ? custosDeObra(p.custos, pr) : null;
  return (
    <Secao
      id="proposta" numero="02" titulo="A proposta"
      resumo={`Desenvolver um ${TIPO[p.tipo]} na sua área, com pagamento por permuta: ${pct(p.permutaPct)} do empreendimento para o proprietário.`}
    >
      <div className="fatos">
        <div><span>Área da gleba</span><strong>{hectares(p.areaGlebaM2)}</strong><em>{m2(p.areaGlebaM2)}</em></div>
        <div><span>Participação em permuta</span><strong>{pct(p.permutaPct)}</strong><em>sobre as vendas dos lotes</em></div>
        <div><span>Empreendimento</span><strong>{p.tipo === "loteamento" ? "Loteamento" : "Condomínio"}</strong><em>{p.fases.length > 1 ? `em ${p.fases.length} fases` : "em fase única"}</em></div>
      </div>

      <div className="simulador">
        <div className="simulador-reguas">
          <h3>Simule o projeto</h3>
          <p className="suave">As réguas começam nos valores estudados pela Young e vão até os limites que consideramos viáveis para a área.</p>
          <Regua
            rotulo="Aproveitamento da área" valor={a.aproveitamento} faixa={p.aproveitamento} passo={0.005} formato={(v) => pct(v)}
            onChange={(v) => c.mudar({ aproveitamento: v })} ajuda="Parte da gleba que vira lote. O restante são ruas, áreas verdes e áreas institucionais."
          />
          <Regua rotulo="Tamanho médio do lote" valor={a.tamanhoLote} faixa={p.tamanhoLote} passo={5} formato={m2} onChange={(v) => c.mudar({ tamanhoLote: v })} />
          <Regua rotulo="Valor médio de venda do lote" valor={a.valorLote} faixa={p.valorLote} passo={1000} formato={reais} onChange={(v) => c.mudar({ valorLote: v })} />
          <button type="button" className="botao-contorno" onClick={c.redefinir} disabled={!c.simulando}>
            <RotateCcw size={16} aria-hidden="true" /> Redefinir para o padrão
          </button>
        </div>

        <div className="simulador-saida" aria-live="polite">
          {c.reguasMexidas && <span className="etiqueta-sim">Simulação</span>}
          <Numero rotulo="Total de lotes" valor={inteiro(pr.lotes)} nota={c.reguasMexidas ? `referência Young: ${inteiro(prRef.lotes)}` : `${m2(pr.areaVendavel)} de área em lotes`} />
          <Numero rotulo="Lotes do proprietário" valor={inteiro(pr.lotesProprietario)} nota={c.reguasMexidas ? `referência Young: ${inteiro(prRef.lotesProprietario)}` : `${pct(p.permutaPct)} dos lotes, arredondado`} />
          <Numero destaque rotulo="Valor estimado da sua parte" valor={reaisCurto(pr.vgvProprietario)} nota={c.reguasMexidas ? `referência Young: ${reaisCurto(prRef.vgvProprietario)}` : `${lotes(pr.lotesProprietario)} × ${reais(a.valorLote)}`} />
          <Numero rotulo="Valor estimado por hectare" valor={reais(pr.porHectare)} nota={`${reais(pr.valorM2)} por m² de lote`} />
        </div>
      </div>
      {c.reguasMexidas ? (
        <Aviso tom="simulacao">Você está vendo uma simulação. A proposta da Young é a dos valores de referência; use "Redefinir para o padrão" para voltar a eles.</Aviso>
      ) : (
        <Aviso>Valores em reais de hoje, com os lotes a preço à vista. São estimativas: o número de lotes e os preços dependem do projeto urbanístico e do mercado no lançamento.</Aviso>
      )}

      {pr.fases.length > 1 && (
        <div className="bloco">
          <h3>Fases</h3>
          <div className="tabela-rolavel">
            <table>
              <thead><tr><th>Fase</th><th className="num">Lotes</th><th className="num">Lotes do proprietário</th><th className="num">Início das vendas</th></tr></thead>
              <tbody>
                {pr.fases.map((f) => (
                  <tr key={f.nome}><td>{f.nome}</td><td className="num">{inteiro(f.lotes)}</td><td className="num">{inteiro(f.lotesProprietario)}</td><td className="num">{f.defasagem ? `${f.defasagem} meses depois da primeira` : "com o registro"}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {p.regularizacoes.length > 0 && (
        <div className="bloco">
          <h3>Regularizações da área</h3>
          <p className="suave">O que precisa estar em ordem na matrícula para o empreendimento avançar. A Young acompanha cada item com a família e seus assessores.</p>
          <ul className="checklist">
            {p.regularizacoes.map((r) => {
              const s = SITUACAO[r.situacao];
              return (
                <li key={r.item} className={s.classe}>
                  <span className="check-icone" aria-hidden="true">
                    {r.situacao === "nao_necessaria" ? <Check size={16} /> : r.situacao === "necessaria" ? <Wrench size={15} /> : <CircleHelp size={16} />}
                  </span>
                  <div>
                    <strong>{r.item}</strong>
                    <span>{s.nome}{r.nota ? ". " + r.nota : ""}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {p.custos && custos && (
        <div className="bloco">
          <h3>Custos estimados de obra</h3>
          <p className="suave">
            Estimativa do investimento em infraestrutura, por conta da Young{p.custos.cidadeReferencia ? `, com base em orçamento recente para ${p.custos.cidadeReferencia}` : ""}.
            {p.tipo === "condominio" ? " Em condomínio entram também portaria, cercamento e equipamentos comuns." : ""}
          </p>
          <div className="tabela-rolavel">
            <table>
              <tbody>
                <tr><td>Número de lotes</td><td className="num">{inteiro(pr.lotes)}</td></tr>
                <tr><td>Tamanho médio do lote</td><td className="num">{m2(a.tamanhoLote)}</td></tr>
                <tr><td>Infraestrutura</td><td className="num">{reais(custos.infraestrutura)}</td></tr>
                {custos.obrasEspeciais > 0 && <tr><td>Obras especiais{p.custos.notaObrasEspeciais ? "¹" : ""}</td><td className="num">{reais(custos.obrasEspeciais)}</td></tr>}
                <tr className="total"><td>Orçamento estimado total</td><td className="num">{reais(custos.total)}</td></tr>
                <tr><td>Custo estimado por lote</td><td className="num">{reais(custos.porLote)}</td></tr>
              </tbody>
            </table>
          </div>
          {custos.obrasEspeciais > 0 && p.custos.notaObrasEspeciais && <p className="rodape-tabela">¹ {p.custos.notaObrasEspeciais}</p>}
        </div>
      )}
    </Secao>
  );
}
