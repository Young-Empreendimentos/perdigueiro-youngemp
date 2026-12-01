/* Painel do proprietário de uma proposta: abas de parâmetros, conferência interna, prévia e publicação.
   Componente só de tela: recebe os dados e avisa as mudanças. Quem carrega e grava é a página (PainelProprietario). */
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, ExternalLink, KeyRound, Monitor, Smartphone } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { InfoPublicacao } from "@/painel-proprietario/dados/banco";
import { dataBr, dataHora, hojeIso, inteiro, NOME_CENARIO, pct, reais, reaisMi } from "@/painel-proprietario/formato";
import type { OrigemPerdigueiro } from "@/painel-proprietario/origem";
import { fluxoFinanceira, produto, referencia } from "@/painel-proprietario/proposta/calculo";
import { margemInterna } from "@/painel-proprietario/proposta/interno";
import { montarPacote, pendencias } from "@/painel-proprietario/proposta/pacote";
import type { Ajustes, Institucional, Proposta } from "@/painel-proprietario/proposta/tipos";
import { linkDoProprietario, novaSenha, ROTA_PREVIA } from "@/painel-proprietario/rotas";
import { AbaCenarios, AbaDeducoes, AbaInstitucional, AbaMercado, AbaModulos, AbaNegocio, AbaProduto, type PropsAba } from "./abas";
import { Bloco } from "./campos";

const ABAS = [
  { id: "negocio", nome: "Negócio" },
  { id: "produto", nome: "Produto e réguas" },
  { id: "cenarios", nome: "Cenários" },
  { id: "deducoes", nome: "Deduções e prazos" },
  { id: "mercado", nome: "Mercado" },
  { id: "modulos", nome: "Módulos" },
  { id: "institucional", nome: "Quem somos" },
  { id: "publicar", nome: "Publicar" },
  { id: "previa", nome: "Prévia" },
] as const;

export interface PropsPainelEditor {
  painel: Proposta;
  onChange: (p: Proposta) => void;
  institucional: Institucional;
  onChangeInstitucional: (i: Institucional) => void;
  origem: OrigemPerdigueiro | null;
  publicacao: InfoPublicacao | null;
  /* senha nula = manter a senha atual. Devolve a situação nova da publicação. */
  publicar: (senha: string | null) => Promise<void>;
  tirarDoAr: () => Promise<void>;
}

export function PainelEditor({ painel: p, onChange, institucional, onChangeInstitucional, origem, publicacao, publicar, tirarDoAr }: PropsPainelEditor) {
  const set = (parte: Partial<Proposta>) => onChange({ ...p, ...parte, atualizadaEm: new Date().toISOString() });
  const props: PropsAba = { p, set, origem };
  return (
    <Tabs defaultValue="negocio" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="h-auto w-max">
          {ABAS.map((a) => <TabsTrigger key={a.id} value={a.id}>{a.nome}</TabsTrigger>)}
        </TabsList>
      </div>
      <TabsContent value="previa" className="mt-0"><Previa p={p} inst={institucional} /></TabsContent>
      {ABAS.filter((a) => a.id !== "previa").map((a) => (
        <TabsContent key={a.id} value={a.id} className="mt-0">
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0">
              {a.id === "negocio" && <AbaNegocio {...props} />}
              {a.id === "produto" && <AbaProduto {...props} />}
              {a.id === "cenarios" && <AbaCenarios {...props} />}
              {a.id === "deducoes" && <AbaDeducoes {...props} />}
              {a.id === "mercado" && <AbaMercado {...props} />}
              {a.id === "modulos" && <AbaModulos {...props} />}
              {a.id === "institucional" && <AbaInstitucional inst={institucional} onChange={onChangeInstitucional} />}
              {a.id === "publicar" && <Publicar p={p} info={publicacao} publicar={publicar} tirarDoAr={tirarDoAr} />}
            </div>
            <Conferencia p={p} />
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}

/* Conferência interna: o que sai na referência e nos extremos das réguas. Nunca vai ao proprietário. */
function Conferencia({ p }: { p: Proposta }) {
  const falta = pendencias(p);
  const pontos: { nome: string; a: Ajustes }[] = [
    { nome: "Piso", a: { aproveitamento: p.aproveitamento.min, tamanhoLote: p.tamanhoLote.max, valorLote: p.valorLote.min } },
    { nome: "Referência", a: referencia(p) },
    { nome: "Teto", a: { aproveitamento: p.aproveitamento.max, tamanhoLote: p.tamanhoLote.min, valorLote: p.valorLote.max } },
  ];
  const pronto = p.areaGlebaM2 > 0 && p.tamanhoLote.ref > 0 && p.tamanhoLote.min > 0 && p.valorLote.ref > 0;
  const linhas = pronto
    ? pontos.map(({ nome, a }) => {
        const pr = produto(p, a);
        return { nome, pr, fin: fluxoFinanceira(p, a, p.cenarios.realista).total, mF: margemInterna(p, a, "financeira"), mFis: margemInterna(p, a, "fisica") };
      })
    : [];
  const linha = (rotulo: string, valor: (l: (typeof linhas)[number]) => string, forte = false) => (
    <tr className={cn("border-b last:border-0", forte && "font-semibold")}>
      <td className="py-1.5 pr-2 text-left">{rotulo}</td>
      {linhas.map((l) => <td key={l.nome} className="whitespace-nowrap py-1.5 pl-2 text-right tabular-nums">{valor(l)}</td>)}
    </tr>
  );
  return (
    <Card className="border-t-4 border-t-primary xl:sticky xl:top-4">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Conferência interna</CardTitle>
        <CardDescription>Só a Young vê. Piso e teto são os extremos das três réguas ao mesmo tempo.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {!pronto ? (
          <p className="text-sm text-muted-foreground">Preencha área, tamanho do lote e valor para ver os números.</p>
        ) : (
          <>
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b text-xs text-muted-foreground"><th />{linhas.map((l) => <th key={l.nome} className="pb-1 pl-2 text-right font-medium">{l.nome}</th>)}</tr>
              </thead>
              <tbody>
                {linha("Lotes", (l) => inteiro(l.pr.lotes))}
                {linha("Lotes do proprietário", (l) => inteiro(l.pr.lotesProprietario))}
                {linha("VGV total", (l) => reaisMi(l.pr.vgv))}
                {linha("Parte dele em lotes", (l) => reaisMi(l.pr.vgvProprietario))}
                {linha(`Permuta financeira (${NOME_CENARIO.realista.toLowerCase()})`, (l) => reaisMi(l.fin))}
                {linha("Obra pelo custo base", (l) => reaisMi(l.mF.obra))}
                {linha("Obra por lote", (l) => reais(l.mF.obraPorLote))}
                {linha("Margem Young, financeira", (l) => pct(l.mF.margem), true)}
                {linha("Margem Young, física", (l) => pct(l.mFis.margem), true)}
              </tbody>
            </table>
            <p className="text-xs text-muted-foreground">Margem sobre o VGV a preço à vista, depois de comissão, impostos e obra pelo custo base; antes de marketing e custo fixo. Não substitui a viabilidade.</p>
          </>
        )}
        {falta.length > 0 && (
          <Alert>
            <AlertTitle className="text-sm">Falta para publicar</AlertTitle>
            <AlertDescription><ul className="list-disc pl-4 text-xs">{falta.map((x) => <li key={x}>{x}</li>)}</ul></AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

function Publicar({ p, info, publicar, tirarDoAr }: { p: Proposta; info: InfoPublicacao | null; publicar: (senha: string | null) => Promise<void>; tirarDoAr: () => Promise<void> }) {
  const [senha, setSenha] = useState<string | null>(null); // só existe na tela, logo depois de gerada
  const [ocupado, setOcupado] = useState(false);
  const falta = pendencias(p);
  const link = linkDoProprietario(p.slug);
  const vencida = !!p.validade && p.validade < hojeIso();
  const desatualizada = !!info && info.publicadaEm < p.atualizadaEm;

  async function executar(acao: () => Promise<void>, sucesso: string) {
    setOcupado(true);
    try { await acao(); toast.success(sucesso); } catch (e) { toast.error("Não foi possível concluir: " + (e as Error).message); }
    setOcupado(false);
  }
  const gerar = (trocarSenha: boolean) => {
    const nova = trocarSenha ? novaSenha() : null;
    return executar(async () => { await publicar(nova); if (nova) setSenha(nova); }, trocarSenha ? "Publicado. Anote a senha." : "Publicação atualizada.");
  };
  async function copiar(texto: string, oQue: string) {
    try { await navigator.clipboard.writeText(texto); toast.success(oQue + " copiado."); } catch { toast.error("Não foi possível copiar."); }
  }

  return (
    <Bloco titulo="Link e senha do proprietário" nota="O proprietário abre o link, digita a senha e vê a página. Só vai para ele o que aparece na prévia.">
      {falta.length > 0 ? (
        <Alert>
          <AlertTitle>Antes de gerar o link, falta:</AlertTitle>
          <AlertDescription><ul className="list-disc pl-4">{falta.map((x) => <li key={x}>{x}</li>)}</ul></AlertDescription>
        </Alert>
      ) : !info ? (
        <Button type="button" disabled={ocupado} onClick={() => gerar(true)}><KeyRound className="mr-2 h-4 w-4" />Gerar link e senha</Button>
      ) : (
        <>
          <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[90px_1fr]">
            <dt className="text-muted-foreground">Link</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <code className="break-all rounded bg-muted px-2 py-1 text-xs">{link}</code>
              <Button type="button" variant="outline" size="sm" onClick={() => copiar(link, "Link")}><Copy className="mr-1 h-3.5 w-3.5" />Copiar</Button>
              <Button type="button" variant="outline" size="sm" asChild><a href={link} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-1 h-3.5 w-3.5" />Abrir</a></Button>
            </dd>
            <dt className="text-muted-foreground">Senha</dt>
            <dd className="flex flex-wrap items-center gap-2">
              {senha ? (
                <>
                  <code className="rounded bg-muted px-3 py-1 text-lg font-semibold tracking-widest">{senha}</code>
                  <Button type="button" variant="outline" size="sm" onClick={() => copiar(senha, "Senha")}><Copy className="mr-1 h-3.5 w-3.5" />Copiar</Button>
                </>
              ) : (
                <span className="text-muted-foreground">A senha só aparece na hora em que é gerada. Se não foi anotada, troque a senha.</span>
              )}
            </dd>
            <dt className="text-muted-foreground">Situação</dt>
            <dd>
              Publicada em {dataHora(info.publicadaEm)} · {vencida ? <strong className="text-destructive">vencida em {dataBr(p.validade)}: o link não abre</strong> : "válida até " + dataBr(p.validade)}
            </dd>
            <dt className="text-muted-foreground">Aberturas</dt>
            <dd>
              {info.aberturas === 0 ? "O proprietário ainda não abriu." : `Aberta ${info.aberturas} ${info.aberturas === 1 ? "vez" : "vezes"}; a última em ${dataHora(info.ultimaAbertura)}.`}
              {info.senhasErradas > 0 && <span className="text-muted-foreground"> {info.senhasErradas} {info.senhasErradas === 1 ? "tentativa" : "tentativas"} com senha errada.</span>}
              {info.bloqueadaAte && <strong className="text-destructive"> Bloqueada até {dataHora(info.bloqueadaAte)} por excesso de senhas erradas (trocar a senha desbloqueia).</strong>}
            </dd>
          </dl>
          {senha && <Alert><AlertDescription>Anote a senha agora: ela não fica guardada e não aparece de novo depois que você sair desta tela.</AlertDescription></Alert>}
          {desatualizada && <Alert><AlertDescription>O painel foi alterado depois da publicação. O proprietário continua vendo a versão publicada até você atualizar.</AlertDescription></Alert>}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant={desatualizada ? "default" : "outline"} disabled={ocupado} onClick={() => gerar(false)}>Atualizar a publicação (mesma senha)</Button>
            <Button type="button" variant="outline" disabled={ocupado} onClick={() => gerar(true)}>Trocar a senha</Button>
            <AlertDialog>
              <AlertDialogTrigger asChild><Button type="button" variant="ghost" className="text-destructive hover:text-destructive" disabled={ocupado}>Tirar do ar</Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Tirar a página do ar?</AlertDialogTitle>
                  <AlertDialogDescription>O link deixa de abrir para o proprietário. O painel e o registro de aberturas continuam aqui; para voltar ao ar será gerada uma senha nova.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => executar(async () => { await tirarDoAr(); setSenha(null); }, "Página fora do ar.")}>Tirar do ar</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
          <p className="text-xs text-muted-foreground">Envie o link e a senha por canais diferentes (por exemplo, o link por e-mail e a senha por telefone).</p>
        </>
      )}
    </Bloco>
  );
}

/* Prévia: a própria página do proprietário, numa moldura, recebendo o pacote por mensagem (mesma origem). */
function Previa({ p, inst }: { p: Proposta; inst: Institucional }) {
  const moldura = useRef<HTMLIFrameElement>(null);
  const [celular, setCelular] = useState(true);
  const pacote = useMemo(() => montarPacote(p, inst), [p, inst]);
  const atual = useRef(pacote);
  atual.current = pacote;
  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.tipo !== "previa-pronta") return;
      moldura.current?.contentWindow?.postMessage({ tipo: "pacote-previa", pacote: atual.current }, window.location.origin);
    };
    window.addEventListener("message", ouvir);
    return () => window.removeEventListener("message", ouvir);
  }, []);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant={celular ? "default" : "outline"} onClick={() => setCelular(true)}><Smartphone className="mr-1 h-4 w-4" />Celular</Button>
        <Button type="button" size="sm" variant={!celular ? "default" : "outline"} onClick={() => setCelular(false)}><Monitor className="mr-1 h-4 w-4" />Computador</Button>
        <span className="text-sm text-muted-foreground">É exatamente o que o proprietário recebe: a página só conhece os dados liberados pelo painel.</span>
      </div>
      <iframe
        ref={moldura} title="Prévia da página do proprietário" src={ROTA_PREVIA}
        className={cn("block h-[calc(100vh-16rem)] min-h-[520px] bg-white", celular ? "mx-auto w-[390px] max-w-full rounded-3xl border-[6px] border-foreground" : "w-full rounded-lg border")}
      />
    </div>
  );
}
