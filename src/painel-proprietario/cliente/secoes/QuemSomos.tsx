import { Play } from "lucide-react";
import { inteiro, pct } from "../../formato";
import type { PacoteCliente } from "../../proposta/tipos";
import { Secao } from "../pecas";

export function QuemSomos({ p }: { p: PacoteCliente }) {
  const i = p.institucional;
  return (
    <Secao id="quem-somos" numero="01" titulo="Quem somos" resumo="Urbanizadora gaúcha, com loteamentos, bairros planejados e condomínios fechados em todo o Rio Grande do Sul.">
      <div className="duas-colunas">
        <div className="prosa">
          {i.apresentacao.map((t, k) => <p key={k}>{t}</p>)}
          {i.cidades.length > 0 && (
            <p className="suave">Projetos em desenvolvimento em {i.cidades.slice(0, -1).join(", ")} e {i.cidades[i.cidades.length - 1]}.</p>
          )}
        </div>
        <div className="indicadores">
          {i.indicadores.map((x) => (
            <div key={x.rotulo} className="indicador">
              <strong>{x.valor}</strong>
              <span>{x.rotulo}</span>
            </div>
          ))}
          {i.seloGptw && (
            <div className="selo-gptw">
              <strong>Great Place To Work</strong>
              <span>Empresa certificada</span>
            </div>
          )}
        </div>
      </div>

      {i.lancamentos.length > 0 && (
        <div className="bloco">
          <h3>Vendas no lançamento</h3>
          <p className="suave">Lotes vendidos em até 30 dias depois do evento de lançamento de cada empreendimento.</p>
          <ul className="lancamentos">
            {i.lancamentos.map((l) => {
              const parte = l.lotes > 0 ? l.vendasLancamento / l.lotes : 0;
              return (
                <li key={l.nome}>
                  <div className="lanc-topo">
                    <div>
                      <strong>{l.nome}</strong>
                      <span className="suave">{l.cidade} · {l.ano}</span>
                    </div>
                    <span className="lanc-pct">{pct(parte, 0)}</span>
                  </div>
                  <div className="medidor" role="img" aria-label={`${inteiro(l.vendasLancamento)} de ${inteiro(l.lotes)} lotes vendidos no lançamento`}>
                    <span style={{ width: `${Math.min(100, parte * 100)}%` }} />
                  </div>
                  <div className="lanc-pe">
                    <span>{inteiro(l.vendasLancamento)} de {inteiro(l.lotes)} lotes</span>
                    {l.video && (
                      <a href={l.video} target="_blank" rel="noopener noreferrer"><Play size={14} aria-hidden="true" /> Vídeo do lançamento</a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {i.portfolio.length > 0 && (
        <div className="bloco">
          <h3>Empreendimentos</h3>
          <ul className="portfolio">
            {i.portfolio.map((e) => (
              <li key={e.nome}>
                <strong>{e.nome}</strong>
                {e.cidade && <span>{e.cidade}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Secao>
  );
}
