/* Peças comuns das telas de viabilidade. */
import { useState, type ReactNode } from "react";
import { ExternalLink, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Situacao } from "@/painel-proprietario/motor/criterios";
import type { Cenario } from "@/painel-proprietario/motor/tipos";
import { SISTEMA_DE_VIABILIDADE } from "@/viabilidade/dados";
import { NOME_CENARIO } from "@/viabilidade/formato";

/* O "i" de esclarecimento, como no sistema de Viabilidade: o texto aparece ao passar o mouse, ao chegar nele pelo
   teclado (Tab) e ao tocar ou clicar. Quem usa leitor de tela ouve o texto junto do nome do botão. */
export function Esclarecimento({ texto, rotulo = "Esclarecimento" }: { texto: ReactNode; rotulo?: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <Tooltip open={aberto} onOpenChange={setAberto} delayDuration={150}>
      <TooltipTrigger asChild>
        <button
          type="button" aria-label={rotulo}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAberto((a) => !a); }}
          className="ml-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full align-middle text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Info className="h-3.5 w-3.5" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-left text-sm font-normal leading-snug">{texto}</TooltipContent>
    </Tooltip>
  );
}

/* De onde vêm os critérios de investimento e a taxa de desconto, e onde se alteram. O esclarecimento aparece no "i";
   o link fica ao lado, fora do balão, porque um link dentro de um balão de passar o mouse não é alcançável pelo teclado. */
export function OrigemDosCriterios({ assunto = "Os critérios de investimento e a taxa de desconto", className }: { assunto?: string; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground", className)}>
      <span>Vêm do sistema de Viabilidade</span>
      <Esclarecimento
        rotulo="De onde vêm os critérios e os parâmetros"
        texto={<>{assunto} não são cadastrados no Perdigueiro: vêm do sistema de Viabilidade de empreendimentos e valem para os dois. Para alterar, abra o sistema de Viabilidade e entre no menu “Critérios e parâmetros”. O que mudar lá passa a valer aqui na próxima vez que esta tela for aberta.</>}
      />
      <a href={SISTEMA_DE_VIABILIDADE} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">
        Critérios e parâmetros<ExternalLink className="h-3 w-3" aria-hidden /><span className="sr-only"> (abre o sistema de Viabilidade em outra aba)</span>
      </a>
    </span>
  );
}

const SELO: Record<Situacao, { nome: string; classe: string }> = {
  atende: { nome: "Atende", classe: "border-emerald-600/30 bg-emerald-50 text-emerald-800" },
  nao_atende: { nome: "Não atende", classe: "border-red-600/30 bg-red-50 text-red-800" },
  sem_limite: { nome: "Limite a definir", classe: "border-border bg-muted text-muted-foreground" },
  sem_dado: { nome: "Sem dado", classe: "border-border bg-muted text-muted-foreground" },
  nao_respondido: { nome: "Não respondido", classe: "border-amber-600/30 bg-amber-50 text-amber-900" },
};
export const Selo = ({ situacao }: { situacao: Situacao }) => (
  <Badge variant="outline" className={cn("whitespace-nowrap font-medium", SELO[situacao].classe)}>{SELO[situacao].nome}</Badge>
);

/* Botões de escolha única (cenário, período). */
export function Segmentos<T extends string>({ valor, opcoes, onChange, rotulo }: { valor: T; opcoes: { id: T; nome: string }[]; onChange: (v: T) => void; rotulo: string }) {
  return (
    <div className="inline-flex rounded-md border bg-background p-0.5" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.id} type="button" aria-pressed={o.id === valor} onClick={() => onChange(o.id)}
          className={cn("rounded px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", o.id === valor ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {o.nome}
        </button>
      ))}
    </div>
  );
}
export const SeletorCenario = ({ ativos, valor, onChange }: { ativos: Cenario[]; valor: Cenario; onChange: (c: Cenario) => void }) => (
  <Segmentos rotulo="Cenário" valor={valor} onChange={onChange} opcoes={ativos.map((c) => ({ id: c, nome: NOME_CENARIO[c] }))} />
);

/* Valor calculado, mostrado no lugar de um campo. */
export const Saida = ({ children, alerta }: { children: ReactNode; alerta?: boolean }) => (
  <output className={cn("flex min-h-10 items-center rounded-md border border-dashed bg-muted/40 px-3 py-2 text-sm tabular-nums", alerta && "border-amber-500/60 text-amber-900")}>{children}</output>
);
