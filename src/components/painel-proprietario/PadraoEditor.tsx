/* Editor do padrão do painel do proprietário: textos da página, seções exibidas, "Quem somos" (com fotos aéreas e
   selo) e a prévia com a proposta fictícia. Componente só de tela: quem carrega e grava é a página PainelPadrao. */
import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { enviarImagem } from "@/painel-proprietario/dados/banco";
import { OCULTAS_PADRAO } from "@/painel-proprietario/proposta/blocos";
import { montarPacote } from "@/painel-proprietario/proposta/pacote";
import { INSTITUCIONAL_PADRAO, propostaDeExemplo } from "@/painel-proprietario/proposta/padrao";
import { TAMANHO_MAXIMO, TEXTOS, textoPadrao } from "@/painel-proprietario/proposta/textos";
import type { Institucional } from "@/painel-proprietario/proposta/tipos";
import { Excluir, Incluir, ListaDeSecoes } from "./abas";
import { Bloco, Campo, Marcar, Num, Texto } from "./campos";
import { Moldura, type EdicaoNaPrevia } from "./Moldura";

const VARIAVEIS_GERAIS = ["proprietario", "cidade", "gleba", "tipo", "permuta", "area", "licenciamento", "inicioVendas", "mesObras", "validade", "responsavel"];

export function PadraoEditor({ inst, mudar, admin }: PropsAba & { admin: boolean }) {
  return (
    <Tabs defaultValue="textos" className="space-y-4">
      <TabsList className="h-auto">
        <TabsTrigger value="textos">Textos</TabsTrigger>
        <TabsTrigger value="secoes">Seções</TabsTrigger>
        <TabsTrigger value="quem-somos">Quem somos e fotos</TabsTrigger>
        <TabsTrigger value="previa">Prévia</TabsTrigger>
      </TabsList>
      <TabsContent value="previa" className="mt-0"><PreviaDoPadrao inst={inst} mudar={mudar} editavel={admin} /></TabsContent>
      {/* Quem não é administrador só lê: todos os campos ficam desativados de uma vez. */}
      <fieldset disabled={!admin} className="m-0 min-w-0 border-0 p-0">
        <TabsContent value="textos" className="mt-0"><AbaTextos inst={inst} mudar={mudar} /></TabsContent>
        <TabsContent value="secoes" className="mt-0">
          <Bloco
            titulo="Seções exibidas numa proposta nova" nota="Desmarque para ocultar. Cada proposta pode mudar isso depois, na aba Seções ou na prévia."
            acoes={<Button type="button" variant="outline" size="sm" onClick={() => mudar({ ocultas: [...OCULTAS_PADRAO] })}><RotateCcw className="mr-1 h-4 w-4" />Padrão do sistema</Button>}
          >
            <ListaDeSecoes ocultas={inst.ocultas} onChange={(o) => mudar({ ocultas: o })} />
          </Bloco>
        </TabsContent>
        <TabsContent value="quem-somos" className="mt-0"><AbaQuemSomos inst={inst} mudar={mudar} /></TabsContent>
      </fieldset>
    </Tabs>
  );
}

type PropsAba = { inst: Institucional; mudar: (parte: Partial<Institucional>) => void };

/* Todos os textos da página, agrupados por seção. Campo vazio = vale o texto do sistema. */
function AbaTextos({ inst, mudar }: PropsAba) {
  const [filtro, setFiltro] = useState("");
  const f = filtro.trim().toLowerCase();
  const vistos = TEXTOS.filter((t) => !f || (t.secao + " " + t.rotulo + " " + t.padrao + " " + (inst.textos[t.chave] ?? "")).toLowerCase().includes(f));
  const secoes = [...new Set(vistos.map((t) => t.secao))];
  const alterado = (chave: string) => { const v = inst.textos[chave]; return typeof v === "string" && v.trim() !== "" && v.trim() !== textoPadrao(chave); };
  const mudarTexto = (chave: string, valor: string) => mudar({ textos: { ...inst.textos, [chave]: valor.slice(0, TAMANHO_MAXIMO) } });
  const voltar = (chave: string) => { const t = { ...inst.textos }; delete t[chave]; mudar({ textos: t }); };
  const quantos = TEXTOS.filter((t) => alterado(t.chave)).length;
  return (
    <div className="space-y-4">
      <Bloco titulo="Textos da página do proprietário" nota={`${TEXTOS.length} textos; ${quantos} ${quantos === 1 ? "alterado" : "alterados"} em relação ao texto do sistema. Também dá para alterar clicando no texto, na aba Prévia.`}>
        <p className="text-sm text-muted-foreground">
          O que está entre chaves é trocado pelo valor de cada proposta. Valem em qualquer texto: {VARIAVEIS_GERAIS.map((v) => <code key={v} className="mr-1 rounded bg-muted px-1 text-xs">{"{" + v + "}"}</code>)}
        </p>
        <Input type="search" placeholder="Procurar um texto" value={filtro} onChange={(e) => setFiltro(e.target.value)} className="max-w-md" />
      </Bloco>
      {secoes.map((sec) => (
        <Bloco titulo={sec} key={sec}>
          <div className="space-y-4">
            {vistos.filter((t) => t.secao === sec).map((t) => {
              const valor = inst.textos[t.chave] ?? t.padrao;
              const mudou = alterado(t.chave);
              return (
                <div key={t.chave} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor={"texto-" + t.chave} className="text-sm font-medium">
                      {t.rotulo}{mudou && <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-normal text-primary">alterado</span>}
                    </label>
                    {mudou && <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => voltar(t.chave)}><RotateCcw className="mr-1 h-3.5 w-3.5" />Voltar ao texto do sistema</Button>}
                  </div>
                  {t.longo || valor.length > 110
                    ? <Textarea id={"texto-" + t.chave} rows={3} value={valor} onChange={(e) => mudarTexto(t.chave, e.target.value)} />
                    : <Input id={"texto-" + t.chave} type="text" value={valor} onChange={(e) => mudarTexto(t.chave, e.target.value)} />}
                  {(t.variaveis || mudou || !valor.trim()) && (
                    <p className="text-xs text-muted-foreground">
                      {t.variaveis && <>Também aceita: {t.variaveis.map((v) => "{" + v + "}").join(" ")}. </>}
                      {!valor.trim() ? "Vazio: vale o texto do sistema. " : ""}
                      {mudou && <>Texto do sistema: {t.padrao}</>}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Bloco>
      ))}
      {!vistos.length && <p className="text-sm text-muted-foreground">Nenhum texto encontrado para "{filtro}".</p>}
    </div>
  );
}

/* Botão que escolhe uma imagem, envia e devolve o endereço público. */
function EnviarImagem({ tipo, rotulo, aoEnviar }: { tipo: "foto" | "selo"; rotulo: string; aoEnviar: (url: string) => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setEnviando(true);
    try { aoEnviar(await enviarImagem(arquivo, tipo)); toast.success("Imagem enviada. Salve o padrão para valer."); }
    catch (e) { toast.error("Não foi possível enviar a imagem: " + (e as Error).message); }
    setEnviando(false);
    if (entrada.current) entrada.current.value = "";
  }
  return (
    <>
      <input ref={entrada} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => escolher(e.target.files?.[0])} />
      <Button type="button" variant="outline" size="sm" disabled={enviando} onClick={() => entrada.current?.click()}>
        {enviando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-1 h-4 w-4" />}{rotulo}
      </Button>
    </>
  );
}

function AbaQuemSomos({ inst, mudar }: PropsAba) {
  const trocar = (i: number, j: number) => {
    if (j < 0 || j >= inst.portfolio.length) return;
    const lista = [...inst.portfolio];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    mudar({ portfolio: lista });
  };
  return (
    <div className="space-y-4">
      <Bloco
        titulo="Apresentação" nota='Texto e cidades da seção "Quem somos".'
        acoes={<Button type="button" variant="outline" size="sm" onClick={() => mudar({ apresentacao: [...INSTITUCIONAL_PADRAO.apresentacao], cidades: [...INSTITUCIONAL_PADRAO.cidades] })}>Voltar ao texto da carta</Button>}
      >
        <Campo rotulo="Texto" ajuda="Um parágrafo por linha.">
          <Texto valor={inst.apresentacao.join("\n")} linhas={7} onChange={(v) => mudar({ apresentacao: v.split("\n").map((x) => x.trim()).filter(Boolean) })} />
        </Campo>
        <Campo rotulo="Cidades com projetos em desenvolvimento" ajuda="Separadas por vírgula.">
          <Texto valor={inst.cidades.join(", ")} onChange={(v) => mudar({ cidades: v.split(",").map((x) => x.trim()).filter(Boolean) })} />
        </Campo>
      </Bloco>

      <Bloco titulo="Indicadores" nota="A fonte de “imóveis lançados” e “em licenciamento” ainda precisa ser confirmada."
        acoes={<Incluir onClick={() => mudar({ indicadores: [...inst.indicadores, { valor: "", rotulo: "" }] })}>Indicador</Incluir>}>
        <div className="max-w-xl space-y-2">
          {inst.indicadores.map((x, i) => {
            const m = (parte: Partial<typeof x>) => mudar({ indicadores: inst.indicadores.map((y, k) => (k === i ? { ...y, ...parte } : y)) });
            return (
              <div className="grid grid-cols-[160px_1fr_36px] items-center gap-2" key={i}>
                <Texto valor={x.valor} onChange={(v) => m({ valor: v })} placeholder="+2.000" rotulo="Valor" />
                <Texto valor={x.rotulo} onChange={(v) => m({ rotulo: v })} placeholder="imóveis lançados" rotulo="Rótulo" />
                <Excluir rotulo="Excluir indicador" onClick={() => mudar({ indicadores: inst.indicadores.filter((_, k) => k !== i) })} />
              </div>
            );
          })}
        </div>
      </Bloco>

      <Bloco titulo="Selo Great Place To Work" nota="Envie a imagem oficial do selo (PNG de fundo transparente, de preferência). Sem imagem, a página mostra só o quadro com o texto.">
        <Marcar marcado={inst.seloGptw} onChange={(v) => mudar({ seloGptw: v })}>Mostrar o selo</Marcar>
        <div className="flex flex-wrap items-center gap-3">
          {inst.seloGptwImagem
            ? <img src={inst.seloGptwImagem} alt="Selo Great Place To Work" className="h-24 w-auto rounded border bg-white p-1" />
            : <div className="flex h-24 w-20 items-center justify-center rounded border border-dashed text-center text-xs text-muted-foreground">sem imagem</div>}
          <EnviarImagem tipo="selo" rotulo={inst.seloGptwImagem ? "Trocar a imagem" : "Enviar a imagem do selo"} aoEnviar={(url) => mudar({ seloGptwImagem: url })} />
          {inst.seloGptwImagem && <Button type="button" variant="ghost" size="sm" onClick={() => mudar({ seloGptwImagem: "" })}><X className="mr-1 h-4 w-4" />Remover</Button>}
        </div>
      </Bloco>

      <Bloco titulo="Vendas no lançamento" nota="Lotes vendidos em até 30 dias depois do lançamento."
        acoes={<Incluir onClick={() => mudar({ lancamentos: [...inst.lancamentos, { ano: new Date().getFullYear(), nome: "", cidade: "", lotes: 0, vendasLancamento: 0, video: "" }] })}>Lançamento</Incluir>}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead className="min-w-[90px]">Ano</TableHead><TableHead className="min-w-[180px]">Empreendimento</TableHead><TableHead className="min-w-[160px]">Cidade</TableHead><TableHead className="min-w-[100px]">Lotes</TableHead><TableHead className="min-w-[110px]">No lançamento</TableHead><TableHead className="min-w-[200px]">Vídeo</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {inst.lancamentos.map((l, i) => {
                const m = (parte: Partial<typeof l>) => mudar({ lancamentos: inst.lancamentos.map((y, k) => (k === i ? { ...y, ...parte } : y)) });
                return (
                  <TableRow key={i}>
                    <TableCell className="p-1"><Num valor={l.ano} unidade="int" onChange={(v) => m({ ano: v })} rotulo="Ano" /></TableCell>
                    <TableCell className="p-1"><Texto valor={l.nome} onChange={(v) => m({ nome: v })} rotulo="Empreendimento" /></TableCell>
                    <TableCell className="p-1"><Texto valor={l.cidade} onChange={(v) => m({ cidade: v })} rotulo="Cidade" /></TableCell>
                    <TableCell className="p-1"><Num valor={l.lotes} unidade="int" onChange={(v) => m({ lotes: v })} rotulo="Total de lotes" /></TableCell>
                    <TableCell className="p-1"><Num valor={l.vendasLancamento} unidade="int" onChange={(v) => m({ vendasLancamento: v })} rotulo="Vendas no lançamento" /></TableCell>
                    <TableCell className="p-1"><Texto valor={l.video} onChange={(v) => m({ video: v })} placeholder="https://" rotulo="Vídeo" /></TableCell>
                    <TableCell className="p-1"><Excluir rotulo="Excluir lançamento" onClick={() => mudar({ lancamentos: inst.lancamentos.filter((_, k) => k !== i) })} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Bloco>

      <Bloco
        titulo="Empreendimentos e fotos aéreas" nota="Aparecem na ordem abaixo. A foto é reduzida antes de enviar (até 1.600 px) e fica pública, porque a página do proprietário não tem login: envie só imagem que pode ser mostrada a qualquer pessoa."
        acoes={<Incluir onClick={() => mudar({ portfolio: [...inst.portfolio, { nome: "", cidade: "", foto: "" }] })}>Empreendimento</Incluir>}
      >
        <ul className="space-y-3">
          {inst.portfolio.map((e, i) => {
            const m = (parte: Partial<typeof e>) => mudar({ portfolio: inst.portfolio.map((y, k) => (k === i ? { ...y, ...parte } : y)) });
            return (
              <li key={i} className="flex flex-wrap items-center gap-3 rounded-lg border p-2">
                {e.foto
                  ? <img src={e.foto} alt={"Foto de " + (e.nome || "empreendimento")} className="h-20 w-28 shrink-0 rounded object-cover" />
                  : <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded border border-dashed text-xs text-muted-foreground">sem foto</div>}
                <div className="grid min-w-[240px] flex-1 gap-2 sm:grid-cols-2">
                  <Texto valor={e.nome} onChange={(v) => m({ nome: v })} placeholder="Nome" rotulo="Nome" />
                  <Texto valor={e.cidade} onChange={(v) => m({ cidade: v })} placeholder="Cidade" rotulo="Cidade" />
                </div>
                <div className="flex items-center gap-1">
                  <EnviarImagem tipo="foto" rotulo={e.foto ? "Trocar a foto" : "Enviar foto"} aoEnviar={(url) => m({ foto: url })} />
                  {e.foto && <Button type="button" variant="ghost" size="icon" className="h-9 w-9" title="Remover a foto" aria-label="Remover a foto" onClick={() => m({ foto: "" })}><X className="h-4 w-4" /></Button>}
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9" title="Subir" aria-label="Subir" disabled={i === 0} onClick={() => trocar(i, i - 1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9" title="Descer" aria-label="Descer" disabled={i === inst.portfolio.length - 1} onClick={() => trocar(i, i + 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Excluir rotulo="Excluir empreendimento" onClick={() => mudar({ portfolio: inst.portfolio.filter((_, k) => k !== i) })} />
                </div>
              </li>
            );
          })}
        </ul>
      </Bloco>
    </div>
  );
}

/* A página com a proposta fictícia e o padrão atual. Ocultar um bloco ou alterar um texto aqui muda o padrão. */
function PreviaDoPadrao({ inst, mudar, editavel }: PropsAba & { editavel: boolean }) {
  const exemplo = useMemo(() => propostaDeExemplo(), []);
  const pacote = useMemo(() => montarPacote({ ...exemplo, ocultas: inst.ocultas, textos: {} }, inst, { completo: editavel }), [exemplo, inst, editavel]);
  function aoEditar(m: EdicaoNaPrevia) {
    const parte: Partial<Institucional> = {};
    if (m.ocultas) parte.ocultas = m.ocultas;
    if (m.texto) parte.textos = { ...inst.textos, [m.texto.chave]: m.texto.valor };
    mudar(parte);
  }
  return (
    <Moldura pacote={pacote} editavel={editavel} aoEditar={aoEditar}>
      <span className="text-sm text-muted-foreground">
        Proposta fictícia com o padrão atual.{editavel ? " Clique num texto para alterar ou use Ocultar/Mostrar: muda o padrão de todas as propostas, depois de salvar." : ""}
      </span>
    </Moldura>
  );
}
