/* Seção "Viabilidade" do detalhe da gleba: aparece quando a gleba tem viabilidade. Mostra a principal (margem,
   payback, exposição, TIR e critérios atendidos), a lista das demais e os atalhos para abrir ou criar outra. */
import { Link } from "react-router-dom";
import { Calculator, ChevronRight, Plus, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useReferencias, useViabilidadesDaGleba } from "@/hooks/useViabilidade";
import type { Referencias, Viabilidade } from "@/viabilidade/dados";
import { dataBr, NOME_CENARIO, valor } from "@/viabilidade/formato";
import { resumirViabilidade, type ResumoViabilidade } from "@/viabilidade/premissas";
import { OrigemDosCriterios } from "./comuns";

export function SecaoViabilidade({ glebaId }: { glebaId: string }) {
  const { data: viabilidades } = useViabilidadesDaGleba(glebaId);
  const { data: referencias } = useReferencias();
  if (!viabilidades) return null; // ainda carregando
  if (!viabilidades.length) return <ViabilidadeVazia glebaId={glebaId} />;
  return <ViabilidadesDaGleba glebaId={glebaId} viabilidades={viabilidades} referencias={referencias ?? null} />;
}

/* Estado vazio: a gleba ainda não tem viabilidade. Mostra a seção mesmo assim, para dar o atalho de criar
   direto da gleba (o mesmo fluxo de /viabilidades?nova=<gleba>, que já pré-seleciona a gleba). */
function ViabilidadeVazia({ glebaId }: { glebaId: string }) {
  return (
    <div className="mt-6">
      <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Calculator className="h-5 w-5 text-primary" />
        Viabilidade
      </h3>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/30 p-4">
        <p className="text-sm text-muted-foreground">
          Esta gleba ainda não tem viabilidade. Crie uma para estudar margem, exposição, payback, VPL e TIR — a área e a permuta já vêm do cadastro da gleba.
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link to={`/viabilidades?nova=${glebaId}`}><Plus className="mr-1 h-4 w-4" />Criar viabilidade</Link>
        </Button>
      </div>
    </div>
  );
}

const resumo = (v: Viabilidade, r: Referencias | null) =>
  resumirViabilidade(v.premissas, v.checklist, r?.acesso === "ok" ? r.parametros : null, r?.acesso === "ok" ? r.criterios : null);
const payback = (s: ResumoViabilidade) => (!s.cenario ? "—" : s.payback === null ? "não retorna" : valor(s.payback, "meses"));

/* Só tela (sem banco): também usada na demonstração. */
export function ViabilidadesDaGleba({ glebaId, viabilidades, referencias }: { glebaId: string; viabilidades: Viabilidade[]; referencias: Referencias | null }) {
  const principal = viabilidades.find((v) => v.principal) ?? null;
  const demais = viabilidades.filter((v) => v !== principal);
  const s = principal ? resumo(principal, referencias) : null;
  const semAcesso = referencias !== null && referencias.acesso !== "ok";
  return (
    <div className="mt-6">
      <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Calculator className="h-5 w-5 text-primary" />
        Viabilidade ({viabilidades.length})
      </h3>
      <div className="space-y-3 rounded-lg bg-muted/30 p-4">
        {principal && s ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Badge className="gap-1"><Star className="h-3 w-3" aria-hidden />Principal</Badge>
                <span className="font-medium">{principal.nome}</span>
                <span className="text-xs text-muted-foreground">{s.cenario ? `cenário ${NOME_CENARIO[s.cenario].toLowerCase()} · ` : ""}alterada em {dataBr(principal.atualizadoEm)}</span>
              </div>
              <Button variant="outline" size="sm" asChild><Link to={`/viabilidades/${principal.id}`}>Abrir<ChevronRight className="ml-1 h-4 w-4" /></Link></Button>
            </div>
            {s.cenario ? (
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <Indicador rotulo="Margem bruta" texto={valor(s.margemBruta, "pct")} />
                <Indicador rotulo="Payback" texto={payback(s)} />
                <Indicador rotulo="Exposição máxima" texto={valor(s.exposicao, "reais")} />
                <Indicador rotulo="TIR real ao ano" texto={valor(s.tir, "pct")} />
                <Indicador
                  rotulo="Critérios atendidos"
                  texto={s.criterios ? `${s.criterios.atendem} de ${s.criterios.total}` : referencias === null ? "…" : "—"}
                  nota={s.criterios ? [s.criterios.naoAtendem ? `${s.criterios.naoAtendem} não ${s.criterios.naoAtendem === 1 ? "atendido" : "atendidos"}` : "", s.criterios.pendentes ? `${s.criterios.pendentes} ${s.criterios.pendentes === 1 ? "pendente" : "pendentes"}` : ""].filter(Boolean).join(", ") : undefined}
                />
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">As premissas ainda não bastam para calcular o resultado. Abra a viabilidade para completar.</p>
            )}
            {semAcesso
              ? <p className="text-xs text-muted-foreground">Esta conta não lê os critérios de investimento do sistema de Viabilidade (só contas da Young): os critérios não são avaliados aqui.</p>
              : <OrigemDosCriterios />}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhuma viabilidade desta gleba está marcada como principal. Abra uma delas e marque, para os indicadores aparecerem aqui.</p>
        )}

        {demais.length > 0 && (
          <div className="space-y-1 border-t pt-3">
            <p className="text-xs font-medium text-muted-foreground">{principal ? "Outras viabilidades desta gleba" : "Viabilidades desta gleba"}</p>
            <ul className="divide-y">
              {demais.map((v) => {
                const x = resumo(v, referencias);
                return (
                  <li key={v.id}>
                    <Link to={`/viabilidades/${v.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded px-1 py-2 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="font-medium">{v.nome}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {x.cenario ? `margem ${valor(x.margemBruta, "pct")} · payback ${payback(x)} · exposição ${valor(x.exposicao, "reais")}` : "sem resultado ainda"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button variant="outline" size="sm" asChild><Link to={`/viabilidades?nova=${glebaId}`}><Plus className="mr-1 h-4 w-4" />Nova viabilidade</Link></Button>
        </div>
      </div>
    </div>
  );
}

const Indicador = ({ rotulo, texto, nota }: { rotulo: string; texto: string; nota?: string }) => (
  <div>
    <dt className="text-xs text-muted-foreground">{rotulo}</dt>
    <dd className="text-base font-semibold tabular-nums">{texto}</dd>
    {nota && <dd className="text-xs text-muted-foreground">{nota}</dd>}
  </div>
);
