/* Abas do painel do proprietário: o cadastro dos parâmetros que geram a página enviada ao dono da gleba. */
import { useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { carregarAmostras, listarPesquisas, type PesquisaResumo } from "@/painel-proprietario/dados/banco";
import { decimal, hectares, inteiro, meses, NOME_CENARIO, pct, pct2, reais, reaisCurto } from "@/painel-proprietario/formato";
import { camposDoPerdigueiro, type OrigemPerdigueiro } from "@/painel-proprietario/origem";
import { fluxoFinanceira, impostoTotal, mesesLicenciamento, produto, referencia, ritmo } from "@/painel-proprietario/proposta/calculo";
import { CRONOGRAMA_PADRAO, INSTITUCIONAL_PADRAO } from "@/painel-proprietario/proposta/padrao";
import type { Amostra, Cenario, CenarioVenda, Institucional, Proposta, SituacaoRegularizacao } from "@/painel-proprietario/proposta/tipos";
import { Bloco, Campo, CampoFaixa, Grade, Marcar, Num, Selecao, Texto } from "./campos";

export interface PropsAba { p: Proposta; set: (parte: Partial<Proposta>) => void; origem: OrigemPerdigueiro | null }
const CENARIOS: Cenario[] = ["pessimista", "realista", "otimista"];

const Excluir = ({ rotulo, onClick, disabled }: { rotulo: string; onClick: () => void; disabled?: boolean }) => (
  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive" aria-label={rotulo} title={rotulo} disabled={disabled} onClick={onClick}>
    <Trash2 className="h-4 w-4" />
  </Button>
);
const Incluir = ({ children, onClick, disabled }: { children: string; onClick: () => void; disabled?: boolean }) => (
  <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onClick}><Plus className="mr-1 h-4 w-4" />{children}</Button>
);

export function AbaNegocio({ p, set, origem }: PropsAba) {
  return (
    <div className="space-y-4">
      {origem && (
        <Bloco
          titulo="Vem do Perdigueiro"
          nota="Proprietário, cidade, área, localização, taxa de permuta e data foram preenchidos com a proposta e a gleba. Podem ser ajustados abaixo para a página do proprietário, sem alterar a proposta nem a gleba."
          acoes={
            <Button type="button" variant="outline" size="sm" onClick={() => { set(camposDoPerdigueiro(origem)); toast.success("Campos atualizados com a proposta e a gleba."); }}>
              <RefreshCw className="mr-1 h-4 w-4" />Buscar de novo
            </Button>
          }
        >
          <p className="text-sm text-muted-foreground">
            {[origem.glebaNumero !== null ? "Gleba nº " + origem.glebaNumero : "", origem.glebaApelido, origem.cidade, origem.tamanhoM2 ? hectares(origem.tamanhoM2) : "",
              origem.percentualProposto ? origem.percentualProposto.toLocaleString("pt-BR") + "% proposto" : ""].filter(Boolean).join(" · ")}
            {origem.loteMinimoM2 ? " · lote mínimo da zona: " + inteiro(origem.loteMinimoM2) + " m²" : ""}
          </p>
        </Bloco>
      )}
      <Bloco titulo="Proprietário e área" nota="Como aparecem na página do proprietário.">
        <Grade>
          <Campo rotulo="Proprietário" ajuda="Como aparece na capa: pessoa, família ou empresa." className="sm:col-span-2 xl:col-span-3"><Texto valor={p.proprietario} onChange={(v) => set({ proprietario: v })} /></Campo>
          <Campo rotulo="Cidade"><Texto valor={p.cidade} onChange={(v) => set({ cidade: v })} placeholder="Cidade/UF" /></Campo>
          <Campo rotulo="Gleba" ajuda="Nome ou descrição curta da área."><Texto valor={p.gleba} onChange={(v) => set({ gleba: v })} /></Campo>
          <Campo rotulo="Tipo de empreendimento">
            <Selecao valor={p.tipo} onChange={(v) => set({ tipo: v })} opcoes={[{ id: "loteamento", nome: "Loteamento" }, { id: "condominio", nome: "Condomínio fechado" }]} />
          </Campo>
          <Campo rotulo="Taxa de permuta" ajuda="Parte do proprietário."><Num valor={p.permutaPct} unidade="pct" onChange={(v) => set({ permutaPct: v })} /></Campo>
          <Campo rotulo="Área da gleba" ajuda={(p.areaGlebaM2 > 0 ? "= " + hectares(p.areaGlebaM2) + ". " : "") + "Não é régua: o proprietário não altera."}>
            <Num valor={p.areaGlebaM2} unidade="m2" onChange={(v) => set({ areaGlebaM2: v })} />
          </Campo>
          <Campo rotulo="Latitude" ajuda="Para o mapa. Opcional."><Num valor={p.lat ?? 0} unidade="coord" onChange={(v) => set({ lat: v || null })} /></Campo>
          <Campo rotulo="Longitude"><Num valor={p.lng ?? 0} unidade="coord" onChange={(v) => set({ lng: v || null })} /></Campo>
        </Grade>
      </Bloco>
      <Bloco titulo="Datas e responsável">
        <Grade>
          <Campo rotulo="Data da proposta" ajuda="Mês 0 do cronograma e do fluxo."><Input type="date" value={p.dataProposta} onChange={(e) => set({ dataProposta: e.target.value })} /></Campo>
          <Campo rotulo="Válida até" ajuda="Depois dessa data o link deixa de abrir."><Input type="date" value={p.validade} onChange={(e) => set({ validade: e.target.value })} /></Campo>
          <Campo rotulo="Quem assina"><Texto valor={p.responsavel.nome} onChange={(v) => set({ responsavel: { ...p.responsavel, nome: v } })} /></Campo>
          <Campo rotulo="Cargo ou empresa"><Texto valor={p.responsavel.cargo} onChange={(v) => set({ responsavel: { ...p.responsavel, cargo: v } })} /></Campo>
          <Campo rotulo="Contato" ajuda="Telefone ou e-mail que o proprietário vê." className="sm:col-span-2"><Texto valor={p.responsavel.contato} onChange={(v) => set({ responsavel: { ...p.responsavel, contato: v } })} /></Campo>
        </Grade>
      </Bloco>
      <Bloco
        titulo="Regularizações da área" nota="Checklist que o proprietário vê."
        acoes={<Incluir onClick={() => set({ regularizacoes: [...p.regularizacoes, { item: "", situacao: "a_verificar", nota: "" }] })}>Item</Incluir>}
      >
        <div className="space-y-2">
          {p.regularizacoes.map((r, i) => {
            const mudar = (parte: Partial<typeof r>) => set({ regularizacoes: p.regularizacoes.map((x, k) => (k === i ? { ...x, ...parte } : x)) });
            return (
              <div className="grid items-center gap-2 sm:grid-cols-[1.2fr_190px_1.5fr_auto]" key={i}>
                <Texto valor={r.item} onChange={(v) => mudar({ item: v })} placeholder="Item" rotulo="Item" />
                <Selecao<SituacaoRegularizacao>
                  valor={r.situacao} rotulo="Situação" onChange={(v) => mudar({ situacao: v })}
                  opcoes={[{ id: "a_verificar", nome: "A verificar" }, { id: "necessaria", nome: "Necessária" }, { id: "nao_necessaria", nome: "Não é necessária" }]}
                />
                <Texto valor={r.nota} onChange={(v) => mudar({ nota: v })} placeholder="Observação (opcional)" rotulo="Observação" />
                <Excluir rotulo="Excluir item" onClick={() => set({ regularizacoes: p.regularizacoes.filter((_, k) => k !== i) })} />
              </div>
            );
          })}
        </div>
      </Bloco>
      <Bloco titulo="Notas internas" nota="Ficam só aqui. Nunca vão para a página do proprietário.">
        <Texto valor={p.notasInternas} onChange={(v) => set({ notasInternas: v })} linhas={3} rotulo="Notas internas" />
      </Bloco>
    </div>
  );
}

export function AbaProduto({ p, set }: PropsAba) {
  const pr = produto(p, referencia(p));
  return (
    <div className="space-y-4">
      <Bloco titulo="Réguas do proprietário" nota="O proprietário simula entre o mínimo e o máximo. A referência é a proposta da Young e é o que sai no PDF.">
        <CampoFaixa rotulo="Aproveitamento da área (parte da gleba que vira lote)" unidade="pct" faixa={p.aproveitamento} onChange={(f) => set({ aproveitamento: f })} />
        <CampoFaixa rotulo="Tamanho médio do lote" unidade="m2" faixa={p.tamanhoLote} onChange={(f) => set({ tamanhoLote: f })} />
        <CampoFaixa rotulo="Valor médio de venda do lote, à vista" unidade="reais" faixa={p.valorLote} onChange={(f) => set({ valorLote: f })} />
        <p className="text-sm text-muted-foreground">Na referência: {inteiro(pr.lotes)} lotes, {inteiro(pr.lotesProprietario)} do proprietário, {reais(pr.valorM2)} por m² de lote.</p>
      </Bloco>
      <Bloco
        titulo="Fases" nota="O comum é fase única. Com mais de uma, cada fase recebe uma parte da área e começa a vender alguns meses depois da primeira."
        acoes={<Incluir onClick={() => set({ fases: [...p.fases, { nome: `Fase ${p.fases.length + 1}`, parte: 1, mesesAposPrimeira: 12 * p.fases.length }] })}>Fase</Incluir>}
      >
        <div className="space-y-2">
          <div className="hidden gap-2 text-xs text-muted-foreground sm:grid sm:grid-cols-[1.5fr_170px_200px_36px]"><span>Nome</span><span>Parte da área (peso)</span><span>Meses depois da primeira</span><span /></div>
          {p.fases.map((f, i) => {
            const mudar = (parte: Partial<typeof f>) => set({ fases: p.fases.map((x, k) => (k === i ? { ...x, ...parte } : x)) });
            return (
              <div className="grid items-center gap-2 sm:grid-cols-[1.5fr_170px_200px_36px]" key={i}>
                <Texto valor={f.nome} onChange={(v) => mudar({ nome: v })} rotulo="Nome da fase" />
                <Num valor={f.parte} onChange={(v) => mudar({ parte: v })} rotulo="Parte da área" />
                <Num valor={f.mesesAposPrimeira} unidade="int" onChange={(v) => mudar({ mesesAposPrimeira: v })} rotulo="Meses depois da primeira" />
                <Excluir rotulo="Excluir fase" disabled={p.fases.length <= 1} onClick={() => set({ fases: p.fases.filter((_, k) => k !== i) })} />
              </div>
            );
          })}
        </div>
        {p.fases.length > 1 && <p className="text-sm text-muted-foreground">Lotes por fase, na referência: {pr.fases.map((f) => `${f.nome}: ${inteiro(f.lotes)}`).join(" · ")}.</p>}
      </Bloco>
    </div>
  );
}

export function AbaCenarios({ p, set }: PropsAba) {
  const pr = produto(p, referencia(p));
  const mudar = (k: Cenario, parte: Partial<CenarioVenda>) => set({ cenarios: { ...p.cenarios, [k]: { ...p.cenarios[k], ...parte } } });
  return (
    <div className="space-y-4">
      <Bloco titulo="Cenários de venda" nota="O proprietário alterna entre os três. A régua de velocidade dele vai do cenário mais lento ao mais rápido cadastrados aqui.">
        <div className="grid gap-4 lg:grid-cols-3">
          {CENARIOS.map((k) => {
            const c = p.cenarios[k];
            const r = ritmo(c, pr.lotes);
            const f = pr.lotes > 0 ? fluxoFinanceira(p, referencia(p), c) : null;
            const somaPct = c.financiamentos.reduce((x, y) => x + (y.pct || 0), 0);
            return (
              <div className="space-y-3 rounded-lg border p-4" key={k}>
                <h3 className="font-semibold text-secondary">{NOME_CENARIO[k]}</h3>
                <Campo rotulo="Vendas no lançamento" ajuda={`${inteiro(pr.lotes * c.lancPct)} lotes no primeiro mês`}><Num valor={c.lancPct} unidade="pct" onChange={(v) => mudar(k, { lancPct: v })} /></Campo>
                <Campo rotulo="Depois do lançamento">
                  <Selecao valor={c.modoRitmo} onChange={(v) => mudar(k, { modoRitmo: v })} opcoes={[{ id: "prazo", nome: "Prazo para vender o resto" }, { id: "ritmo", nome: "Lotes por mês" }]} />
                </Campo>
                {c.modoRitmo === "prazo" ? (
                  <Campo rotulo="Prazo, em meses" ajuda={`${decimal(r.vendasMes)} lotes por mês`}><Num valor={c.prazoMeses} unidade="int" onChange={(v) => mudar(k, { prazoMeses: v })} /></Campo>
                ) : (
                  <Campo rotulo="Lotes por mês" ajuda={`resto vendido em ${meses(r.prazoMeses)}`}><Num valor={c.vendasMes} onChange={(v) => mudar(k, { vendasMes: v })} /></Campo>
                )}
                <Campo rotulo="Vendas à vista"><Num valor={c.vistaPct} unidade="pct" onChange={(v) => mudar(k, { vistaPct: v })} /></Campo>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Financiamentos (até 3)</span>
                  <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Incluir financiamento" disabled={c.financiamentos.length >= 3}
                    onClick={() => mudar(k, { financiamentos: [...c.financiamentos, { pct: 0, entrada: 0.1, parcelas: 60, jurosAno: 0.12 }] })}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {c.financiamentos.map((x, i) => {
                  const mf = (parte: Partial<typeof x>) => mudar(k, { financiamentos: c.financiamentos.map((y, j) => (j === i ? { ...y, ...parte } : y)) });
                  return (
                    <div className="relative grid grid-cols-2 gap-2 rounded-md bg-muted/50 p-2 pr-10" key={i}>
                      <label className="space-y-1"><span className="text-xs text-muted-foreground">Parte</span><Num valor={x.pct} unidade="pct" onChange={(v) => mf({ pct: v })} /></label>
                      <label className="space-y-1"><span className="text-xs text-muted-foreground">Entrada</span><Num valor={x.entrada} unidade="pct" onChange={(v) => mf({ entrada: v })} /></label>
                      <label className="space-y-1"><span className="text-xs text-muted-foreground">Parcelas</span><Num valor={x.parcelas} unidade="int" onChange={(v) => mf({ parcelas: v })} /></label>
                      <label className="space-y-1"><span className="text-xs text-muted-foreground">Juros a.a.</span><Num valor={x.jurosAno} unidade="pct" onChange={(v) => mf({ jurosAno: v })} /></label>
                      <div className="absolute right-0 top-0"><Excluir rotulo="Excluir financiamento" onClick={() => mudar(k, { financiamentos: c.financiamentos.filter((_, j) => j !== i) })} /></div>
                    </div>
                  );
                })}
                {c.financiamentos.length > 0 && Math.abs(somaPct - 1) > 0.001 && (
                  <p className="text-xs text-muted-foreground">As partes somam {pct(somaPct)}: são normalizadas para 100% das vendas a prazo.</p>
                )}
                {f && <p className="rounded-md bg-secondary/5 p-2 text-sm">Proprietário recebe <strong>{reaisCurto(f.total)}</strong> em reais de hoje, com vendas em {meses(f.mesesDeVenda)}.</p>}
              </div>
            );
          })}
        </div>
      </Bloco>
      <Bloco titulo="Juros dos financiamentos" nota="Como a taxa ao ano vira taxa ao mês na tabela Price. A carta-proposta calcula a parcela com taxa efetiva; a planilha de cenários usa a taxa dividida por 12.">
        <Campo rotulo="Conversão da taxa anual" className="max-w-md">
          <Selecao valor={p.conversaoJuros} onChange={(v) => set({ conversaoJuros: v })}
            opcoes={[{ id: "efetiva", nome: "Efetiva: 12% ao ano = 0,949% ao mês" }, { id: "simples", nome: "Dividida por 12: 12% ao ano = 1% ao mês" }]} />
        </Campo>
      </Bloco>
    </div>
  );
}

export function AbaDeducoes({ p, set }: PropsAba) {
  const i = p.deducoes.impostos;
  const imp = (parte: Partial<typeof i>) => set({ deducoes: { ...p.deducoes, impostos: { ...i, ...parte } } });
  const lic = mesesLicenciamento(p.cronograma);
  return (
    <div className="space-y-4">
      <Bloco titulo="Deduções na permuta financeira" nota="Padrão: tabela 4 da carta-proposta.">
        <Grade>
          <Campo rotulo="Taxa de administração"><Num valor={p.deducoes.taxaAdm} unidade="pct" onChange={(v) => set({ deducoes: { ...p.deducoes, taxaAdm: v } })} /></Campo>
          <Campo rotulo="Comissão de venda" ajuda="Sobre o valor do lote, no mês da venda."><Num valor={p.deducoes.comissao} unidade="pct" onChange={(v) => set({ deducoes: { ...p.deducoes, comissao: v } })} /></Campo>
        </Grade>
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 xl:grid-cols-5">
          <Campo rotulo="PIS"><Num valor={i.pis} unidade="pct" onChange={(v) => imp({ pis: v })} /></Campo>
          <Campo rotulo="COFINS"><Num valor={i.cofins} unidade="pct" onChange={(v) => imp({ cofins: v })} /></Campo>
          <Campo rotulo="CSLL"><Num valor={i.csll} unidade="pct" onChange={(v) => imp({ csll: v })} /></Campo>
          <Campo rotulo="IRPJ"><Num valor={i.irpj} unidade="pct" onChange={(v) => imp({ irpj: v })} /></Campo>
          <Campo rotulo="Adicional de IRPJ"><Num valor={i.irpjAdicional} unidade="pct" onChange={(v) => imp({ irpjAdicional: v })} /></Campo>
        </div>
        <p className="text-sm text-muted-foreground">Impostos somados: {pct2(impostoTotal(i))} do recebido.</p>
      </Bloco>
      <Bloco
        titulo="Cronograma de licenciamento" nota={`Soma: ${meses(lic)}. As vendas da primeira fase começam depois da última etapa.`}
        acoes={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => set({ cronograma: structuredClone(CRONOGRAMA_PADRAO) })}>Voltar ao padrão da carta</Button>
            <Incluir onClick={() => set({ cronograma: [...p.cronograma, { nome: "", meses: 1 }] })}>Etapa</Incluir>
          </>
        }
      >
        <div className="space-y-2">
          {p.cronograma.map((e, k) => {
            const mudar = (parte: Partial<typeof e>) => set({ cronograma: p.cronograma.map((x, j) => (j === k ? { ...x, ...parte } : x)) });
            return (
              <div className="grid grid-cols-[24px_1fr_110px_36px] items-center gap-2" key={k}>
                <span className="text-right text-sm text-muted-foreground">{k + 1}</span>
                <Texto valor={e.nome} onChange={(v) => mudar({ nome: v })} placeholder="Etapa" rotulo="Etapa" />
                <Num valor={e.meses} unidade="int" onChange={(v) => mudar({ meses: v })} rotulo="Meses" />
                <Excluir rotulo="Excluir etapa" onClick={() => set({ cronograma: p.cronograma.filter((_, j) => j !== k) })} />
              </div>
            );
          })}
        </div>
      </Bloco>
    </div>
  );
}

export function AbaMercado({ p, set, origem }: PropsAba) {
  const [pesquisas, setPesquisas] = useState<PesquisaResumo[] | null>(null);
  const [filtro, setFiltro] = useState(origem?.cidade ?? ""); // começa pelas pesquisas da cidade da gleba
  const [ocupado, setOcupado] = useState(false);
  const a = p.aderencia;
  const amostras = p.pesquisa.amostras;
  const mudarAmostra = (i: number, parte: Partial<Amostra>) => set({ pesquisa: { ...p.pesquisa, amostras: amostras.map((x, k) => (k === i ? { ...x, ...parte } : x)) } });

  async function buscar() {
    setOcupado(true);
    try { setPesquisas(await listarPesquisas()); } catch (e) { toast.error("Não foi possível ler as pesquisas de mercado: " + (e as Error).message); }
    setOcupado(false);
  }
  async function importar(q: PesquisaResumo) {
    setOcupado(true);
    try {
      const novas = await carregarAmostras(q.id);
      set({ pesquisa: { nome: q.nome || "Pesquisa de mercado", data: q.data, origemId: q.id, amostras: novas } });
      setPesquisas(null);
      toast.success(`${novas.length} amostras importadas de "${q.nome}".`);
    } catch (e) { toast.error("Não foi possível importar: " + (e as Error).message); }
    setOcupado(false);
  }
  const vistas = (pesquisas ?? []).filter((q) => (q.nome + " " + q.cidade).toLowerCase().includes(filtro.toLowerCase()));

  return (
    <div className="space-y-4">
      <Bloco titulo="Pesquisa de mercado" nota="Vem das pesquisas de mercado do Perdigueiro e pode ser ajustada aqui: o nome que o proprietário vê e as amostras que entram. Alterar aqui não muda a pesquisa original.">
        <Marcar marcado={p.modulos.mercado} onChange={(v) => set({ modulos: { ...p.modulos, mercado: v } })}>Mostrar mapa e termômetro de preço ao proprietário</Marcar>
        <Grade>
          <Campo rotulo="Nome da pesquisa" ajuda="Como aparece na página."><Texto valor={p.pesquisa.nome} onChange={(v) => set({ pesquisa: { ...p.pesquisa, nome: v } })} /></Campo>
          <Campo rotulo="Data da pesquisa"><Input type="date" value={p.pesquisa.data} onChange={(e) => set({ pesquisa: { ...p.pesquisa, data: e.target.value } })} /></Campo>
        </Grade>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={ocupado} onClick={buscar}>Importar de uma pesquisa de mercado</Button>
          <Incluir onClick={() => set({ pesquisa: { ...p.pesquisa, amostras: [...amostras, { id: "manual-" + Date.now(), nome: "", tipo: "", preco: 0, tamanhoM2: 0, condicoes: "", lat: null, lng: null }] } })}>Amostra manual</Incluir>
        </div>
        {pesquisas && (
          <div className="max-h-72 space-y-2 overflow-auto rounded-md border p-3">
            <Input type="search" placeholder="Filtrar por nome ou cidade" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
            {amostras.length > 0 && <p className="text-xs text-muted-foreground">Importar substitui as {amostras.length} amostras atuais.</p>}
            <ul className="space-y-1">
              {vistas.map((q) => (
                <li key={q.id} className="text-sm">
                  <button type="button" className="font-medium text-primary underline-offset-2 hover:underline" disabled={ocupado} onClick={() => importar(q)}>{q.nome || "(sem nome)"}</button>
                  <span className="text-muted-foreground"> {q.cidade} · {q.data}</span>
                </li>
              ))}
              {!vistas.length && <li className="text-sm text-muted-foreground">Nenhuma pesquisa encontrada{filtro ? ` para "${filtro}". Apague o filtro para ver todas.` : "."}</li>}
            </ul>
          </div>
        )}
        {amostras.length > 0 && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow><TableHead className="min-w-[180px]">Nome</TableHead><TableHead className="min-w-[130px]">Tipo</TableHead><TableHead className="min-w-[140px]">Preço</TableHead><TableHead className="min-w-[110px]">Tamanho</TableHead><TableHead>R$/m²</TableHead><TableHead className="min-w-[180px]">Condições</TableHead><TableHead className="min-w-[130px]">Latitude</TableHead><TableHead className="min-w-[130px]">Longitude</TableHead><TableHead /></TableRow>
              </TableHeader>
              <TableBody>
                {amostras.map((x, k) => (
                  <TableRow key={x.id}>
                    <TableCell className="p-1"><Texto valor={x.nome} onChange={(v) => mudarAmostra(k, { nome: v })} rotulo="Nome" /></TableCell>
                    <TableCell className="p-1"><Texto valor={x.tipo} onChange={(v) => mudarAmostra(k, { tipo: v })} rotulo="Tipo" /></TableCell>
                    <TableCell className="p-1"><Num valor={x.preco} unidade="reais" onChange={(v) => mudarAmostra(k, { preco: v })} rotulo="Preço" /></TableCell>
                    <TableCell className="p-1"><Num valor={x.tamanhoM2} unidade="m2" onChange={(v) => mudarAmostra(k, { tamanhoM2: v })} rotulo="Tamanho" /></TableCell>
                    <TableCell className="p-1 text-right tabular-nums">{x.tamanhoM2 > 0 ? inteiro(x.preco / x.tamanhoM2) : ""}</TableCell>
                    <TableCell className="p-1"><Texto valor={x.condicoes} onChange={(v) => mudarAmostra(k, { condicoes: v })} rotulo="Condições" /></TableCell>
                    <TableCell className="p-1"><Num valor={x.lat ?? 0} unidade="coord" onChange={(v) => mudarAmostra(k, { lat: v || null })} rotulo="Latitude" /></TableCell>
                    <TableCell className="p-1"><Num valor={x.lng ?? 0} unidade="coord" onChange={(v) => mudarAmostra(k, { lng: v || null })} rotulo="Longitude" /></TableCell>
                    <TableCell className="p-1"><Excluir rotulo={"Excluir " + x.nome} onClick={() => set({ pesquisa: { ...p.pesquisa, amostras: amostras.filter((_, j) => j !== k) } })} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Bloco>
      <Bloco titulo="Calculadora de aderência" nota="Parcela do lote → renda familiar mínima → classes que alcançam. Padrão: seção 5 da carta-proposta.">
        <Grade>
          <Campo rotulo="Entrada"><Num valor={a.entradaPct} unidade="pct" onChange={(v) => set({ aderencia: { ...a, entradaPct: v } })} /></Campo>
          <Campo rotulo="Prazo, em meses"><Num valor={a.prazoMeses} unidade="int" onChange={(v) => set({ aderencia: { ...a, prazoMeses: v } })} /></Campo>
          <Campo rotulo="Juros ao ano"><Num valor={a.jurosAno} unidade="pct" onChange={(v) => set({ aderencia: { ...a, jurosAno: v } })} /></Campo>
          <Campo rotulo="Comprometimento da renda"><Num valor={a.comprometimento} unidade="pct" onChange={(v) => set({ aderencia: { ...a, comprometimento: v } })} /></Campo>
          <Campo rotulo="Fonte da tabela de classes" className="sm:col-span-2"><Texto valor={a.fonteClasses} onChange={(v) => set({ aderencia: { ...a, fonteClasses: v } })} /></Campo>
        </Grade>
        <div className="max-w-xl space-y-2">
          <div className="grid grid-cols-[160px_1fr_36px] gap-2 text-xs text-muted-foreground"><span>Classe</span><span>Renda familiar de referência</span><span /></div>
          {a.classes.map((k, i) => {
            const mudar = (parte: Partial<typeof k>) => set({ aderencia: { ...a, classes: a.classes.map((x, j) => (j === i ? { ...x, ...parte } : x)) } });
            return (
              <div className="grid grid-cols-[160px_1fr_36px] items-center gap-2" key={i}>
                <Texto valor={k.nome} onChange={(v) => mudar({ nome: v })} rotulo="Classe" />
                <Num valor={k.rendaRef} unidade="reais" onChange={(v) => mudar({ rendaRef: v })} rotulo="Renda de referência" />
                <Excluir rotulo="Excluir classe" onClick={() => set({ aderencia: { ...a, classes: a.classes.filter((_, j) => j !== i) } })} />
              </div>
            );
          })}
          <Incluir onClick={() => set({ aderencia: { ...a, classes: [...a.classes, { nome: "", rendaRef: 0 }] } })}>Classe</Incluir>
        </div>
      </Bloco>
    </div>
  );
}

export function AbaModulos({ p, set }: PropsAba) {
  return (
    <div className="space-y-4">
      <Bloco titulo="Custo base de implantação" nota="Dado interno: alimenta a conferência de margem ao lado. Só chega ao proprietário se o módulo de custos de obra estiver ligado.">
        <Grade>
          <Campo rotulo="Loteamento, por m² de lote" ajuda="Aplicado sobre a área vendável."><Num valor={p.custoBase.loteamentoPorM2} unidade="reais" onChange={(v) => set({ custoBase: { ...p.custoBase, loteamentoPorM2: v } })} /></Campo>
          <Campo rotulo="Condomínio, por lote"><Num valor={p.custoBase.condominioPorLote} unidade="reais" onChange={(v) => set({ custoBase: { ...p.custoBase, condominioPorLote: v } })} /></Campo>
        </Grade>
      </Bloco>
      <Bloco titulo="Módulo opcional: custos de obra" nota="Como a seção 4 da carta. Desligado por padrão; ligar só quando o proprietário pedir.">
        <Marcar marcado={p.modulos.custos} onChange={(v) => set({ modulos: { ...p.modulos, custos: v } })}>Mostrar a estimativa de custos de obra ao proprietário</Marcar>
        {p.modulos.custos && (
          <Grade>
            <Campo rotulo="Cidade de referência do orçamento"><Texto valor={p.custos.cidadeReferencia} onChange={(v) => set({ custos: { ...p.custos, cidadeReferencia: v } })} /></Campo>
            <Campo rotulo="Obras especiais" ajuda="Somado à infraestrutura calculada pelo custo base."><Num valor={p.custos.obrasEspeciais} unidade="reais" onChange={(v) => set({ custos: { ...p.custos, obrasEspeciais: v } })} /></Campo>
            <Campo rotulo="Nota das obras especiais" className="sm:col-span-2 xl:col-span-3"><Texto valor={p.custos.notaObrasEspeciais} onChange={(v) => set({ custos: { ...p.custos, notaObrasEspeciais: v } })} /></Campo>
          </Grade>
        )}
      </Bloco>
      <Bloco titulo="Correção pelo IPCA" nota="A página mostra reais de hoje por padrão. Com a opção ligada, o proprietário pode ver os repasses corrigidos por uma estimativa de inflação.">
        <Marcar marcado={p.modulos.ipca} onChange={(v) => set({ modulos: { ...p.modulos, ipca: v } })}>Oferecer a opção de correção estimada</Marcar>
        {p.modulos.ipca && <Campo rotulo="IPCA estimado ao ano" ajuda="Padrão: 4,9%, o da planilha de cenários." className="max-w-xs"><Num valor={p.ipcaAno} unidade="pct" onChange={(v) => set({ ipcaAno: v })} /></Campo>}
      </Bloco>
    </div>
  );
}

/* Conteúdo de "Quem somos": vale para todos os painéis publicados a partir da alteração. */
export function AbaInstitucional({ inst, onChange }: { inst: Institucional; onChange: (i: Institucional) => void }) {
  const set = (parte: Partial<Institucional>) => onChange({ ...inst, ...parte });
  return (
    <div className="space-y-4">
      <Bloco
        titulo="Apresentação" nota='Texto e números da seção "Quem somos". Vale para todas as propostas; uma página já publicada só muda quando é atualizada.'
        acoes={<Button type="button" variant="outline" size="sm" onClick={() => onChange(structuredClone(INSTITUCIONAL_PADRAO))}>Voltar ao padrão da carta</Button>}
      >
        <Campo rotulo="Texto" ajuda="Um parágrafo por linha.">
          <Texto valor={inst.apresentacao.join("\n")} linhas={7} onChange={(v) => set({ apresentacao: v.split("\n").map((x) => x.trim()).filter(Boolean) })} />
        </Campo>
        <Campo rotulo="Cidades com projetos em desenvolvimento" ajuda="Separadas por vírgula.">
          <Texto valor={inst.cidades.join(", ")} onChange={(v) => set({ cidades: v.split(",").map((x) => x.trim()).filter(Boolean) })} />
        </Campo>
      </Bloco>
      <Bloco titulo="Indicadores" nota="A fonte de “imóveis lançados” e “em licenciamento” ainda precisa ser confirmada."
        acoes={<Incluir onClick={() => set({ indicadores: [...inst.indicadores, { valor: "", rotulo: "" }] })}>Indicador</Incluir>}>
        <div className="max-w-xl space-y-2">
          {inst.indicadores.map((x, i) => {
            const mudar = (parte: Partial<typeof x>) => set({ indicadores: inst.indicadores.map((y, k) => (k === i ? { ...y, ...parte } : y)) });
            return (
              <div className="grid grid-cols-[160px_1fr_36px] items-center gap-2" key={i}>
                <Texto valor={x.valor} onChange={(v) => mudar({ valor: v })} placeholder="+2.000" rotulo="Valor" />
                <Texto valor={x.rotulo} onChange={(v) => mudar({ rotulo: v })} placeholder="imóveis lançados" rotulo="Rótulo" />
                <Excluir rotulo="Excluir indicador" onClick={() => set({ indicadores: inst.indicadores.filter((_, k) => k !== i) })} />
              </div>
            );
          })}
        </div>
        <Marcar marcado={inst.seloGptw} onChange={(v) => set({ seloGptw: v })}>Mostrar o selo Great Place To Work</Marcar>
      </Bloco>
      <Bloco titulo="Vendas no lançamento" nota="Lotes vendidos em até 30 dias depois do lançamento."
        acoes={<Incluir onClick={() => set({ lancamentos: [...inst.lancamentos, { ano: new Date().getFullYear(), nome: "", cidade: "", lotes: 0, vendasLancamento: 0, video: "" }] })}>Lançamento</Incluir>}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead className="min-w-[90px]">Ano</TableHead><TableHead className="min-w-[180px]">Empreendimento</TableHead><TableHead className="min-w-[160px]">Cidade</TableHead><TableHead className="min-w-[100px]">Lotes</TableHead><TableHead className="min-w-[110px]">No lançamento</TableHead><TableHead className="min-w-[200px]">Vídeo</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {inst.lancamentos.map((l, i) => {
                const mudar = (parte: Partial<typeof l>) => set({ lancamentos: inst.lancamentos.map((y, k) => (k === i ? { ...y, ...parte } : y)) });
                return (
                  <TableRow key={i}>
                    <TableCell className="p-1"><Num valor={l.ano} unidade="int" onChange={(v) => mudar({ ano: v })} rotulo="Ano" /></TableCell>
                    <TableCell className="p-1"><Texto valor={l.nome} onChange={(v) => mudar({ nome: v })} rotulo="Empreendimento" /></TableCell>
                    <TableCell className="p-1"><Texto valor={l.cidade} onChange={(v) => mudar({ cidade: v })} rotulo="Cidade" /></TableCell>
                    <TableCell className="p-1"><Num valor={l.lotes} unidade="int" onChange={(v) => mudar({ lotes: v })} rotulo="Total de lotes" /></TableCell>
                    <TableCell className="p-1"><Num valor={l.vendasLancamento} unidade="int" onChange={(v) => mudar({ vendasLancamento: v })} rotulo="Vendas no lançamento" /></TableCell>
                    <TableCell className="p-1"><Texto valor={l.video} onChange={(v) => mudar({ video: v })} placeholder="https://" rotulo="Vídeo" /></TableCell>
                    <TableCell className="p-1"><Excluir rotulo="Excluir lançamento" onClick={() => set({ lancamentos: inst.lancamentos.filter((_, k) => k !== i) })} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Bloco>
      <Bloco titulo="Empreendimentos" acoes={<Incluir onClick={() => set({ portfolio: [...inst.portfolio, { nome: "", cidade: "" }] })}>Empreendimento</Incluir>}>
        <div className="max-w-2xl space-y-2">
          {inst.portfolio.map((e, i) => {
            const mudar = (parte: Partial<typeof e>) => set({ portfolio: inst.portfolio.map((y, k) => (k === i ? { ...y, ...parte } : y)) });
            return (
              <div className="grid grid-cols-[1fr_1fr_36px] items-center gap-2" key={i}>
                <Texto valor={e.nome} onChange={(v) => mudar({ nome: v })} placeholder="Nome" rotulo="Nome" />
                <Texto valor={e.cidade} onChange={(v) => mudar({ cidade: v })} placeholder="Cidade" rotulo="Cidade" />
                <Excluir rotulo="Excluir empreendimento" onClick={() => set({ portfolio: inst.portfolio.filter((_, k) => k !== i) })} />
              </div>
            );
          })}
        </div>
      </Bloco>
    </div>
  );
}
