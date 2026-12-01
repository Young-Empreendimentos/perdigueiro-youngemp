/* Recebimentos do proprietário por ano: barras de uma série só (uma cor), um eixo, com a faixa do
   licenciamento marcada. Toque ou passe o mouse numa barra para ver o valor; há tabela logo abaixo. */
import { useState } from "react";
import { reais, reaisCurto, reaisEixo } from "../formato";
import { useTexto } from "./edicao";
import { useLargura } from "./pecas";

export interface BarraAno { ano: number; periodo: string; valor: number; acumulado: number }

function escala(max: number): number[] {
  if (!(max > 0)) return [0];
  const bruto = max / 4, pot = Math.pow(10, Math.floor(Math.log10(bruto)));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * pot).find((p) => p >= bruto) ?? 10 * pot;
  const v: number[] = [];
  for (let x = 0; x <= max + passo * 0.999; x += passo) v.push(x);
  return v;
}

export function GraficoAnual({ barras, acumulado, licenciamentoMeses }: { barras: BarraAno[]; acumulado: boolean; licenciamentoMeses: number }) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  const [foco, setFoco] = useState<number | null>(null);
  const tx = useTexto();
  const valores = barras.map((b) => (acumulado ? b.acumulado : b.valor));
  const marcas = escala(Math.max(0, ...valores));
  const topo = marcas[marcas.length - 1] || 1;
  const W = Math.max(280, largura), H = W < 480 ? 240 : 300;
  const m = { e: 46, d: 8, t: 26, b: 40 };
  const pw = W - m.e - m.d, ph = H - m.t - m.b;
  const n = Math.max(1, barras.length);
  const passo = pw / n, lb = Math.max(4, Math.min(44, passo - 2));
  const y = (v: number) => m.t + ph - (v / topo) * ph;
  const pular = passo < 30 ? 2 : 1;
  const xLic = m.e + (licenciamentoMeses / 12) * passo;
  const sel = foco !== null ? barras[foco] : null;

  return (
    <div className="grafico" ref={ref}>
      {largura > 0 && (
        <svg width={W} height={H} role="img" aria-label={acumulado ? "Recebimentos acumulados por ano" : "Recebimentos por ano"} onMouseLeave={() => setFoco(null)}>
          {licenciamentoMeses > 0 && (
            <g>
              <rect x={m.e} y={m.t} width={Math.min(pw, xLic - m.e)} height={ph} className="g-lic" />
              <text x={m.e + 6} y={m.t - 8} className="g-lic-rotulo">{tx("fluxo.grafico.licenciamento")}</text>
            </g>
          )}
          {marcas.map((v) => (
            <g key={v}>
              <line x1={m.e} x2={W - m.d} y1={y(v)} y2={y(v)} className={v === 0 ? "g-base" : "g-grade"} />
              <text x={m.e - 6} y={y(v) + 4} textAnchor="end" className="g-eixo">{reaisEixo(v)}</text>
            </g>
          ))}
          {barras.map((b, i) => {
            const v = valores[i], x = m.e + i * passo + (passo - lb) / 2, h = Math.max(0, y(0) - y(v)), r = Math.min(4, h, lb / 2);
            return (
              <g key={b.ano}>
                {h > 0.5 && (
                  <path
                    d={`M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + lb - r} Q${x + lb},${y(v)} ${x + lb},${y(v) + r} V${y(0)} Z`}
                    className={"g-barra" + (foco === i ? " foco" : "")}
                  />
                )}
                {i % pular === 0 && <text x={m.e + i * passo + passo / 2} y={H - m.b + 16} textAnchor="middle" className="g-eixo">{b.ano}</text>}
                <rect
                  x={m.e + i * passo} y={m.t} width={passo} height={ph + 4} fill="transparent" tabIndex={0}
                  aria-label={`Ano ${b.ano}: ${reais(b.valor)}; acumulado ${reais(b.acumulado)}`}
                  onMouseEnter={() => setFoco(i)} onFocus={() => setFoco(i)} onBlur={() => setFoco(null)} onClick={() => setFoco(i)}
                />
              </g>
            );
          })}
          <text x={m.e + pw / 2} y={H - 6} textAnchor="middle" className="g-eixo">{tx("fluxo.grafico.eixo")}</text>
        </svg>
      )}
      <p className="grafico-leitura" aria-live="polite">
        {sel
          ? tx("fluxo.grafico.leitura", { ano: sel.ano, periodo: sel.periodo, valor: reais(sel.valor), acumulado: reaisCurto(sel.acumulado) })
          : tx("fluxo.grafico.dica")}
      </p>
    </div>
  );
}
