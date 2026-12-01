import { Check, CircleHelp, RotateCcw, Wrench } from "lucide-react";
import { hectares, inteiro, lotes, m2, pct, reais, reaisCurto } from "../../formato";
import { custosDeObra } from "../../proposta/calculo";
import type { SituacaoRegularizacao } from "../../proposta/tipos";
import type { Contexto } from "../contexto";
import { Bloco, T, useTexto } from "../edicao";
import { Numero, Regua, Secao } from "../pecas";

const SITUACAO: Record<SituacaoRegularizacao, { texto: string; classe: string }> = {
  necessaria: { texto: "proposta.regularizacoes.necessaria", classe: "fazer" },
  nao_necessaria: { texto: "proposta.regularizacoes.nao-necessaria", classe: "ok" },
  a_verificar: { texto: "proposta.regularizacoes.a-verificar", classe: "ver" },
};

export function PropostaExecutiva({ c }: { c: Contexto }) {
  const { p, a, pr, prRef } = c;
  const tx = useTexto();
  const custos = p.custos ? custosDeObra(p.custos, pr) : null;
  const comReguas = c.ve("proposta.simulador");
  // Com a régua mexida, a nota de cada número passa a mostrar o valor de referência da Young.
  const referencia = (valor: string) => <T k="simulacao.referencia" v={{ valor }} />;
  const saida = (
    <div className="simulador-saida" aria-live="polite">
      {c.reguasMexidas && <T k="simulacao.etiqueta" className="etiqueta-sim" />}
      <Numero rotulo={<T k="proposta.numero.lotes" />} valor={inteiro(pr.lotes)} nota={c.reguasMexidas ? referencia(inteiro(prRef.lotes)) : <T k="proposta.numero.lotes.nota" v={{ areaLotes: m2(pr.areaVendavel) }} />} />
      <Numero rotulo={<T k="proposta.numero.lotes-proprietario" />} valor={inteiro(pr.lotesProprietario)} nota={c.reguasMexidas ? referencia(inteiro(prRef.lotesProprietario)) : <T k="proposta.numero.lotes-proprietario.nota" />} />
      <Numero
        destaque rotulo={<T k="proposta.numero.valor" />} valor={reaisCurto(pr.vgvProprietario)}
        nota={c.reguasMexidas ? referencia(reaisCurto(prRef.vgvProprietario)) : <T k="proposta.numero.valor.nota" v={{ lotesProprietario: lotes(pr.lotesProprietario), valorLote: reais(pr.valorLote) }} />}
      />
      <Numero rotulo={<T k="proposta.numero.lote" />} valor={reais(pr.valorLote)} nota={<T k="proposta.numero.lote.nota" v={{ tamanho: m2(a.tamanhoLote), valorM2: reais(a.valorM2) }} />} />
      <Numero rotulo={<T k="proposta.numero.hectare" />} valor={reais(pr.porHectare)} />
    </div>
  );
  return (
    <Secao id="proposta" numero="02">
      <Bloco id="proposta.fatos" className="fatos">
        <div><T k="proposta.fatos.area" /><strong>{hectares(p.areaGlebaM2)}</strong><em>{m2(p.areaGlebaM2)}</em></div>
        <div><T k="proposta.fatos.permuta" /><strong>{pct(p.permutaPct)}</strong><T k="proposta.fatos.permuta.nota" como="em" /></div>
        <div>
          <T k="proposta.fatos.tipo" />
          <T k={p.tipo === "loteamento" ? "proposta.fatos.loteamento" : "proposta.fatos.condominio"} como="strong" />
          {p.fases.length > 1 ? <T k="proposta.fatos.fases" como="em" v={{ fases: p.fases.length }} /> : <T k="proposta.fatos.fase-unica" como="em" />}
        </div>
      </Bloco>

      <div className={"simulador" + (comReguas ? "" : " sem-reguas")}>
        <Bloco id="proposta.simulador" className="simulador-reguas">
          <T k="proposta.simulador.titulo" como="h3" />
          <T k="proposta.simulador.texto" como="p" className="suave" />
          <Regua
            rotulo={tx("proposta.regua.aproveitamento")} valor={a.aproveitamento} faixa={p.aproveitamento} passo={0.005} formato={(v) => pct(v)}
            onChange={(v) => c.mudar({ aproveitamento: v })} ajuda={<T k="proposta.simulador.aproveitamento" />}
          />
          <Regua rotulo={tx("proposta.regua.tamanho")} valor={a.tamanhoLote} faixa={p.tamanhoLote} passo={5} formato={m2} onChange={(v) => c.mudar({ tamanhoLote: v })} />
          <Regua
            rotulo={tx("proposta.regua.valor")} valor={a.valorM2} faixa={p.valorM2} passo={5} formato={(v) => reais(v) + "/m²"} formatoPe={reais}
            onChange={(v) => c.mudar({ valorM2: v })} ajuda={<T k="proposta.simulador.valor" />}
          />
          <button type="button" className="botao-contorno" onClick={c.redefinir} disabled={!c.simulando}>
            <RotateCcw size={16} aria-hidden="true" /> {tx("simulacao.redefinir")}
          </button>
        </Bloco>
        {saida}
      </div>
      <T k={c.reguasMexidas ? "proposta.aviso.simulacao" : "proposta.aviso"} como="p" className={"aviso " + (c.reguasMexidas ? "simulacao" : "neutro")} />

      {pr.fases.length > 1 && (
        <Bloco id="proposta.fases" className="bloco">
          <T k="proposta.fases.titulo" como="h3" />
          <div className="tabela-rolavel">
            <table>
              <thead>
                <tr>
                  <T k="proposta.fases.col.fase" como="th" /><T k="proposta.fases.col.lotes" como="th" className="num" />
                  <T k="proposta.fases.col.proprietario" como="th" className="num" /><T k="proposta.fases.col.inicio" como="th" className="num" />
                </tr>
              </thead>
              <tbody>
                {pr.fases.map((f) => (
                  <tr key={f.nome}>
                    <td>{f.nome}</td><td className="num">{inteiro(f.lotes)}</td><td className="num">{inteiro(f.lotesProprietario)}</td>
                    {f.defasagem ? <T k="proposta.fases.depois" como="td" className="num" v={{ meses: f.defasagem }} /> : <T k="proposta.fases.registro" como="td" className="num" />}
                  </tr>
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
                    <span>{tx(s.texto)}{r.nota ? ". " + r.nota : ""}</span>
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
            {p.custos.cidadeReferencia && <> <T k="proposta.custos.base" v={{ cidadeReferencia: p.custos.cidadeReferencia }} /></>}
            {p.tipo === "condominio" && <> <T k="proposta.custos.condominio" /></>}
          </p>
          <div className="tabela-rolavel">
            <table>
              <tbody>
                <tr><T k="proposta.custos.linha.lotes" como="td" /><td className="num">{inteiro(pr.lotes)}</td></tr>
                <tr><T k="proposta.custos.linha.tamanho" como="td" /><td className="num">{m2(a.tamanhoLote)}</td></tr>
                <tr><T k="proposta.custos.linha.infra" como="td" /><td className="num">{reais(custos.infraestrutura)}</td></tr>
                {custos.obrasEspeciais > 0 && <tr><td><T k="proposta.custos.linha.especiais" />{p.custos.notaObrasEspeciais ? "¹" : ""}</td><td className="num">{reais(custos.obrasEspeciais)}</td></tr>}
                <tr className="total"><T k="proposta.custos.linha.total" como="td" /><td className="num">{reais(custos.total)}</td></tr>
                <tr><T k="proposta.custos.linha.por-lote" como="td" /><td className="num">{reais(custos.porLote)}</td></tr>
              </tbody>
            </table>
          </div>
          {custos.obrasEspeciais > 0 && p.custos.notaObrasEspeciais && <p className="rodape-tabela">¹ {p.custos.notaObrasEspeciais}</p>}
        </Bloco>
      )}
    </Secao>
  );
}
