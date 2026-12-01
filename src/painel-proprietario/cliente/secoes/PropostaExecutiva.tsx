import { Check, CircleHelp, RotateCcw, Wrench } from "lucide-react";
import { hectares, inteiro, lotes, m2, pct, reais, reaisCurto } from "../../formato";
import { custosDeObra } from "../../proposta/calculo";
import type { SituacaoRegularizacao } from "../../proposta/tipos";
import type { Contexto } from "../contexto";
import { Bloco, T } from "../edicao";
import { Numero, Regua, Secao } from "../pecas";

const SITUACAO: Record<SituacaoRegularizacao, { nome: string; classe: string }> = {
  necessaria: { nome: "Necessária", classe: "fazer" },
  nao_necessaria: { nome: "Não é necessária", classe: "ok" },
  a_verificar: { nome: "A verificar", classe: "ver" },
};

export function PropostaExecutiva({ c }: { c: Contexto }) {
  const { p, a, pr, prRef } = c;
  const custos = p.custos ? custosDeObra(p.custos, pr) : null;
  const comReguas = c.ve("proposta.simulador");
  const saida = (
    <div className="simulador-saida" aria-live="polite">
      {c.reguasMexidas && <span className="etiqueta-sim">Simulação</span>}
      <Numero rotulo="Total de lotes" valor={inteiro(pr.lotes)} nota={c.reguasMexidas ? `referência Young: ${inteiro(prRef.lotes)}` : `${m2(pr.areaVendavel)} de área em lotes`} />
      <Numero rotulo="Lotes do proprietário" valor={inteiro(pr.lotesProprietario)} nota={c.reguasMexidas ? `referência Young: ${inteiro(prRef.lotesProprietario)}` : `${pct(p.permutaPct)} dos lotes, arredondado`} />
      <Numero destaque rotulo="Valor estimado da sua parte" valor={reaisCurto(pr.vgvProprietario)} nota={c.reguasMexidas ? `referência Young: ${reaisCurto(prRef.vgvProprietario)}` : `${lotes(pr.lotesProprietario)} × ${reais(pr.valorLote)}`} />
      <Numero rotulo="Valor médio do lote" valor={reais(pr.valorLote)} nota={`${m2(a.tamanhoLote)} × ${reais(a.valorM2)} por m²`} />
      <Numero rotulo="Valor estimado por hectare" valor={reais(pr.porHectare)} />
    </div>
  );
  return (
    <Secao id="proposta" numero="02">
      <Bloco id="proposta.fatos" className="fatos">
        <div><span>Área da gleba</span><strong>{hectares(p.areaGlebaM2)}</strong><em>{m2(p.areaGlebaM2)}</em></div>
        <div><span>Participação em permuta</span><strong>{pct(p.permutaPct)}</strong><em>sobre as vendas dos lotes</em></div>
        <div><span>Empreendimento</span><strong>{p.tipo === "loteamento" ? "Loteamento" : "Condomínio"}</strong><em>{p.fases.length > 1 ? `em ${p.fases.length} fases` : "em fase única"}</em></div>
      </Bloco>

      <div className={"simulador" + (comReguas ? "" : " sem-reguas")}>
        <Bloco id="proposta.simulador" className="simulador-reguas">
          <T k="proposta.simulador.titulo" como="h3" />
          <T k="proposta.simulador.texto" como="p" className="suave" />
          <Regua
            rotulo="Aproveitamento da área" valor={a.aproveitamento} faixa={p.aproveitamento} passo={0.005} formato={(v) => pct(v)}
            onChange={(v) => c.mudar({ aproveitamento: v })} ajuda={<T k="proposta.simulador.aproveitamento" />}
          />
          <Regua rotulo="Tamanho médio do lote" valor={a.tamanhoLote} faixa={p.tamanhoLote} passo={5} formato={m2} onChange={(v) => c.mudar({ tamanhoLote: v })} />
          <Regua
            rotulo="Valor do m² de lote" valor={a.valorM2} faixa={p.valorM2} passo={5} formato={(v) => reais(v) + "/m²"} formatoPe={reais}
            onChange={(v) => c.mudar({ valorM2: v })} ajuda={<T k="proposta.simulador.valor" />}
          />
          <button type="button" className="botao-contorno" onClick={c.redefinir} disabled={!c.simulando}>
            <RotateCcw size={16} aria-hidden="true" /> Redefinir para o padrão
          </button>
        </Bloco>
        {saida}
      </div>
      <T k={c.reguasMexidas ? "proposta.aviso.simulacao" : "proposta.aviso"} como="p" className={"aviso " + (c.reguasMexidas ? "simulacao" : "neutro")} />

      {pr.fases.length > 1 && (
        <Bloco id="proposta.fases" className="bloco">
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
        </Bloco>
      )}

      {p.regularizacoes.length > 0 && (
        <Bloco id="proposta.regularizacoes" className="bloco">
          <T k="proposta.regularizacoes.titulo" como="h3" />
          <T k="proposta.regularizacoes.texto" como="p" className="suave" />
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
        </Bloco>
      )}

      {p.custos && custos && (
        <Bloco id="proposta.custos" className="bloco">
          <T k="proposta.custos.titulo" como="h3" />
          <p className="suave">
            <T k="proposta.custos.texto" />
            {p.custos.cidadeReferencia ? ` Base: orçamento recente para ${p.custos.cidadeReferencia}.` : ""}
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
        </Bloco>
      )}
    </Secao>
  );
}
