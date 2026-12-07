/* Abas "Mês a mês" e "Gráficos" da viabilidade: o fluxo de caixa de cada cenário, por mês ou por ano, e os gráficos
   de caixa acumulado, caixa por ano e lotes vendidos por ano. Como no sistema de Viabilidade. */
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bloco } from "@/components/painel-proprietario/campos";
import { CENARIOS, type Cenario, type Resultado, type Series } from "@/painel-proprietario/motor/tipos";
import { COR_CENARIO, mesCurto, NOME_CENARIO, num, reais, reaisCurto } from "@/viabilidade/formato";
import type { Resultados } from "@/viabilidade/premissas";
import { Segmentos, SeletorCenario } from "./comuns";

/* `parametros`: coluna que depende da taxa de desconto ou do custo fixo da matriz (some sem acesso a eles). */
const COLUNAS: { chave: keyof Series; nome: string; lotes?: boolean; saldo?: boolean; parametros?: boolean }[] = [
  { chave: "lotes", nome: "Lotes vendidos", lotes: true },
  { chave: "vendasVista", nome: "Vendas à vista" },
  { chave: "vendasNominal", nome: "Vendas, valor de contrato" },
  { chave: "vendasVP", nome: "Vendas, valor presente", parametros: true },
  { chave: "recebido", nome: "Recebido" },
  { chave: "parceiro", nome: "Terrenista" },
  { chave: "investidor", nome: "Investidor" },
  { chave: "imposto", nome: "Impostos" },
  { chave: "comissao", nome: "Comissão" },
  { chave: "taxaAdm", nome: "Taxas de administração" },
  { chave: "marketing", nome: "Marketing" },
  { chave: "obra", nome: "Obra" },
  { chave: "aporte", nome: "Aporte do investidor" },
  { chave: "desembolsos", nome: "Outros desembolsos" },
  { chave: "estoque", nome: "Taxa do estoque" },
  { chave: "fluxo", nome: "Caixa do projeto" },
  { chave: "acumulado", nome: "Acumulado", saldo: true },
  { chave: "overhead", nome: "Custo fixo alocado", parametros: true },
  { chave: "acumuladoLiquido", nome: "Acumulado com custo fixo", saldo: true, parametros: true },
];

const Vazio = () => <p className="rounded-md border border-dashed p-6 text-sm text-muted-foreground">Sem cenário calculado. A aba Resultado diz o que falta informar.</p>;

export function AbaMensal({ res, comParametros }: { res: Resultados; comParametros: boolean }) {
  const ativos = CENARIOS.filter((c) => res[c]);
  const [cen, setCen] = useState<Cenario>("realista");
  const [periodo, setPeriodo] = useState<"ano" | "mes">("ano");
  if (!ativos.length) return <Vazio />;
  const c = ativos.includes(cen) ? cen : ativos[0];
  const r = res[c]!;
  const colunas = COLUNAS.filter((k) => comParametros || !k.parametros);

  // linhas: uma por mês ou uma por ano; saldos pegam o último mês do período
  const grupos: { rotulo: string; ini: number; fim: number }[] = [];
  r.meses.forEach((m, t) => {
    const rot = periodo === "ano" ? m.slice(0, 4) : mesCurto(m);
    const g = grupos[grupos.length - 1];
    if (g && g.rotulo === rot) g.fim = t; else grupos.push({ rotulo: rot, ini: t, fim: t });
  });
  const celula = (col: (typeof COLUNAS)[number], g: { ini: number; fim: number }) => {
    const s = r.series[col.chave];
    let x = 0;
    if (col.saldo) x = s[g.fim]; else for (let t = g.ini; t <= g.fim; t++) x += s[t];
    return col.lotes ? num(x) : reais(x);
  };

  return (
    <Bloco
      titulo="Fluxo de caixa" nota="Valores em reais de hoje. As colunas de saldo (acumulado) mostram o último mês do período."
      acoes={<>
        <SeletorCenario ativos={ativos} valor={c} onChange={setCen} />
        <Segmentos<"ano" | "mes"> rotulo="Período" valor={periodo} onChange={setPeriodo} opcoes={[{ id: "ano", nome: "Por ano" }, { id: "mes", nome: "Por mês" }]} />
      </>}
    >
      <div className="max-h-[70vh] overflow-auto rounded-md border">
        <table className="w-max min-w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-muted">
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-muted px-3 py-2 text-left font-medium">{periodo === "ano" ? "Ano" : "Mês"}</th>
              {colunas.map((k) => <th scope="col" className="whitespace-nowrap px-3 py-2 text-right font-medium" key={k.chave}>{k.nome}</th>)}
            </tr>
          </thead>
          <tbody>
            {grupos.map((g) => (
              <tr key={g.rotulo + g.ini} className="border-t">
                <th scope="row" className="sticky left-0 bg-background px-3 py-1.5 text-left font-medium">{g.rotulo}</th>
                {colunas.map((k) => <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums" key={k.chave}>{celula(k, g)}</td>)}
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 bg-muted font-semibold">
            <tr className="border-t">
              <th scope="row" className="sticky left-0 bg-muted px-3 py-2 text-left">Total</th>
              {colunas.map((k) => <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums" key={k.chave}>{k.saldo ? "" : celula(k, { ini: 0, fim: r.meses.length - 1 })}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>
    </Bloco>
  );
}

const EIXO = { stroke: "#cbcbcd", tick: { fill: "#6b6b6b", fontSize: 12 }, tickLine: false } as const;
const DICA = { contentStyle: { border: "1px solid #e0e0e1", borderRadius: 8, fontSize: 13, color: "#0d0d0d" }, labelStyle: { color: "#333" } } as const;
const grade = <CartesianGrid stroke="#e0e0e1" vertical={false} />;
const legenda = (v: string) => <span style={{ color: "#52514e" }}>{v}</span>;

/* Uma linha por mês, com uma chave por cenário; cenário que acaba antes fica sem valor dali em diante. */
export function seriePorCenario(res: Resultados, pega: (r: Resultado) => number[]) {
  const ativos = CENARIOS.filter((c) => res[c]);
  const maior = ativos.reduce((a, c) => (res[c]!.meses.length > a.meses.length ? res[c]! : a), res[ativos[0]]!);
  return maior.meses.map((mes, t) => {
    const linha: Record<string, number | string | null> = { mes };
    ativos.forEach((c) => { const s = pega(res[c]!); linha[c] = t < s.length ? s[t] : null; });
    return linha;
  });
}
function porAno(r: Resultado, s: number[]) {
  const out: { ano: string; valor: number }[] = [];
  r.meses.forEach((m, t) => {
    const ano = m.slice(0, 4), u = out[out.length - 1];
    if (u && u.ano === ano) u.valor += s[t]; else out.push({ ano, valor: s[t] });
  });
  return out;
}

export function AbaGraficos({ res }: { res: Resultados }) {
  const ativos = CENARIOS.filter((c) => res[c]);
  const [cen, setCen] = useState<Cenario>("realista");
  if (!ativos.length) return <Vazio />;
  const c = ativos.includes(cen) ? cen : ativos[0];
  const r = res[c]!;
  const anos = porAno(r, r.series.fluxo);
  const lotesAno: Record<string, number | string>[] = [];
  ativos.forEach((k) => porAno(res[k]!, res[k]!.series.lotes).forEach((x) => {
    let l = lotesAno.find((y) => y.ano === x.ano);
    if (!l) { l = { ano: x.ano }; lotesAno.push(l); }
    l[k] = x.valor;
  }));
  lotesAno.sort((a, b) => String(a.ano).localeCompare(String(b.ano)));
  const comVendas = lotesAno.filter((l) => ativos.some((k) => Number(l[k] ?? 0) > 0));

  return (
    <div className="space-y-4">
      <Bloco titulo="Caixa acumulado do projeto" nota="Vendas líquidas de terrenista, impostos, comissão e marketing, menos a obra. Antes do custo fixo da matriz. O ponto mais baixo é a exposição máxima; a volta a zero marca o payback.">
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={seriePorCenario(res, (x) => x.series.acumulado)} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
            {grade}
            <XAxis dataKey="mes" {...EIXO} tickFormatter={mesCurto} minTickGap={40} />
            <YAxis {...EIXO} axisLine={false} tickFormatter={reaisCurto} width={84} />
            <ReferenceLine y={0} stroke="#898781" />
            <Tooltip {...DICA} labelFormatter={(m) => mesCurto(String(m))} formatter={(v: number, n: string) => [reaisCurto(v), n]} />
            <Legend verticalAlign="top" align="left" height={32} iconType="plainline" formatter={legenda} />
            {ativos.map((k) => <Line key={k} dataKey={k} name={NOME_CENARIO[k]} stroke={COR_CENARIO[k]} strokeWidth={2} dot={false} isAnimationActive={false} connectNulls={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </Bloco>
      <Bloco titulo="Caixa do projeto por ano" nota="Soma do caixa do projeto em cada ano, no cenário escolhido." acoes={<SeletorCenario ativos={ativos} valor={c} onChange={setCen} />}>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={anos} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
            {grade}
            <XAxis dataKey="ano" {...EIXO} />
            <YAxis {...EIXO} axisLine={false} tickFormatter={reaisCurto} width={84} />
            <ReferenceLine y={0} stroke="#898781" />
            <Tooltip {...DICA} cursor={{ fill: "#f0efec" }} formatter={(v: number) => [reaisCurto(v), "Caixa do projeto"]} />
            <Bar dataKey="valor" maxBarSize={36} isAnimationActive={false}>
              {anos.map((a) => <Cell key={a.ano} fill={COR_CENARIO[c]} radius={(a.valor >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4]) as never} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Bloco>
      <Bloco titulo="Lotes vendidos por ano">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={comVendas} margin={{ top: 8, right: 16, bottom: 0, left: 8 }} barGap={2}>
            {grade}
            <XAxis dataKey="ano" {...EIXO} />
            <YAxis {...EIXO} axisLine={false} width={48} />
            <Tooltip {...DICA} cursor={{ fill: "#f0efec" }} formatter={(v: number, n: string) => [num(v) + " lotes", n]} />
            {ativos.length > 1 && <Legend verticalAlign="top" align="left" height={32} iconType="square" formatter={legenda} />}
            {ativos.map((k) => <Bar key={k} dataKey={k} name={NOME_CENARIO[k]} fill={COR_CENARIO[k]} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />)}
          </BarChart>
        </ResponsiveContainer>
      </Bloco>
    </div>
  );
}
