import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Calculator, Plus, Search, Star } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OrigemDosCriterios } from "@/components/viabilidade/comuns";
import { NovaViabilidadeDialog } from "@/components/viabilidade/NovaViabilidadeDialog";
import { CHAVE_VIABILIDADES, useReferencias } from "@/hooks/useViabilidade";
import { listarViabilidades } from "@/viabilidade/dados";
import { dataBr, inteiro, NOME_CENARIO, valor } from "@/viabilidade/formato";
import { resumirViabilidade } from "@/viabilidade/premissas";

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Viabilidades: os estudos de viabilidade financeira das glebas, para decidir se a Young fecha ou não uma área.
 * Cada gleba pode ter vários, com nome, e um deles é o principal (o que aparece no detalhe da gleba).
 * O cálculo é o do sistema de Viabilidade de empreendimentos; aqui não há versão fechada nem previsto × realizado.
 */
export default function Viabilidades() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [busca, setBusca] = useState("");
  const [nova, setNova] = useState<{ aberta: boolean; glebaId: string | null }>({ aberta: false, glebaId: null });
  const lista = useQuery({ queryKey: CHAVE_VIABILIDADES, queryFn: listarViabilidades });
  const { data: referencias } = useReferencias();

  // /viabilidades?nova=<id da gleba>: abre a criação já com a gleba escolhida (atalho do detalhe da gleba).
  useEffect(() => {
    const glebaId = params.get("nova");
    if (glebaId === null) return;
    setNova({ aberta: true, glebaId: glebaId || null });
    setParams({}, { replace: true });
  }, [params, setParams]);

  const ok = referencias?.acesso === "ok";
  const linhas = useMemo(() => {
    const q = semAcento(busca.trim());
    return (lista.data ?? [])
      .filter((v) => !q || semAcento([v.nome, v.gleba?.apelido, v.gleba?.cidade, v.gleba?.numero ?? ""].join(" ")).includes(q))
      .map((v) => ({ v, s: resumirViabilidade(v.premissas, v.checklist, ok ? referencias.parametros : null, ok ? referencias.criterios : null) }));
  }, [lista.data, busca, ok, referencias]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><Calculator className="h-6 w-6 text-primary" />Viabilidades</h1>
          <p className="text-sm text-muted-foreground">Estudos de viabilidade das glebas: margem, exposição de caixa, payback, VPL e TIR, com os critérios de investimento da Young.</p>
        </div>
        <Button onClick={() => setNova({ aberta: true, glebaId: null })}><Plus className="mr-2 h-4 w-4" />Nova viabilidade</Button>
      </div>

      {referencias && referencias.acesso !== "ok" && (
        <Alert>
          <AlertTitle>{referencias.acesso === "sem_acesso" ? "Esta conta não tem acesso aos critérios de investimento" : "Não foi possível ler os critérios de investimento"}</AlertTitle>
          <AlertDescription>
            {referencias.acesso === "sem_acesso"
              ? "Os critérios e a taxa de desconto ficam no sistema de Viabilidade, que só é lido por contas da Young (e-mail @youngempreendimentos.com.br). As viabilidades funcionam normalmente; só não aparecem os critérios atendidos e o VPL."
              : `O sistema de Viabilidade respondeu com erro (${referencias.mensagem}). Recarregue a página.`}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por gleba, cidade ou nome da viabilidade" aria-label="Buscar viabilidade" className="pl-9" />
        </div>
        {ok && <OrigemDosCriterios />}
      </div>

      {lista.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : lista.isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar as viabilidades: {(lista.error as Error).message}</p>
      ) : !lista.data?.length ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">Ainda não há viabilidade cadastrada</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">Crie a primeira escolhendo a gleba: a área, o percentual de permuta e o tamanho mínimo de lote dela já entram como premissas.</p>
          <Button className="mt-4" onClick={() => setNova({ aberta: true, glebaId: null })}><Plus className="mr-2 h-4 w-4" />Nova viabilidade</Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Gleba</TableHead>
                <TableHead>Viabilidade</TableHead>
                <TableHead className="text-right">Lotes</TableHead>
                <TableHead className="text-right">VGV à vista</TableHead>
                <TableHead className="text-right">Margem bruta</TableHead>
                <TableHead className="text-right">Exposição</TableHead>
                <TableHead className="text-right">Payback</TableHead>
                <TableHead className="text-right">TIR real</TableHead>
                {ok && <TableHead className="text-right">VPL</TableHead>}
                {ok && <TableHead>Critérios</TableHead>}
                <TableHead>Alterada</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map(({ v, s }) => (
                <TableRow
                  key={v.id} tabIndex={0} role="link" aria-label={`Abrir a viabilidade ${v.nome}`}
                  className="cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
                  onClick={() => navigate(`/viabilidades/${v.id}`)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`/viabilidades/${v.id}`); } }}
                >
                  <TableCell>
                    <span className="block font-medium">{v.gleba ? [v.gleba.numero !== null ? `nº ${v.gleba.numero}` : "", v.gleba.apelido].filter(Boolean).join(" · ") || "Sem apelido" : "Gleba não encontrada"}</span>
                    <span className="block text-xs text-muted-foreground">{v.gleba?.cidade}</span>
                  </TableCell>
                  <TableCell>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{v.nome}</span>
                      {v.principal && <Badge className="gap-1"><Star className="h-3 w-3" aria-hidden />Principal</Badge>}
                    </span>
                    <span className="block text-xs text-muted-foreground">{s.cenario ? `cenário ${NOME_CENARIO[s.cenario].toLowerCase()}` : "sem resultado ainda"}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{s.lotes > 0 ? inteiro(s.lotes) : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{s.vgv > 0 ? valor(s.vgv, "reais") : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{valor(s.margemBruta, "pct")}</TableCell>
                  <TableCell className="text-right tabular-nums">{valor(s.exposicao, "reais")}</TableCell>
                  <TableCell className="text-right tabular-nums">{!s.cenario ? "—" : s.payback === null ? "não retorna" : valor(s.payback, "meses")}</TableCell>
                  <TableCell className="text-right tabular-nums">{valor(s.tir, "pct")}</TableCell>
                  {ok && <TableCell className="text-right tabular-nums">{valor(s.vpl, "reais")}</TableCell>}
                  {ok && (
                    <TableCell className="whitespace-nowrap">
                      {s.criterios && s.cenario ? (
                        <>
                          <span className="font-medium tabular-nums">{s.criterios.atendem} de {s.criterios.total}</span>
                          {s.criterios.naoAtendem > 0 && <span className="block text-xs text-red-700">{s.criterios.naoAtendem} não {s.criterios.naoAtendem === 1 ? "atendido" : "atendidos"}</span>}
                        </>
                      ) : "—"}
                    </TableCell>
                  )}
                  <TableCell className="whitespace-nowrap">
                    <span className="block">{dataBr(v.atualizadoEm)}</span>
                    <span className="block text-xs text-muted-foreground">{v.atualizadoPorNome || v.criadoPorNome}</span>
                  </TableCell>
                </TableRow>
              ))}
              {!linhas.length && <TableRow><TableCell colSpan={ok ? 11 : 9} className="text-sm text-muted-foreground">Nenhuma viabilidade com esse texto.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      )}

      <NovaViabilidadeDialog open={nova.aberta} onOpenChange={(aberta) => setNova((n) => ({ ...n, aberta }))} glebaIdInicial={nova.glebaId} />
    </div>
  );
}
