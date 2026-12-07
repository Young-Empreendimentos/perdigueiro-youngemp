/* Aba Premissas da viabilidade: produto, preço, datas, obra, terrenista, investidor, comercial, impostos, estoque e
   custo fixo. Os mesmos campos da aba Premissas do sistema de Viabilidade (o que é de cada cenário fica na aba Cenários). */
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Excluir, Incluir } from "@/components/painel-proprietario/abas";
import { Bloco, Campo, Grade, Marcar, Num, Selecao, type Unidade } from "@/components/painel-proprietario/campos";
import { indiceMes, margemSobrePreco, mesDeIndice, pesosDaObra, resolver } from "@/painel-proprietario/motor/motor";
import type { Parametros, Premissas } from "@/painel-proprietario/motor/tipos";
import { inteiro, mesCurto, num, pct, reais, reaisCentavos } from "@/viabilidade/formato";
import { Saida } from "./comuns";

export interface PropsAbaPremissas {
  p: Premissas;
  set: (fn: (p: Premissas) => void) => void;
  /* Parâmetros do sistema de Viabilidade; nulo = a conta não lê (o rateio do custo fixo não é mostrado). */
  par: Parametros | null;
}

type CampoNumerico = { [K in keyof Premissas]: Premissas[K] extends number ? K : never }[keyof Premissas];

export function AbaPremissas({ p, set, par }: PropsAbaPremissas) {
  const b = resolver(p);
  const d = Math.max(0, Math.round(p.obraMeses));
  const pesos = pesosDaObra(p);
  const somaCron = p.cronograma.slice(0, d).reduce((a, x) => a + (x || 0), 0);
  const estimado = p.produtoModo === "estimado";
  const fisica = p.terrenistaModo === "fisica";
  const fatia = par && b.vgvTotal > 0 ? b.vgvTotal / (b.vgvTotal + Math.max(0, par.vgvDemaisEmObra)) : 0;
  const n = (campo: CampoNumerico, unidade: Unidade, rotulo?: string) => (
    <Num unidade={unidade} valor={p[campo]} rotulo={rotulo} onChange={(x) => set((q) => { q[campo] = x; })} />
  );

  return (
    <div className="space-y-4">
      <Bloco titulo="Produto">
        <Grade>
          <Campo rotulo="Quadro de áreas">
            <Selecao valor={p.produtoModo} onChange={(x) => set((q) => { q.produtoModo = x; })}
              opcoes={[{ id: "quadro", nome: "Definido: informo lotes e área" }, { id: "estimado", nome: "Estimado pelo aproveitamento da gleba" }]} />
          </Campo>
          {estimado ? (
            <>
              <Campo rotulo="Área da gleba, em hectares">{n("areaTotalHa", "num")}</Campo>
              <Campo rotulo="Aproveitamento" ajuda="Parte da gleba que vira área vendável.">{n("aproveitamento", "pct")}</Campo>
              <Campo rotulo="Tamanho médio do lote">{n("tamanhoLote", "m2")}</Campo>
              <Campo rotulo="Área vendável estimada"><Saida>{inteiro(b.areaVendavel)} m²</Saida></Campo>
              <Campo rotulo="Lotes estimados" ajuda="Área vendável ÷ tamanho do lote, arredondado para baixo."><Saida>{inteiro(b.lotes)}</Saida></Campo>
            </>
          ) : (
            <>
              <Campo rotulo="Número de lotes">{n("lotes", "int")}</Campo>
              <Campo rotulo="Área útil (vendável)" ajuda="Necessária para preço ou obra por m².">{n("areaVendavel", "m2")}</Campo>
              <Campo rotulo="Tamanho médio do lote"><Saida>{b.areaLote > 0 ? inteiro(b.areaLote) + " m²" : "—"}</Saida></Campo>
              <Campo rotulo="Área da gleba, em hectares" ajuda="Opcional; usada no resultado do terrenista por hectare.">{n("areaTotalHa", "num")}</Campo>
            </>
          )}
        </Grade>
        <Grade>
          <Campo rotulo="Preço de venda à vista">
            <Selecao valor={p.precoModo} onChange={(x) => set((q) => { q.precoModo = x; })} opcoes={[{ id: "lote", nome: "Valor médio por lote" }, { id: "m2", nome: "Valor por m²" }]} />
          </Campo>
          {p.precoModo === "lote"
            ? <Campo rotulo="Valor médio por lote" ajuda="Preço de tabela, sem juros.">{n("precoLote", "reais")}</Campo>
            : <Campo rotulo="Valor por m² de área vendável" ajuda="Preço de tabela, sem juros. A aba Mercado mostra a mediana das pesquisas vinculadas.">{n("precoM2", "reais")}</Campo>}
          <Campo rotulo={p.precoModo === "lote" ? "Equivale, por m²" : "Equivale, por lote"}>
            <Saida>{p.precoModo === "lote" ? (b.precoM2 > 0 ? reaisCentavos(b.precoM2) : "—") : (b.precoLote > 0 ? reais(b.precoLote) : "—")}</Saida>
          </Campo>
          <Campo rotulo="VGV à vista, todos os lotes"><Saida>{reais(b.vgvTotal)}</Saida></Campo>
        </Grade>
      </Bloco>

      <Bloco titulo="Datas previstas">
        <Grade>
          <Campo rotulo="Início das vendas (lançamento)"><Input type="month" value={p.mesLancamento} onChange={(e) => e.target.value && set((q) => { q.mesLancamento = e.target.value; })} /></Campo>
          <Campo rotulo="Início da obra"><Input type="month" value={p.mesInicioObra} onChange={(e) => e.target.value && set((q) => { q.mesInicioObra = e.target.value; })} /></Campo>
          <Campo rotulo="Duração da obra, em meses"><Num unidade="int" valor={p.obraMeses} onChange={(x) => set((q) => { q.obraMeses = Math.min(240, Math.max(0, x)); })} /></Campo>
          <Campo rotulo="Conclusão prevista da obra"><Saida>{d > 0 ? mesCurto(mesDeIndice(indiceMes(p.mesInicioObra) + d - 1)) : "—"}</Saida></Campo>
        </Grade>
      </Bloco>

      <Bloco titulo="Custo de obra">
        <Grade>
          <Campo rotulo="Como informar o custo">
            <Selecao valor={p.obraCustoModo} onChange={(x) => set((q) => { q.obraCustoModo = x; })}
              opcoes={[{ id: "total", nome: "Valor total" }, { id: "lote", nome: "Estimado por lote" }, { id: "m2", nome: "Estimado por m² de área vendável" }, { id: "itens", nome: "Detalhado por item de obra" }]} />
          </Campo>
          {p.obraCustoModo === "total" && <Campo rotulo="Custo total da obra">{n("obraTotal", "reais")}</Campo>}
          {p.obraCustoModo === "lote" && <Campo rotulo="Custo por lote">{n("obraPorLote", "reais")}</Campo>}
          {p.obraCustoModo === "m2" && <Campo rotulo="Custo por m² de área vendável">{n("obraPorM2", "reais")}</Campo>}
          <Campo rotulo="Custo total"><Saida>{reais(b.obraTotal)}</Saida></Campo>
          <Campo rotulo="Por lote · por m² vendável"><Saida>{b.lotes > 0 ? reais(b.obraTotal / b.lotes) : "—"} · {b.areaVendavel > 0 ? reaisCentavos(b.obraTotal / b.areaVendavel) : "—"}</Saida></Campo>
        </Grade>
        {p.obraCustoModo === "itens" && (
          <div className="space-y-2">
            <Table>
              <TableHeader><TableRow><TableHead>Item de obra</TableHead><TableHead className="w-48">Valor</TableHead><TableHead className="w-32 text-right">Parte do total</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
              <TableBody>
                {p.obraItens.map((it, i) => (
                  <TableRow key={i}>
                    <TableCell><Input value={it.nome} placeholder="ex.: terraplanagem" aria-label={`Nome do item ${i + 1}`} onChange={(e) => set((q) => { q.obraItens[i].nome = e.target.value; })} /></TableCell>
                    <TableCell><Num unidade="reais" valor={it.valor} rotulo={`Valor do item ${i + 1}`} onChange={(x) => set((q) => { q.obraItens[i].valor = x; })} /></TableCell>
                    <TableCell className="text-right tabular-nums">{b.obraTotal > 0 ? pct(it.valor / b.obraTotal) : "—"}</TableCell>
                    <TableCell><Excluir rotulo={`Remover o item ${i + 1}`} onClick={() => set((q) => { q.obraItens.splice(i, 1); })} /></TableCell>
                  </TableRow>
                ))}
                {!p.obraItens.length && <TableRow><TableCell colSpan={4} className="text-sm text-muted-foreground">Nenhum item. O custo total é a soma dos itens.</TableCell></TableRow>}
              </TableBody>
            </Table>
            <Incluir onClick={() => set((q) => { q.obraItens.push({ nome: "", valor: 0 }); })}>Item de obra</Incluir>
          </div>
        )}
        <Grade>
          <Campo rotulo="Desembolso">
            <Selecao valor={p.obraModo} onChange={(x) => set((q) => { q.obraModo = x; })} opcoes={[{ id: "linear", nome: "Em linha reta" }, { id: "cronograma", nome: "Conforme cronograma físico-financeiro" }]} />
          </Campo>
        </Grade>
        {p.obraModo === "cronograma" && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Percentual do custo da obra em cada mês. Soma informada: <strong className="text-foreground">{num(somaCron * 100)}%</strong>
              {d > 0 && Math.abs(somaCron - 1) > 0.0005 && <> ({somaCron > 0 ? "diferente de 100%; o cálculo distribui na proporção informada" : "em branco; o cálculo usa linha reta até ser preenchido"})</>}.
              {d === 0 && " Informe a duração da obra para abrir os meses."}
            </p>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 xl:grid-cols-6">
              {Array.from({ length: d }, (_, i) => (
                <div key={i} className="space-y-1">
                  <span className="text-xs text-muted-foreground">Mês {i + 1}</span>
                  <Num unidade="pct" rotulo={`Mês ${i + 1} da obra`} valor={p.cronograma[i] ?? 0}
                    onChange={(x) => set((q) => { const c = Array.from({ length: d }, (_, k) => q.cronograma[k] ?? 0); c[i] = x; q.cronograma = c; })} />
                  <span className="block text-xs tabular-nums text-muted-foreground">{reais(b.obraTotal * (pesos[i] ?? 0))}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Bloco>

      <Bloco titulo="Terrenista, comercial e impostos" nota={<>Margem bruta sobre o preço do lote com estas premissas, antes da taxa do estoque: <strong className="text-foreground">{b.vgvTotal > 0 ? pct(margemSobrePreco(p)) : "—"}</strong></>}>
        <Grade>
          <Campo rotulo="Participação do terrenista">
            <Selecao valor={p.terrenistaModo} onChange={(x) => set((q) => { q.terrenistaModo = x; })}
              opcoes={[{ id: "financeira", nome: "Permuta financeira: % do recebido" }, { id: "fisica", nome: "Permuta física: % dos lotes" }]} />
          </Campo>
          <Campo rotulo={fisica ? "Parte do terrenista nos lotes" : "Parte do terrenista no recebido"}>{n("parceiroPct", "pct")}</Campo>
          <Campo rotulo={fisica ? "Lotes do terrenista · lotes da Young" : "Lotes vendidos pela Young"}>
            <Saida>{fisica ? `${inteiro(b.lotesTerrenista)} · ${inteiro(b.lotesVenda)}` : inteiro(b.lotesVenda)}</Saida>
          </Campo>
          {!fisica && <Campo rotulo="Taxa de administração sobre a parte do terrenista" ajuda="Retida pela Young.">{n("terrenistaTaxaAdm", "pct")}</Campo>}
        </Grade>
        <Grade>
          <Campo rotulo="Participação do investidor" ajuda="Na entrada líquida; em branco = sem investidor.">{n("investidorPct", "pct")}</Campo>
          <Campo rotulo="Aporte do investidor" ajuda="Usado para pagar a obra.">{n("investidorAporte", "reais")}</Campo>
          <Campo rotulo="Entrada do aporte" ajuda="Meses depois do início da obra.">{n("investidorMesEntrada", "int")}</Campo>
          <Campo rotulo="Taxa de administração sobre a parte do investidor" ajuda="Retida pela Young.">{n("investidorTaxaAdm", "pct")}</Campo>
          <Campo rotulo="Parte direta da Young na entrada líquida"><Saida>{pct(b.pctYoung)}</Saida></Campo>
        </Grade>
        <Grade>
          <Campo rotulo="Comissão" ajuda="Sobre a venda à vista.">{n("comissaoPct", "pct")}</Campo>
          <Campo rotulo="Orçamento de marketing" ajuda="% do VGV à vista de todos os lotes; pago pela Young.">{n("marketingPct", "pct")}</Campo>
          <Campo rotulo="Impostos" ajuda="Sobre o recebido.">{n("impostoPct", "pct")}</Campo>
          <Campo rotulo="Regime tributário" ajuda="Ao marcar, o imposto vai para 4%; o campo continua editável.">
            <div className="flex min-h-10 items-center">
              <Marcar marcado={p.ret} onChange={(v) => set((q) => { q.ret = v; if (v) q.impostoPct = 0.04; })}>Regime especial de tributação (RET)</Marcar>
            </div>
          </Campo>
        </Grade>
      </Bloco>

      <Bloco titulo="Curva de gastos do marketing" nota={<>Orçamento: <strong className="text-foreground">{reais(b.marketingTotal)}</strong>. É gasto em duas etapas, a partir do início das vendas.</>}>
        <Grade>
          <Campo rotulo="Primeira etapa, em meses">{n("marketingMeses1", "int")}</Campo>
          <Campo rotulo="Parte do orçamento na primeira etapa">{n("marketingParte1", "pct")}</Campo>
          <Campo rotulo="Segunda etapa, em meses" ajuda="Recebe o restante; zero = uma etapa só.">{n("marketingMeses2", "int")}</Campo>
        </Grade>
      </Bloco>

      <Bloco
        titulo="Outros desembolsos planejados"
        nota={<>Pagamentos que não são obra nem permuta: compra ou parcela da área, outorga, contrapartida, projetos. Saem só do caixa da Young (não são divididos com terrenista nem investidor) e entram na margem, na exposição e no payback. Total: <strong className="text-foreground">{reais(b.desembolsosTotal)}</strong></>}
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48">Descrição</TableHead><TableHead className="min-w-40">Valor total</TableHead><TableHead className="min-w-40">Mês da primeira parcela</TableHead>
                <TableHead className="min-w-28">Parcelas</TableHead><TableHead className="min-w-28">Meses entre parcelas</TableHead><TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(p.desembolsos ?? []).map((x, i) => (
                <TableRow key={i}>
                  <TableCell><Input value={x.nome} placeholder="ex.: parcela da área" aria-label={`Descrição do desembolso ${i + 1}`} onChange={(e) => set((q) => { q.desembolsos![i].nome = e.target.value; })} /></TableCell>
                  <TableCell><Num unidade="reais" valor={x.valor} rotulo={`Valor total do desembolso ${i + 1}`} onChange={(v) => set((q) => { q.desembolsos![i].valor = Math.max(0, v); })} /></TableCell>
                  <TableCell><Input type="month" value={x.mes} aria-label={`Mês da primeira parcela do desembolso ${i + 1}`} onChange={(e) => e.target.value && set((q) => { q.desembolsos![i].mes = e.target.value; })} /></TableCell>
                  <TableCell><Num unidade="int" valor={x.parcelas} rotulo={`Parcelas do desembolso ${i + 1}`} onChange={(v) => set((q) => { q.desembolsos![i].parcelas = Math.min(240, Math.max(1, v)); })} /></TableCell>
                  <TableCell><Num unidade="int" valor={x.intervalo} rotulo={`Meses entre parcelas do desembolso ${i + 1}`} onChange={(v) => set((q) => { q.desembolsos![i].intervalo = Math.min(60, Math.max(1, v)); })} /></TableCell>
                  <TableCell><Excluir rotulo={`Remover o desembolso ${i + 1}`} onClick={() => set((q) => { q.desembolsos!.splice(i, 1); })} /></TableCell>
                </TableRow>
              ))}
              {!(p.desembolsos ?? []).length && <TableRow><TableCell colSpan={6} className="text-sm text-muted-foreground">Nenhum desembolso além da obra e da permuta.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        <Incluir onClick={() => set((q) => { (q.desembolsos ??= []).push({ nome: "", valor: 0, mes: q.mesInicioObra, parcelas: 1, intervalo: 1 }); })}>Desembolso</Incluir>
      </Bloco>

      <Bloco titulo="Lotes em estoque e custo fixo">
        <Grade>
          <Campo rotulo="Taxa de condomínio ou associação" ajuda="Por lote em estoque, por mês.">{n("taxaEstoqueMes", "reais")}</Campo>
          <Campo rotulo="Cobrança da taxa a partir de">
            <Selecao valor={p.taxaEstoqueInicio} onChange={(x) => set((q) => { q.taxaEstoqueInicio = x; })} opcoes={[{ id: "fim_obra", nome: "Conclusão da obra" }, { id: "lancamento", nome: "Início das vendas" }]} />
          </Campo>
        </Grade>
        <Grade>
          <Campo rotulo="Alocação de custo fixo da matriz">
            <Selecao valor={p.custoFixoModo} onChange={(x) => set((q) => { q.custoFixoModo = x; })}
              opcoes={[{ id: "rateio", nome: "Rateio pelo VGV (parâmetros gerais)" }, { id: "manual", nome: "Valor mensal informado" }]} />
          </Campo>
          {p.custoFixoModo === "manual" ? (
            <Campo rotulo="Custo fixo alocado por mês" ajuda="Do mês 0 ao fim da obra.">{n("custoFixoMensal", "reais")}</Campo>
          ) : (
            <Campo rotulo="Custo fixo alocado por mês" ajuda={!par ? "O rateio usa os parâmetros do sistema de Viabilidade, que esta conta não lê." : par.overheadMensal > 0 ? `${pct(fatia)} do overhead mensal da matriz, até o fim da obra.` : "O overhead da matriz ainda não foi informado nos parâmetros do sistema de Viabilidade."}>
              <Saida>{par ? reais(par.overheadMensal * fatia) : "—"}</Saida>
            </Campo>
          )}
        </Grade>
      </Bloco>
    </div>
  );
}
