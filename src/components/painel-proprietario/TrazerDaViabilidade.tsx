/* Bloco "Viabilidade da gleba" da aba Negócio: traz para o painel as premissas de uma viabilidade da mesma gleba.
   É uma cópia do momento do clique (ver src/viabilidade/painel.ts): depois, tudo continua editável no painel, e mexer
   no painel não altera a viabilidade. Antes de copiar, mostra o que vai mudar e o que não vem. */
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine, Star } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { resolver } from "@/painel-proprietario/motor/motor";
import type { Proposta } from "@/painel-proprietario/proposta/tipos";
import { inteiro, pct, reaisCentavos } from "@/viabilidade/formato";
import { trazerDaViabilidade, type CopiaDaViabilidade, type ViabilidadeDoPainel } from "@/viabilidade/painel";
import { Bloco } from "./campos";

export function TrazerDaViabilidade({ p, set, viabilidades }: { p: Proposta; set: (parte: Partial<Proposta>) => void; viabilidades: ViabilidadeDoPainel[] }) {
  const [escolhida, setEscolhida] = useState<{ v: ViabilidadeDoPainel; copia: CopiaDaViabilidade } | null>(null);
  // A lista de avisos da última cópia fica na tela: é o que a pessoa precisa conferir depois de trazer.
  const [ultima, setUltima] = useState<{ nome: string; avisos: string[] } | null>(null);

  function confirmar() {
    if (!escolhida) return;
    set(escolhida.copia.parte);
    setUltima({ nome: escolhida.v.nome, avisos: escolhida.copia.avisos });
    toast.success(`Premissas da viabilidade "${escolhida.v.nome}" copiadas para o painel.`);
    setEscolhida(null);
  }

  return (
    <Bloco
      titulo="Viabilidade da gleba"
      nota="Traz para o painel as premissas de uma viabilidade desta gleba: área, aproveitamento, lote, preço por m², permuta, comissão, impostos, cenários de venda e custo base. É uma cópia deste momento: depois, tudo continua editável aqui, e mexer no painel não altera a viabilidade."
    >
      {!viabilidades.length ? (
        <p className="text-sm text-muted-foreground">
          Esta gleba ainda não tem viabilidade. Elas são criadas em <Link to="/viabilidades" className="text-primary underline-offset-2 hover:underline">Viabilidades</Link>.
        </p>
      ) : (
        <ul className="divide-y rounded-md border">
          {viabilidades.map((v) => {
            const b = resolver(v.premissas);
            return (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {v.nome}
                    {v.principal && <Badge className="gap-1"><Star className="h-3 w-3" aria-hidden />Principal</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {[b.lotes > 0 ? `${inteiro(b.lotes)} lotes` : "", b.precoM2 > 0 ? `${reaisCentavos(b.precoM2)} por m²` : "", v.premissas.parceiroPct > 0 ? `permuta de ${pct(v.premissas.parceiroPct)}` : ""].filter(Boolean).join(" · ") || "premissas ainda incompletas"}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setEscolhida({ v, copia: trazerDaViabilidade(p, v.premissas) })}>
                  <ArrowDownToLine className="mr-1 h-4 w-4" />Trazer premissas
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {ultima && (
        <div className="rounded-md border bg-muted/30 p-3 text-sm" role="status">
          <p className="font-medium">Copiado de “{ultima.nome}”. Para conferir:</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">{ultima.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      )}

      <AlertDialog open={!!escolhida} onOpenChange={(aberto) => { if (!aberto) setEscolhida(null); }}>
        <AlertDialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Trazer as premissas de “{escolhida?.v.nome}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Os campos abaixo do painel passam a ter os valores da viabilidade, no lugar do que está preenchido hoje. A viabilidade não muda, e o painel continua editável.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {escolhida && (
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-medium">Vem da viabilidade</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">{escolhida.copia.trouxe.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
              <div>
                <p className="font-medium">Não vem ou vem aproximado</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">{escolhida.copia.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmar}>Trazer premissas</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Bloco>
  );
}
