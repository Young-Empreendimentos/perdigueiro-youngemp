import { MapPin, Play } from "lucide-react";
import { enumerar, inteiro, pct } from "../../formato";
import type { PacoteCliente } from "../../proposta/tipos";
import { Bloco, T, useTexto } from "../edicao";
import { MapaEmpreendimentos } from "../MapaEmpreendimentos";
import { Secao } from "../pecas";

export function QuemSomos({ p }: { p: PacoteCliente }) {
  const i = p.institucional;
  const tx = useTexto();
  const noMapa = i.portfolio.filter((e) => typeof e.lat === "number" && typeof e.lng === "number")
    .map((e) => ({ nome: e.nome, cidade: e.cidade, lat: e.lat as number, lng: e.lng as number, link: e.mapa ?? "" }));
  return (
    <Secao id="quem-somos" numero="01">
      <div className="duas-colunas">
        <Bloco id="quem-somos.apresentacao" className="prosa">
          {i.apresentacao.map((t, k) => <p key={k}>{t}</p>)}
          {i.cidades.length > 0 && <T k="quem-somos.cidades" v={{ cidades: enumerar(i.cidades) }} como="p" className="suave" />}
        </Bloco>
        <div className="indicadores">
          {i.indicadores.length > 0 && (
            <Bloco id="quem-somos.indicadores" className="indicadores-grade">
              {i.indicadores.map((x) => (
                <div key={x.rotulo} className="indicador">
                  <strong>{x.valor}</strong>
                  <span>{x.rotulo}</span>
                </div>
              ))}
            </Bloco>
          )}
          {i.seloGptw && (
            <Bloco id="quem-somos.selo" className={"selo-gptw" + (i.seloGptwImagem ? " com-imagem" : "")}>
              {i.seloGptwImagem && <img src={i.seloGptwImagem} alt="Selo Great Place To Work" loading="lazy" />}
              <div>
                <T k="quem-somos.selo.titulo" como="strong" />
                <T k="quem-somos.selo.texto" />
              </div>
            </Bloco>
          )}
        </div>
      </div>

      {i.lancamentos.length > 0 && (
        <Bloco id="quem-somos.lancamentos" className="bloco">
          <T k="quem-somos.lancamentos.titulo" como="h3" />
          <T k="quem-somos.lancamentos.texto" como="p" className="suave" />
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
                    <T k="quem-somos.lancamentos.linha" v={{ vendidos: inteiro(l.vendasLancamento), total: inteiro(l.lotes) }} />
                    {l.video && (
                      <a href={l.video} target="_blank" rel="noopener noreferrer"><Play size={14} aria-hidden="true" /> {tx("quem-somos.lancamentos.video")}</a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Bloco>
      )}

      {i.portfolio.length > 0 && (
        <Bloco id="quem-somos.portfolio" className="bloco">
          <T k="quem-somos.portfolio.titulo" como="h3" />
          <ul className={"portfolio" + (i.portfolio.some((e) => e.foto) ? " com-fotos" : "")}>
            {i.portfolio.map((e) => (
              <li key={e.nome} className={e.foto ? "com-foto" : ""}>
                {e.foto && <img src={e.foto} alt={"Vista aérea de " + e.nome} loading="lazy" />}
                <div>
                  <strong>{e.nome}</strong>
                  {e.cidade && <span>{e.cidade}</span>}
                  {e.mapa && <a className="portfolio-link" href={e.mapa} target="_blank" rel="noopener noreferrer"><MapPin size={13} aria-hidden="true" /> {tx("quem-somos.portfolio.link")}</a>}
                </div>
              </li>
            ))}
          </ul>
        </Bloco>
      )}

      {noMapa.length > 0 && (
        <Bloco id="quem-somos.mapa" className="bloco">
          <T k="quem-somos.mapa.titulo" como="h3" />
          <T k="quem-somos.mapa.texto" como="p" className="suave" />
          <MapaEmpreendimentos pontos={noMapa} />
        </Bloco>
      )}
    </Secao>
  );
}
