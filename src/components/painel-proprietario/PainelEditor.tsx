/* Painel do proprietário de uma proposta: abas de parâmetros, conferência interna, prévia e publicação.
   Componente só de tela: recebe os dados e avisa as mudanças. Quem carrega e grava é a página (PainelProprietario).

   Publicar FECHA o painel: daí em diante os parâmetros não mudam (as abas ficam travadas e o banco recusa a gravação),
   para o proprietário não ver a proposta mudar com o link no ar. Mudou a proposta? Cadastra-se outra proposta para a
   gleba e cria-se o painel dela, copiando os parâmetros: sai com nome e código novos. Só administrador reabre. */
import { useMemo, useState, type ReactNode } from "react";
import { Copy, ExternalLink, Eye, KeyRound, Lock, LockOpen, Pencil } from "lucide-react";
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
import { codigoDaProposta, dataBr, dataHora, hojeIso, inteiro, NOME_CENARIO, pct, reais, reaisMi } from "@/painel-proprietario/formato";
import type { OrigemPerdigueiro } from "@/painel-proprietario/origem";
import { fluxoFinanceira, produto, referencia } from "@/painel-proprietario/proposta/calculo";
import { margemInterna } from "@/painel-proprietario/proposta/interno";
import { montarPacote, pendencias } from "@/painel-proprietario/proposta/pacote";
import { molde } from "@/painel-proprietario/proposta/textos";
import type { Ajustes, Institucional, Proposta } from "@/painel-proprietario/proposta/tipos";
import { linkDoProprietario, novaSenha } from "@/painel-proprietario/rotas";
import type { ViabilidadeDoPainel } from "@/viabilidade/painel";
import { AbaCenarios, AbaCustos, AbaDeducoes, AbaMercado, AbaNegocio, AbaProduto, AbaSecoes, type PropsAba } from "./abas";
import { Bloco } from "./campos";
import { Moldura, type EdicaoNaPrevia } from "./Moldura";

const ABAS = [
  { id: "negocio", nome: "Negócio" },
  { id: "produto", nome: "Produto e réguas" },
  { id: "cenarios", nome: "Cenários" },
  { id: "deducoes", nome: "Deduções e prazos" },
  { id: "mercado", nome: "Mercado" },
  { id: "custos", nome: "Custos e IPCA" },
  { id: "secoes", nome: "Seções e textos" },
  { id: "publicar", nome: "Publicar" },
  { id: "previa", nome: "Prévia" },
] as const;

export interface PropsPainelEditor {
  painel: Proposta;
  onChange: (p: Proposta) => void;
  /* O padrão da Young ("Quem somos", textos, seções ocultas). Só leitura aqui: muda na tela "Padrão do painel". */
  institucional: Institucional;
  origem: OrigemPerdigueiro | null;
  /* Viabilidades da gleba da proposta: a aba Negócio oferece trazer as premissas de uma delas (cópia). */
  viabilidades?: ViabilidadeDoPainel[];
  publicacao: InfoPublicacao | null;
  /* Quando o painel foi fechado (publicado). Nulo = aberto para edição. */
  fechadoEm: string | null;
  admin: boolean;
  /* Publica e fecha; com o painel já fechado e no ar, só troca a senha. Senha nula = manter a atual. */
  publicar: (senha: string | null) => Promise<void>;
  tirarDoAr: () => Promise<void>;
  reabrir: () => Promise<void>;
}

export function PainelEditor({ painel: p, onChange, institucional, origem, viabilidades, publicacao, fechadoEm, admin, publicar, tirarDoAr, reabrir }: PropsPainelEditor) {
  const fechado = !!fechadoEm;
  const set = (parte: Partial<Proposta>) => { if (!fechado) onChange({ ...p, ...parte, atualizadaEm: new Date().toISOString() }); };
  const props: PropsAba = { p, set, origem, inst: institucional, viabilidades };
  const [ocupado, setOcupado] = useState(false);
  async function reabrirPainel() {
    setOcupado(true);
    try { await reabrir(); toast.success("Painel reaberto para edição."); } catch (e) { toast.error("Não foi possível reabrir: " + (e as Error).message); }
    setOcupado(false);
  }
  return (
    <div className="space-y-4">
      {fechado && (
        <Alert className="border-secondary/40 bg-secondary/5">
          <Lock className="h-4 w-4" />
          <AlertTitle>Painel fechado em {dataHora(fechadoEm)}: foi publicado para o proprietário</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>
              Os parâmetros não podem mais ser alterados, para o proprietário não ver a proposta mudar com o link na mão.
              Se a proposta mudou, cadastre uma nova proposta para esta gleba em Propostas e crie o painel dela copiando os parâmetros deste:
              ela sai com outro nome e outro código (esta é a <strong>{p.nome}</strong>, código {codigoDaProposta(p.slug)}).
            </p>
            {admin ? (
              <AlertDialog>
                <AlertDialogTrigger asChild><Button type="button" variant="outline" size="sm" disabled={ocupado}><LockOpen className="mr-1 h-4 w-4" />Reabrir para edição</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Reabrir este painel para edição?</AlertDialogTitle>
                    <AlertDialogDescription>
                      O link continua no ar com o conteúdo já publicado, e o nome e o código da proposta não mudam: o proprietário só vê as alterações quando o painel for publicado de novo.
                      Use para corrigir erros; para uma proposta diferente, o certo é cadastrar outra.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={reabrirPainel}>Reabrir</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : (
              <p className="text-xs text-muted-foreground">Só um administrador do Perdigueiro pode reabrir um painel fechado.</p>
            )}
          </AlertDescription>
        </Alert>
      )}
      <Tabs defaultValue="negocio" className="space-y-4">
        <div className="overflow-x-auto">
          <TabsList className="h-auto w-max">
            {ABAS.map((a) => <TabsTrigger key={a.id} value={a.id}>{a.nome}</TabsTrigger>)}
          </TabsList>
        </div>
        <TabsContent value="previa" className="mt-0"><Previa p={p} inst={institucional} fechado={fechado} onChange={onChange} /></TabsContent>
        {ABAS.filter((a) => a.id !== "previa").map((a) => (
          <TabsContent key={a.id} value={a.id} className="mt-0">
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
              {a.id === "publicar" ? (
                <div className="min-w-0"><Publicar p={p} info={publicacao} fechado={fechado} publicar={publicar} tirarDoAr={tirarDoAr} /></div>
              ) : (
                /* Painel fechado: todos os campos da aba ficam desativados de uma vez. */
                <fieldset disabled={fechado} className="m-0 min-w-0 border-0 p-0 disabled:opacity-80">
                  {a.id === "negocio" && <AbaNegocio {...props} />}
                  {a.id === "produto" && <AbaProduto {...props} />}
                  {a.id === "cenarios" && <AbaCenarios {...props} />}
                  {a.id === "deducoes" && <AbaDeducoes {...props} />}
                  {a.id === "mercado" && <AbaMercado {...props} />}
                  {a.id === "custos" && <AbaCustos {...props} />}
                  {a.id === "secoes" && <AbaSecoes {...props} />}
                </fieldset>
              )}
              <Conferencia p={p} fechado={fechado} />
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

/* Conferência interna: o que sai na referência e nos extremos das réguas. Nunca vai ao proprietário. */
function Conferencia({ p, fechado }: { p: Proposta; fechado: boolean }) {
  const falta = fechado ? [] : pendencias(p);
  // Piso: menos lotes e mais baratos por m². Teto: mais lotes e mais caros por m².
  const pontos: { nome: string; a: Ajustes }[] = [
    { nome: "Piso", a: { aproveitamento: p.aproveitamento.min, tamanhoLote: p.tamanhoLote.max, valorM2: p.valorM2.min } },
    { nome: "Referência", a: referencia(p) },
    { nome: "Teto", a: { aproveitamento: p.aproveitamento.max, tamanhoLote: p.tamanhoLote.min, valorM2: p.valorM2.max } },
  ];
  const pronto = p.areaGlebaM2 > 0 && p.tamanhoLote.ref > 0 && p.tamanhoLote.min > 0 && p.valorM2.ref > 0;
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
          <p className="text-sm text-muted-foreground">Preencha área, tamanho do lote e valor por m² para ver os números.</p>
        ) : (
          <>
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b text-xs text-muted-foreground"><th />{linhas.map((l) => <th key={l.nome} className="pb-1 pl-2 text-right font-medium">{l.nome}</th>)}</tr>
              </thead>
              <tbody>
                {linha("Lotes", (l) => inteiro(l.pr.lotes))}
                {linha("Lotes do proprietário", (l) => inteiro(l.pr.lotesProprietario))}
                {linha("Valor do lote", (l) => reais(l.pr.valorLote))}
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

function Confirmar({ gatilho, titulo, texto, acao, aoConfirmar }: { gatilho: ReactNode; titulo: string; texto: ReactNode; acao: string; aoConfirmar: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{gatilho}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription asChild><div className="space-y-2 text-sm text-muted-foreground">{texto}</div></AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={aoConfirmar}>{acao}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Publicar({ p, info, fechado, publicar, tirarDoAr }: {
  p: Proposta; info: InfoPublicacao | null; fechado: boolean; publicar: (senha: string | null) => Promise<void>; tirarDoAr: () => Promise<void>;
}) {
  const [senha, setSenha] = useState<string | null>(null); // só existe na tela, logo depois de gerada
  const [ocupado, setOcupado] = useState(false);
  const falta = fechado ? [] : pendencias(p);
  const link = linkDoProprietario(p.slug);
  const vencida = !!p.validade && p.validade < hojeIso();

  async function executar(acao: () => Promise<void>, sucesso: string) {
    setOcupado(true);
    try { await acao(); toast.success(sucesso); } catch (e) { toast.error("Não foi possível concluir: " + (e as Error).message); }
    setOcupado(false);
  }
  const gerar = (senhaNova: boolean, sucesso: string) => {
    const nova = senhaNova ? novaSenha() : null;
    return executar(async () => { await publicar(nova); if (nova) setSenha(nova); }, sucesso);
  };
  async function copiar(texto: string, oQue: string) {
    try { await navigator.clipboard.writeText(texto); toast.success(oQue + " copiado."); } catch { toast.error("Não foi possível copiar."); }
  }
  const avisoDeFechamento = (
    <>
      <p>O proprietário passa a abrir a página com o link e a senha, e <strong>o painel fica fechado</strong>: os parâmetros, as seções e os textos não poderão mais ser alterados.</p>
      <p>Se a proposta mudar depois, cadastra-se uma nova proposta para a gleba (com outro nome e outro código). Só um administrador reabre um painel fechado.</p>
      <p>Confira a aba "Prévia" antes de publicar.</p>
    </>
  );

  return (
    <Bloco titulo="Link e senha do proprietário" nota="O proprietário abre o link, digita a senha e vê a página. Só vai para ele o que aparece na prévia.">
      <p className="text-sm">Esta é a <strong>{p.nome}</strong>, código <span className="font-mono tracking-wider">{codigoDaProposta(p.slug)}</span>. Nome e código aparecem na capa da página.</p>

      {falta.length > 0 && (
        <Alert>
          <AlertTitle>Antes de publicar, falta:</AlertTitle>
          <AlertDescription><ul className="list-disc pl-4">{falta.map((x) => <li key={x}>{x}</li>)}</ul></AlertDescription>
        </Alert>
      )}

      {!info && !fechado && falta.length === 0 && (
        <Confirmar
          gatilho={<Button type="button" disabled={ocupado}><KeyRound className="mr-2 h-4 w-4" />Publicar e fechar o painel</Button>}
          titulo="Publicar esta proposta e fechar o painel?" texto={avisoDeFechamento} acao="Publicar e fechar"
          aoConfirmar={() => gerar(true, "Publicado. Anote a senha.")}
        />
      )}

      {!info && fechado && (
        <>
          <Alert><AlertDescription>A página está fora do ar: o link não abre. O painel continua fechado, com o conteúdo como foi publicado.</AlertDescription></Alert>
          <Button type="button" disabled={ocupado} onClick={() => gerar(true, "Página no ar de novo. Anote a senha.")}><KeyRound className="mr-2 h-4 w-4" />Pôr no ar de novo, com senha nova</Button>
        </>
      )}

      {info && (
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
          {!fechado && (
            <Alert>
              <AlertTitle>Painel reaberto por um administrador</AlertTitle>
              <AlertDescription>O proprietário continua vendo a versão publicada em {dataHora(info.publicadaEm)}. As alterações só chegam a ele quando o painel for publicado de novo, o que o fecha outra vez.</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {!fechado && falta.length === 0 && (
              <Confirmar
                gatilho={<Button type="button" disabled={ocupado}>Publicar as alterações e fechar (mesma senha)</Button>}
                titulo="Publicar as alterações e fechar o painel?" texto={<p>O proprietário passa a ver o conteúdo novo com o mesmo link, a mesma senha e o mesmo código. O painel fica fechado de novo.</p>}
                acao="Publicar e fechar" aoConfirmar={() => gerar(false, "Alterações publicadas. Painel fechado.")}
              />
            )}
            {fechado && <Button type="button" variant="outline" disabled={ocupado} onClick={() => gerar(true, "Senha trocada. Anote a nova.")}>Trocar a senha</Button>}
            <Confirmar
              gatilho={<Button type="button" variant="ghost" className="text-destructive hover:text-destructive" disabled={ocupado}>Tirar do ar</Button>}
              titulo="Tirar a página do ar?"
              texto={<p>O link deixa de abrir para o proprietário. O painel e o registro de aberturas continuam aqui; para voltar ao ar será gerada uma senha nova.</p>}
              acao="Tirar do ar" aoConfirmar={() => executar(async () => { await tirarDoAr(); setSenha(null); }, "Página fora do ar.")}
            />
          </div>
          <p className="text-xs text-muted-foreground">Envie o link e a senha por canais diferentes (por exemplo, o link por e-mail e a senha por telefone).</p>
        </>
      )}
    </Bloco>
  );
}

/* Prévia da proposta. No modo de edição (painel aberto), ocultar/mostrar blocos e alterar textos na própria página;
   cada mudança entra no painel e é gravada por quem recebe onChange. No modo "como o proprietário vê", vai o pacote
   real: sem os dados dos blocos ocultos. */
function Previa({ p, inst, fechado, onChange }: { p: Proposta; inst: Institucional; fechado: boolean; onChange: (p: Proposta) => void }) {
  const [editar, setEditar] = useState(!fechado);
  const editavel = editar && !fechado;
  const pacote = useMemo(() => montarPacote(p, inst, { completo: editavel }), [p, inst, editavel]);
  function aoEditar(m: EdicaoNaPrevia) {
    const parte: Partial<Proposta> = {};
    if (m.ocultas) parte.ocultas = m.ocultas;
    if (m.texto) {
      const textos = { ...p.textos };
      // Texto igual ao do padrão da Young deixa de ser uma alteração desta proposta.
      if (!m.texto.valor || m.texto.valor === molde(inst.textos, m.texto.chave)) delete textos[m.texto.chave]; else textos[m.texto.chave] = m.texto.valor;
      parte.textos = textos;
    }
    onChange({ ...p, ...parte, atualizadaEm: new Date().toISOString() });
  }
  return (
    <Moldura pacote={pacote} editavel={editavel} aoEditar={aoEditar}>
      {!fechado && (
        <>
          <span className="mx-1 h-6 w-px bg-border" aria-hidden="true" />
          <Button type="button" size="sm" variant={editar ? "default" : "outline"} onClick={() => setEditar(true)}><Pencil className="mr-1 h-4 w-4" />Editar na prévia</Button>
          <Button type="button" size="sm" variant={!editar ? "default" : "outline"} onClick={() => setEditar(false)}><Eye className="mr-1 h-4 w-4" />Como o proprietário vê</Button>
        </>
      )}
      <span className="text-sm text-muted-foreground">
        {editavel
          ? "Clique num texto para alterar; use Ocultar/Mostrar em cada bloco. Vale só para esta proposta e é gravado na hora."
          : "É exatamente o que o proprietário recebe: a página só conhece os dados liberados pelo painel."}
      </span>
    </Moldura>
  );
}
