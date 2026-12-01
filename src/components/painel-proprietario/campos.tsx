/* Campos de formulário do painel do proprietário. Números são digitados no formato brasileiro (vírgula decimal). */
import { useEffect, useState, type ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Faixa } from "@/painel-proprietario/proposta/tipos";

export type Unidade = "pct" | "reais" | "num" | "int" | "m2" | "coord";

const fmt = (v: number, u: Unidade) => {
  if (!Number.isFinite(v)) return "";
  const x = u === "pct" ? v * 100 : v;
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: u === "int" ? 0 : u === "pct" ? 4 : u === "coord" ? 6 : 2,
    useGrouping: u !== "pct" && u !== "coord",
  }).format(Math.round(x * 1e6) / 1e6);
};
const ler = (t: string, u: Unidade): number | null => {
  const s = t.trim().replace(/[R$\s%m²°]/g, "").replace(/\./g, "").replace(",", ".");
  if (!s) return 0;
  const v = Number(s);
  if (!Number.isFinite(v)) return null;
  return u === "pct" ? v / 100 : u === "int" ? Math.round(v) : v;
};
const SUFIXO: Record<Unidade, string> = { pct: "%", reais: "", num: "", int: "", m2: "m²", coord: "°" };

export function Num({ valor, onChange, unidade = "num", rotulo, className, invalido }: {
  valor: number; onChange: (v: number) => void; unidade?: Unidade; rotulo?: string; className?: string; invalido?: boolean;
}) {
  const [texto, setTexto] = useState(() => fmt(valor, unidade));
  const [foco, setFoco] = useState(false);
  useEffect(() => { if (!foco) setTexto(fmt(valor, unidade)); }, [valor, unidade, foco]);
  const sufixo = SUFIXO[unidade];
  return (
    <div className={cn("relative", className)}>
      {unidade === "reais" && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">R$</span>}
      <Input
        inputMode="decimal" value={texto} aria-label={rotulo} aria-invalid={invalido}
        className={cn("text-right tabular-nums", unidade === "reais" && "pl-9", sufixo && "pr-9", invalido && "border-destructive focus-visible:ring-destructive")}
        onFocus={(e) => { setFoco(true); e.target.select(); }}
        onChange={(e) => { setTexto(e.target.value); const v = ler(e.target.value, unidade); if (v !== null) onChange(v); }}
        onBlur={() => { setFoco(false); setTexto(fmt(valor, unidade)); }}
      />
      {sufixo && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{sufixo}</span>}
    </div>
  );
}

export function Campo({ rotulo, ajuda, children, className }: { rotulo: string; ajuda?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1.5 min-w-0", className)}>
      <Label className="text-sm">{rotulo}</Label>
      {children}
      {ajuda && <p className="text-xs text-muted-foreground">{ajuda}</p>}
    </div>
  );
}

export function Texto({ valor, onChange, linhas, placeholder, rotulo }: { valor: string; onChange: (v: string) => void; linhas?: number; placeholder?: string; rotulo?: string }) {
  return linhas
    ? <Textarea rows={linhas} value={valor} placeholder={placeholder} aria-label={rotulo} onChange={(e) => onChange(e.target.value)} />
    : <Input type="text" value={valor} placeholder={placeholder} aria-label={rotulo} onChange={(e) => onChange(e.target.value)} />;
}

/* Lista de opções simples, no mesmo desenho do Input. */
export function Selecao<T extends string>({ valor, onChange, opcoes, rotulo }: { valor: T; onChange: (v: T) => void; opcoes: { id: T; nome: string }[]; rotulo?: string }) {
  return (
    <select
      value={valor} aria-label={rotulo} onChange={(e) => onChange(e.target.value as T)}
      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {opcoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
    </select>
  );
}

export function Marcar({ marcado, onChange, children }: { marcado: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm">
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]" checked={marcado} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

/* Régua: mínimo, referência e máximo. */
export function CampoFaixa({ rotulo, ajuda, faixa, unidade, onChange }: { rotulo: string; ajuda?: string; faixa: Faixa; unidade: Unidade; onChange: (f: Faixa) => void }) {
  const ruim = !(faixa.min > 0 && faixa.min <= faixa.ref && faixa.ref <= faixa.max);
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{rotulo}</Label>
      <div className="grid max-w-xl grid-cols-3 gap-3">
        <div className="space-y-1"><span className="text-xs text-muted-foreground">Mínimo</span><Num valor={faixa.min} unidade={unidade} invalido={ruim} rotulo={rotulo + ": mínimo"} onChange={(v) => onChange({ ...faixa, min: v })} /></div>
        <div className="space-y-1"><span className="text-xs font-semibold">Referência</span><Num valor={faixa.ref} unidade={unidade} invalido={ruim} rotulo={rotulo + ": referência"} className="[&_input]:border-secondary [&_input]:border-2" onChange={(v) => onChange({ ...faixa, ref: v })} /></div>
        <div className="space-y-1"><span className="text-xs text-muted-foreground">Máximo</span><Num valor={faixa.max} unidade={unidade} invalido={ruim} rotulo={rotulo + ": máximo"} onChange={(v) => onChange({ ...faixa, max: v })} /></div>
      </div>
      {ruim
        ? <p className="text-xs text-destructive">A referência precisa ficar entre o mínimo e o máximo, todos maiores que zero.</p>
        : ajuda && <p className="text-xs text-muted-foreground">{ajuda}</p>}
    </div>
  );
}

export function Bloco({ titulo, nota, children, acoes }: { titulo: string; nota?: ReactNode; children: ReactNode; acoes?: ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-4">
        <div className="space-y-1">
          <CardTitle className="text-base">{titulo}</CardTitle>
          {nota && <CardDescription>{nota}</CardDescription>}
        </div>
        {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

export const Grade = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", className)}>{children}</div>
);
