/* Editor de uma viabilidade: abas de premissas, cenários, mercado, resultado, fluxo mês a mês e gráficos, com um
   resumo sempre à vista. Componente só de tela: recebe os dados e avisa as mudanças. Quem carrega e grava é a página
   (ViabilidadeDetalhe). Não há versão fechada nem previsto × realizado: isso é do sistema de Viabilidade. */
import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { resolver } from "@/painel-proprietario/motor/motor";
import type { Premissas } from "@/painel-proprietario/motor/tipos";
import type { Referencias } from "@/viabilidade/dados";
import { inteiro, NOME_CENARIO, pct, reaisCurto, valor } from "@/viabilidade/formato";
import {
  avaliarCriterios, calcularCenarios, cenarioDeReferencia, PARAMETROS_AUSENTES, pendenciasDoCalculo, resumirCriterios, type Checklist, type Resultados,
} from "@/viabilidade/premissas";
import { AbaCenarios } from "./AbaCenarios";
import { AbaGraficos, AbaMensal } from "./AbaFluxo";
import { AbaMercado, type DadosDoMercado } from "./AbaMercado";
import { AbaPremissas } from "./AbaPremissas";
import { AbaResultado } from "./AbaResultado";
import { OrigemDosCriterios } from "./comuns";

export interface ViabilidadeEmEdicao { premissas: Premissas; checklist: Checklist }

export interface PropsViabilidadeEditor {
  valor: ViabilidadeEmEdicao;
  onChange: (v: ViabilidadeEmEdicao) => void;
  /* Critérios e parâmetros do sistema de Viabilidade (só leitura). Nulo = ainda carregando. */
  referencias: Referencias | null;
  mercado: DadosDoMercado;
}

const ABAS = [
  { id: "premissas", nome: "Premissas" },
  { id: "cenarios", nome: "Cenários" },
  { id: "mercado", nome: "Mercado" },
  { id: "resultado", nome: "Resultado" },
  { id: "mensal", nome: "Mês a mês" },
  { id: "graficos", nome: "Gráficos" },
] as const;

export function ViabilidadeEditor({ valor: v, onChange, referencias, mercado }: PropsViabilidadeEditor) {
  const p = v.premissas;
  const par = referencias?.acesso === "ok" ? referencias.parametros : null;
  const res = useMemo(() => calcularCenarios(p, par ?? PARAMETROS_AUSENTES), [p, par]);
  const set = (fn: (q: Premissas) => void) => { const n = structuredClone(p); fn(n); onChange({ ...v, premissas: n }); };

  return (
    <Tabs defaultValue="premissas" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="h-auto w-max">
          {ABAS.map((a) => <TabsTrigger key={a.id} value={a.id}>{a.nome}{a.id === "mercado" && mercado.vinculadas.length > 0 ? ` (${mercado.vinculadas.length})` : ""}</TabsTrigger>)}
        </TabsList>
      </div>
      {(["premissas", "cenarios", "mercado"] as const).map((id) => (
        <TabsContent key={id} value={id} className="mt-0">
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0">
              {id === "premissas" && <AbaPremissas p={p} set={set} par={par} />}
              {id === "cenarios" && <AbaCenarios p={p} set={set} res={res} />}
              {id === "mercado" && <AbaMercado p={p} set={set} m={mercado} />}
            </div>
            <Resumo p={p} res={res} checklist={v.checklist} referencias={referencias} />
          </div>
        </TabsContent>
      ))}
      <TabsContent value="resultado" className="mt-0">
        {referencias === null ? <Skeleton className="h-64 w-full" />
          : <AbaResultado p={p} res={res} checklist={v.checklist} setChecklist={(c) => onChange({ ...v, checklist: c })} referencias={referencias} />}
      </TabsContent>
      <TabsContent value="mensal" className="mt-0"><AbaMensal res={res} comParametros={!!par} /></TabsContent>
      <TabsContent value="graficos" className="mt-0"><AbaGraficos res={res} /></TabsContent>
    </Tabs>
  );
}

/* O resultado no cenário de referência, sempre à vista enquanto se mexe nas premissas. */
function Resumo({ p, res, checklist, referencias }: { p: Premissas; res: Resultados; checklist: Checklist; referencias: Referencias | null }) {
  const c = cenarioDeReferencia(res);
  const b = resolver(p);
  const ok = referencias?.acesso === "ok";
  const criterios = ok && c ? resumirCriterios(avaliarCriterios(referencias.criterios, res, checklist)) : null;
  const ind = c ? res[c]!.ind : null;
  const falta = c ? [] : pendenciasDoCalculo(p);
  const linha = (rotulo: string, texto: string, forte = false) => (
    <div className="flex items-baseline justify-between gap-3 border-b py-1.5 last:border-b-0">
      <dt className="text-sm text-muted-foreground">{rotulo}</dt>
      <dd className={"text-right tabular-nums " + (forte ? "text-base font-semibold" : "text-sm")}>{texto}</dd>
    </div>
  );
  return (
    <Card className="xl:sticky xl:top-4">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Resumo</CardTitle>
        <CardDescription>{c ? `Cenário ${NOME_CENARIO[c].toLowerCase()}. Os outros estão na aba Resultado.` : "Ainda sem resultado."}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <dl>
          {linha("Lotes", b.lotes > 0 ? inteiro(b.lotes) + (b.lotesTerrenista > 0 ? ` (${inteiro(b.lotesTerrenista)} do terrenista)` : "") : "—")}
          {linha("VGV à vista", b.vgvTotal > 0 ? reaisCurto(b.vgvTotal) : "—")}
          {linha("Custo de obra", b.obraTotal > 0 ? reaisCurto(b.obraTotal) : "—")}
          {b.desembolsosTotal > 0 && linha("Outros desembolsos", reaisCurto(b.desembolsosTotal))}
          {ind && <>
            {linha("Margem bruta", valor(ind.margemBruta, "pct"), true)}
            {linha("Exposição máxima", valor(ind.exposicao, "reais"), true)}
            {linha("Payback", ind.payback === null ? "não retorna" : valor(ind.payback, "meses"), true)}
            {linha("TIR real ao ano", valor(ind.tir, "pct"), true)}
            {ok && linha("VPL", valor(ind.vpl, "reais"))}
            {ok && linha("Margem líquida", valor(ind.margemLiquida, "pct"))}
          </>}
        </dl>
        {falta.length > 0 && (
          <div className="text-sm">
            <p className="text-muted-foreground">Falta informar:</p>
            <ul className="list-disc space-y-0.5 pl-5">{falta.map((f) => <li key={f}>{f}</li>)}</ul>
          </div>
        )}
        {referencias === null ? <Skeleton className="h-10 w-full" /> : ok ? (
          <div className="space-y-1 rounded-md border bg-muted/30 p-3 text-sm">
            {criterios ? (
              <p>
                <strong>{criterios.atendem} de {criterios.total}</strong> critérios de investimento atendidos
                {criterios.naoAtendem > 0 && <>, <span className="font-medium text-red-700">{criterios.naoAtendem} não {criterios.naoAtendem === 1 ? "atendido" : "atendidos"}</span></>}
                {criterios.pendentes > 0 && <>, {criterios.pendentes} {criterios.pendentes === 1 ? "pendente" : "pendentes"}</>}.
              </p>
            ) : <p className="text-muted-foreground">Os critérios de investimento são avaliados quando houver resultado.</p>}
            <p className="text-xs text-muted-foreground">Taxa de desconto: {pct(referencias.parametros.taxaDescontoAno)} ao ano, real.</p>
            <OrigemDosCriterios />
          </div>
        ) : (
          <p className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
            {referencias.acesso === "sem_acesso"
              ? "Esta conta não lê os critérios de investimento nem a taxa de desconto do sistema de Viabilidade: aparecem só os indicadores que não dependem deles. Detalhes na aba Resultado."
              : "Não foi possível ler os critérios do sistema de Viabilidade agora. Detalhes na aba Resultado."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
