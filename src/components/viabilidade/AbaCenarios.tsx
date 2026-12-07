/* Aba Cenários da viabilidade: até três cenários (pessimista, realista, otimista), cada um com ritmo de venda, vendas
   à vista e até três tipos de financiamento. Uma coluna por cenário, como no sistema de Viabilidade. */
import type { ReactNode } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Bloco, Campo, Grade, Marcar, Num, Selecao } from "@/components/painel-proprietario/campos";
import { cronogramaDeVendas, indiceMes, mesDeIndice, partes, resolver } from "@/painel-proprietario/motor/motor";
import { CENARIOS, type Cenario, type Premissas, type PremissasCenario } from "@/painel-proprietario/motor/tipos";
import { inteiro, mesCurto, NOME_CENARIO, num, pct, reais } from "@/viabilidade/formato";
import { cenarioVazio, type Resultados } from "@/viabilidade/premissas";
import { Saida } from "./comuns";

export interface PropsAbaCenarios { p: Premissas; set: (fn: (p: Premissas) => void) => void; res: Resultados }

const Desligavel = ({ desligado, children }: { desligado: boolean; children: ReactNode }) => (
  <fieldset disabled={desligado} className="m-0 min-w-0 border-0 p-0 disabled:opacity-50">{children}</fieldset>
);

export function AbaCenarios({ p, set, res }: PropsAbaCenarios) {
  const b = resolver(p);
  const ativos = CENARIOS.filter((c) => p.cenarios[c]);
  const setCen = (c: Cenario, fn: (pc: PremissasCenario) => void) => set((x) => { if (x.cenarios[c]) fn(x.cenarios[c]!); });
  const colunas = ativos.length + 1;

  /* Funções, não componentes: um componente declarado aqui dentro seria recriado a cada tecla e o campo perderia o foco. */
  const linha = (rotulo: string, cel: (c: Cenario, pc: PremissasCenario) => ReactNode, chave?: string) => (
    <TableRow key={chave ?? rotulo}>
      <TableHead scope="row" className="min-w-52 font-normal text-foreground">{rotulo}</TableHead>
      {ativos.map((c) => <TableCell key={c} className="min-w-44">{cel(c, p.cenarios[c]!)}</TableCell>)}
    </TableRow>
  );
  const grupo = (titulo: string) => (
    <TableRow key={"grupo-" + titulo} className="bg-muted/50 hover:bg-muted/50"><TableCell colSpan={colunas} className="py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titulo}</TableCell></TableRow>
  );
  const traco = <Saida>—</Saida>;

  return (
    <div className="space-y-4">
      <Bloco titulo="Cenários" nota="Preencha os três ou só os que for usar. Ritmo de venda e tipos de financiamento são de cada cenário; o restante (aba Premissas) é comum.">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {CENARIOS.map((c) => (
            <Marcar key={c} marcado={!!p.cenarios[c]} onChange={(v) => set((q) => {
              if (v) q.cenarios[c] = structuredClone(q.cenarios.realista ?? q.cenarios.pessimista ?? q.cenarios.otimista ?? cenarioVazio());
              else delete q.cenarios[c];
            })}>{NOME_CENARIO[c]}</Marcar>
          ))}
        </div>
        {!ativos.length && <p className="text-sm text-muted-foreground">Marque ao menos um cenário para haver resultado.</p>}
        {ativos.length > 0 && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead />{ativos.map((c) => <TableHead key={c} className="text-foreground">{NOME_CENARIO[c]}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {grupo("Ritmo de venda")}
                {linha("Como informar as vendas", (c, pc) => (
                  <Selecao valor={pc.modoRitmo} rotulo={`Como informar as vendas, cenário ${NOME_CENARIO[c]}`} onChange={(x) => setCen(c, (q) => { q.modoRitmo = x; })}
                    opcoes={[{ id: "prazo", nome: "Lançamento + prazo para vender tudo" }, { id: "ritmo", nome: "Lançamento + lotes por mês" }, { id: "manual", nome: "Mês a mês" }]} />))}
                {linha("Lotes vendidos no lançamento", (c, pc) => pc.modoRitmo === "manual" ? traco : (
                  <div className="grid grid-cols-2 gap-2">
                    <Desligavel desligado={!(b.lotesVenda > 0)}>
                      <Num valor={b.lotesVenda * pc.lancPct} rotulo={`Lotes no lançamento, cenário ${NOME_CENARIO[c]}`} onChange={(x) => setCen(c, (q) => { q.lancPct = b.lotesVenda > 0 ? Math.min(1, Math.max(0, x / b.lotesVenda)) : 0; })} />
                    </Desligavel>
                    <Num unidade="pct" valor={pc.lancPct} rotulo={`Percentual no lançamento, cenário ${NOME_CENARIO[c]}`} onChange={(x) => setCen(c, (q) => { q.lancPct = Math.min(1, Math.max(0, x)); })} />
                  </div>))}
                {linha("Duração do lançamento, em meses", (c, pc) => pc.modoRitmo === "manual" ? traco
                  : <Num unidade="int" valor={pc.lancMeses} rotulo={`Duração do lançamento, cenário ${NOME_CENARIO[c]}`} onChange={(x) => setCen(c, (q) => { q.lancMeses = Math.max(1, x); })} />)}
                {linha("Meses para vender o restante", (c, pc) => {
                  const resto = b.lotesVenda * (1 - pc.lancPct);
                  if (pc.modoRitmo === "manual") return traco;
                  return pc.modoRitmo === "prazo"
                    ? <Num unidade="int" valor={pc.prazoMeses} rotulo={`Meses para vender o restante, cenário ${NOME_CENARIO[c]}`} onChange={(x) => setCen(c, (q) => { q.prazoMeses = Math.max(0, x); })} />
                    : <Saida>{pc.vendasMes > 0 ? inteiro(Math.ceil(resto / pc.vendasMes - 1e-9)) : "—"}</Saida>;
                })}
                {linha("Lotes vendidos por mês, depois do lançamento", (c, pc) => {
                  const resto = b.lotesVenda * (1 - pc.lancPct);
                  if (pc.modoRitmo === "manual") return traco;
                  return pc.modoRitmo === "ritmo"
                    ? <Num valor={pc.vendasMes} rotulo={`Lotes por mês, cenário ${NOME_CENARIO[c]}`} onChange={(x) => setCen(c, (q) => { q.vendasMes = Math.max(0, x); })} />
                    : <Saida>{pc.prazoMeses > 0 ? num(resto / Math.round(pc.prazoMeses)) : "—"}</Saida>;
                })}
                {linha("Meses até vender tudo", (_, pc) => {
                  const s = cronogramaDeVendas(b.lotesVenda, pc), vend = s.reduce((a, x) => a + x, 0);
                  const tudo = b.lotesVenda > 0 && vend >= b.lotesVenda - 1e-6;
                  return <Saida alerta={b.lotesVenda > 0 && !tudo}>{tudo ? inteiro(s.length) : `vende ${num(vend)} de ${inteiro(b.lotesVenda)} lotes`}</Saida>;
                })}

                {grupo("Forma de pagamento")}
                {linha("Vendas à vista", (c, pc) => <Num unidade="pct" valor={pc.vistaPct} rotulo={`Vendas à vista, cenário ${NOME_CENARIO[c]}`} onChange={(x) => setCen(c, (q) => { q.vistaPct = Math.min(1, Math.max(0, x)); })} />)}
                {linha("Vendas a prazo", (_, pc) => <Saida>{pct(1 - pc.vistaPct)}</Saida>)}
                {[0, 1, 2].map((k) => {
                  const desligado = (pc: PremissasCenario) => !(partes(pc)[k] > 0);
                  const de = (c: Cenario) => `tipo ${k + 1}, cenário ${NOME_CENARIO[c]}`;
                  return [
                    grupo(`Tipo de financiamento ${k + 1}${k > 0 ? " (opcional)" : ""}`),
                    linha("Parte das vendas a prazo", (c, pc) => <Num unidade="pct" valor={pc.fluxos[k].pct} rotulo={`Parte das vendas a prazo, ${de(c)}`} onChange={(x) => setCen(c, (q) => { q.fluxos[k].pct = Math.min(1, Math.max(0, x)); })} />, "p" + k),
                    linha("Entrada", (c, pc) => <Desligavel desligado={desligado(pc)}><Num unidade="pct" valor={pc.fluxos[k].entrada} rotulo={`Entrada, ${de(c)}`} onChange={(x) => setCen(c, (q) => { q.fluxos[k].entrada = Math.min(1, Math.max(0, x)); })} /></Desligavel>, "e" + k),
                    linha("Número de parcelas", (c, pc) => <Desligavel desligado={desligado(pc)}><Num unidade="int" valor={pc.fluxos[k].parcelas} rotulo={`Número de parcelas, ${de(c)}`} onChange={(x) => setCen(c, (q) => { q.fluxos[k].parcelas = Math.min(600, Math.max(0, x)); })} /></Desligavel>, "n" + k),
                    linha("Juros ao mês (0 = sem juros)", (c, pc) => <Desligavel desligado={desligado(pc)}><Num unidade="pct" valor={pc.fluxos[k].jurosMes} rotulo={`Juros ao mês, ${de(c)}`} onChange={(x) => setCen(c, (q) => { q.fluxos[k].jurosMes = Math.max(0, x); })} /></Desligavel>, "j" + k),
                  ];
                })}

                {grupo("Conferência do financiamento")}
                {linha("Soma das partes a prazo", (_, pc) => {
                  const s = pc.fluxos.reduce((a, f) => a + (f.pct || 0), 0);
                  const ruim = Math.abs(s - 1) > 0.0005;
                  return <Saida alerta={ruim}>{pct(s)}{ruim && ": deveria somar 100%; o cálculo usa a proporção"}</Saida>;
                })}
                {linha("Valor de contrato por lote (com juros)", (c) => <Saida>{res[c] && res[c]!.totais.lotesVendidos > 0 ? reais(res[c]!.totais.vgvNominal / res[c]!.totais.lotesVendidos) : "—"}</Saida>)}
                {linha("Entra em até 36 meses da venda", (c) => <Saida>{res[c]?.ind.curtoPrazo != null ? pct(res[c]!.ind.curtoPrazo!) : "—"}</Saida>)}
              </TableBody>
            </Table>
          </div>
        )}
      </Bloco>

      {ativos.filter((c) => p.cenarios[c]!.modoRitmo === "manual").map((c) => {
        const pc = p.cenarios[c]!;
        const soma = pc.vendasManuais.reduce((a, x) => a + (x || 0), 0);
        const difere = Math.abs(soma - b.lotesVenda) > 1e-6;
        return (
          <Bloco key={c} titulo={`Vendas mês a mês: cenário ${NOME_CENARIO[c].toLowerCase()}`} nota="Lotes vendidos em cada mês, a partir do início das vendas.">
            <Grade>
              <Campo rotulo="Número de meses de venda">
                <Num unidade="int" valor={pc.vendasManuais.length} onChange={(x) => setCen(c, (q) => {
                  const k = Math.min(360, Math.max(0, x));
                  q.vendasManuais = Array.from({ length: k }, (_, i) => q.vendasManuais[i] ?? 0);
                })} />
              </Campo>
              <Campo rotulo="Lotes informados · lotes à venda">
                <Saida alerta={difere}>{num(soma)} · {inteiro(b.lotesVenda)}{soma > b.lotesVenda + 1e-6 && " (o excedente é ignorado)"}</Saida>
              </Campo>
            </Grade>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">
              {pc.vendasManuais.map((x, i) => (
                <div key={i} className="space-y-1">
                  <span className="text-xs text-muted-foreground">{mesCurto(mesDeIndice(indiceMes(p.mesLancamento) + i))}</span>
                  <Num rotulo={`Lotes no mês ${i + 1}`} valor={x} onChange={(y) => setCen(c, (q) => { q.vendasManuais[i] = Math.max(0, y); })} />
                </div>
              ))}
            </div>
          </Bloco>
        );
      })}
    </div>
  );
}
