/* Lista de todos os textos da página do proprietário, por seção, para alterar um a um. Serve ao padrão da Young
   (a base é o texto do sistema) e a cada proposta (a base é o padrão da Young). Campo vazio = vale a base. */
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TAMANHO_MAXIMO, TEXTOS } from "@/painel-proprietario/proposta/textos";
import { Bloco } from "./campos";

const VARIAVEIS_GERAIS = ["proprietario", "cidade", "gleba", "tipo", "permuta", "area", "licenciamento", "inicioVendas", "mesObras", "validade", "responsavel"];

export function EditorDeTextos({ alterados, base, nomeDaBase, onChange, nota }: {
  alterados: Record<string, string>;
  base: (chave: string) => string;      // o texto que vale quando não há alteração
  nomeDaBase: string;                   // "texto do sistema" ou "padrão da Young"
  onChange: (textos: Record<string, string>) => void;
  nota: string;
}) {
  const [filtro, setFiltro] = useState("");
  const f = filtro.trim().toLowerCase();
  const alterado = (chave: string) => { const v = alterados[chave]; return typeof v === "string" && v.trim() !== "" && v.trim() !== base(chave); };
  const vistos = TEXTOS.filter((t) => !f || (t.secao + " " + t.rotulo + " " + base(t.chave) + " " + (alterados[t.chave] ?? "")).toLowerCase().includes(f));
  const secoes = [...new Set(vistos.map((t) => t.secao))];
  const mudarTexto = (chave: string, valor: string) => onChange({ ...alterados, [chave]: valor.slice(0, TAMANHO_MAXIMO) });
  const voltar = (chave: string) => { const t = { ...alterados }; delete t[chave]; onChange(t); };
  const quantos = TEXTOS.filter((t) => alterado(t.chave)).length;
  return (
    <div className="space-y-4">
      <Bloco titulo="Textos da página do proprietário" nota={`${TEXTOS.length} textos; ${quantos} ${quantos === 1 ? "alterado" : "alterados"} em relação ao ${nomeDaBase}. ${nota}`}>
        <p className="text-sm text-muted-foreground">
          O que está entre chaves é trocado pelo valor de cada proposta. Valem em qualquer texto: {VARIAVEIS_GERAIS.map((v) => <code key={v} className="mr-1 rounded bg-muted px-1 text-xs">{"{" + v + "}"}</code>)}
        </p>
        <Input type="search" placeholder="Procurar um texto" value={filtro} onChange={(e) => setFiltro(e.target.value)} className="max-w-md" />
      </Bloco>
      {secoes.map((sec) => {
        const lista = vistos.filter((t) => t.secao === sec);
        const mudados = lista.filter((t) => alterado(t.chave)).length;
        return (
          // Cada seção começa recolhida, para a lista não virar uma parede; com busca, abre o que foi encontrado.
          <details key={sec + (f ? "-busca" : "")} open={!!f} className="rounded-lg border bg-card">
            <summary className="cursor-pointer px-5 py-3 font-semibold">
              {sec} <span className="font-normal text-muted-foreground">· {lista.length} {lista.length === 1 ? "texto" : "textos"}{mudados ? ` · ${mudados} ${mudados === 1 ? "alterado" : "alterados"}` : ""}</span>
            </summary>
            <div className="space-y-4 border-t px-5 py-4">
              {lista.map((t) => {
                const valor = alterados[t.chave] ?? base(t.chave);
                const mudou = alterado(t.chave);
                return (
                  <div key={t.chave} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor={"texto-" + t.chave} className="text-sm font-medium">
                        {t.rotulo}{mudou && <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-normal text-primary">alterado</span>}
                      </label>
                      {mudou && <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => voltar(t.chave)}><RotateCcw className="mr-1 h-3.5 w-3.5" />Voltar ao {nomeDaBase}</Button>}
                    </div>
                    {t.longo || valor.length > 110
                      ? <Textarea id={"texto-" + t.chave} rows={3} value={valor} onChange={(e) => mudarTexto(t.chave, e.target.value)} />
                      : <Input id={"texto-" + t.chave} type="text" value={valor} onChange={(e) => mudarTexto(t.chave, e.target.value)} />}
                    {(t.variaveis || mudou || !valor.trim()) && (
                      <p className="text-xs text-muted-foreground">
                        {t.variaveis && <>Também aceita: {t.variaveis.map((v) => "{" + v + "}").join(" ")}. </>}
                        {!valor.trim() ? `Vazio: vale o ${nomeDaBase}. ` : ""}
                        {mudou && <>No {nomeDaBase}: {base(t.chave)}</>}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}
      {!vistos.length && <p className="text-sm text-muted-foreground">Nenhum texto encontrado para "{filtro}".</p>}
    </div>
  );
}
