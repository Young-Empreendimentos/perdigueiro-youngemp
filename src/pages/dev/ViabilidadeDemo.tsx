import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { TrazerDaViabilidade } from "@/components/painel-proprietario/TrazerDaViabilidade";
import type { DadosDoMercado } from "@/components/viabilidade/AbaMercado";
import { Segmentos } from "@/components/viabilidade/comuns";
import { ViabilidadesDaGleba } from "@/components/viabilidade/SecaoViabilidade";
import { ViabilidadeEditor, type ViabilidadeEmEdicao } from "@/components/viabilidade/ViabilidadeEditor";
import { CRITERIOS_PADRAO } from "@/painel-proprietario/motor/criterios";
import type { Premissas } from "@/painel-proprietario/motor/tipos";
import { propostaDeExemplo } from "@/painel-proprietario/proposta/padrao";
import type { PesquisaDaLista, Referencias, Viabilidade } from "@/viabilidade/dados";
import type { Terreno } from "@/viabilidade/mercado";
import { cenarioVazio, premissasIniciais } from "@/viabilidade/premissas";

/* TODOS os números e nomes abaixo são inventados, só para demonstrar as telas. */
function premissasDeExemplo(): Premissas {
  const p = premissasIniciais({ areaTotalHa: 12, parceiroPct: 0.3, tamanhoLote: 300 });
  const fluxos = (entrada: number) => [
    { pct: 0.6, entrada, parcelas: 60, jurosMes: 0.0095 }, { pct: 0.4, entrada: 0.1, parcelas: 120, jurosMes: 0.0095 }, { pct: 0, entrada: 0, parcelas: 0, jurosMes: 0 },
  ];
  return {
    ...p,
    aproveitamento: 0.55, precoModo: "m2", precoM2: 480,
    mesLancamento: "2027-10", mesInicioObra: "2027-08", obraMeses: 18,
    obraCustoModo: "m2", obraPorM2: 130,
    terrenistaTaxaAdm: 0.0755, comissaoPct: 0.06, marketingPct: 0.03, impostoPct: 0.0673,
    desembolsos: [{ nome: "Sinal da área (exemplo)", valor: 600000, mes: "2027-02", parcelas: 3, intervalo: 6 }],
    cenarios: {
      pessimista: { ...cenarioVazio(), lancPct: 0.1, prazoMeses: 36, vistaPct: 0.1, fluxos: fluxos(0.1) },
      realista: { ...cenarioVazio(), lancPct: 0.25, prazoMeses: 24, vistaPct: 0.15, fluxos: fluxos(0.1) },
      otimista: { ...cenarioVazio(), lancPct: 0.45, prazoMeses: 14, vistaPct: 0.2, fluxos: fluxos(0.2) },
    },
  };
}

const CIDADE = "cidade-exemplo";
const PESQUISAS: PesquisaDaLista[] = [
  { id: "pq-1", nome: "Pesquisa de exemplo, zona norte (fictícia)", data: "2026-11-01", cidadeId: CIDADE, cidade: "Cidade Exemplo" },
  { id: "pq-2", nome: "Pesquisa de exemplo, zona sul (fictícia)", data: "2026-08-15", cidadeId: CIDADE, cidade: "Cidade Exemplo" },
  { id: "pq-3", nome: "Pesquisa de outra cidade (fictícia)", data: "2026-10-20", cidadeId: "outra", cidade: "Outra Cidade" },
];
const t = (pesquisaId: string, i: number, nome: string, tipo: string, preco: number, tamanhoM2: number, condicoes = ""): Terreno => ({ id: `${pesquisaId}-${i}`, pesquisaId, nome, tipo, preco, tamanhoM2, condicoes });
const TERRENOS: Record<string, Terreno[]> = {
  "pq-1": [
    t("pq-1", 1, "Loteamento Exemplo A", "Residencial", 98000, 250, "Entrada de 10% e saldo em 60 vezes"),
    t("pq-1", 2, "Loteamento Exemplo B", "Residencial ", 135000, 300, "Entrada de 20% e saldo em 100 vezes"),
    t("pq-1", 3, "Condomínio Exemplo C", "Residencial Cond.", 210000, 360),
    t("pq-1", 4, "Lote avulso Exemplo D", "residencial", 165000, 420, "À vista"),
    t("pq-1", 5, "Terreno sem preço", "Comercial", 0, 500),
  ],
  "pq-2": [
    t("pq-2", 1, "Loteamento Exemplo E", "Residencial", 112000, 240, "Entrada de 10% e saldo em 120 vezes"),
    t("pq-2", 2, "Condomínio Exemplo F", "Residencial condominio", 250000, 400),
  ],
  "pq-3": [t("pq-3", 1, "Loteamento de outra cidade", "Residencial", 80000, 250)],
};

const REFERENCIAS_OK: Referencias = { acesso: "ok", criterios: CRITERIOS_PADRAO, parametros: { taxaDescontoAno: 0.07, overheadMensal: 0, vgvDemaisEmObra: 0 }, parametrosEm: null };

/**
 * Só em desenvolvimento (/dev/viabilidade): as telas da viabilidade com dados fictícios, sem login e sem banco.
 * Mostra o editor, a seção do detalhe da gleba e a ação "Trazer premissas" do painel do proprietário. Nada é gravado.
 * A rota não existe no build de produção (ver App.tsx).
 */
export default function ViabilidadeDemo() {
  const [edicao, setEdicao] = useState<ViabilidadeEmEdicao>(() => ({ premissas: premissasDeExemplo(), checklist: { "so-permuta": true } }));
  const [acesso, setAcesso] = useState<"ok" | "sem_acesso">("ok");
  const [vinculadas, setVinculadas] = useState<string[]>(["pq-1"]);
  const [painel, setPainel] = useState(() => propostaDeExemplo());
  const referencias: Referencias = acesso === "ok" ? REFERENCIAS_OK : { acesso: "sem_acesso" };
  const mercado: DadosDoMercado = {
    cidadeId: CIDADE, cidade: "Cidade Exemplo", pesquisas: PESQUISAS, vinculadas, terrenos: TERRENOS,
    pedirTerrenos: () => {},
    vincular: async (id) => setVinculadas((v) => [...v, id]),
    desvincular: async (id) => setVinculadas((v) => v.filter((x) => x !== id)),
  };
  const base = { glebaId: "gleba-exemplo", criadoEm: "2026-12-01T12:00:00Z", criadoPor: null, atualizadoEm: "2026-12-03T12:00:00Z", atualizadoPor: null };
  const outra = premissasDeExemplo();
  outra.parceiroPct = 0.35;
  outra.precoM2 = 440;
  const daGleba: Viabilidade[] = [
    { ...base, id: "v-1", nome: "Loteamento aberto, permuta de 30% (exemplo)", principal: true, premissas: edicao.premissas, checklist: edicao.checklist },
    { ...base, id: "v-2", nome: "Permuta de 35%, preço menor (exemplo)", principal: false, premissas: outra, checklist: {} },
  ];
  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-6">
      <Alert>
        <AlertTitle>Demonstração com dados fictícios</AlertTitle>
        <AlertDescription>Gleba, premissas, pesquisas de mercado e critérios são inventados. Nada é gravado e os links para viabilidades não abrem.</AlertDescription>
      </Alert>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span>Acesso aos critérios do sistema de Viabilidade:</span>
        <Segmentos<"ok" | "sem_acesso"> rotulo="Acesso aos critérios" valor={acesso} onChange={setAcesso} opcoes={[{ id: "ok", nome: "Conta da Young" }, { id: "sem_acesso", nome: "Conta sem acesso" }]} />
      </div>
      <ViabilidadeEditor valor={edicao} onChange={setEdicao} referencias={referencias} mercado={mercado} />
      <div className="max-w-4xl rounded-lg border bg-card p-6">
        <p className="text-sm text-muted-foreground">Como aparece no detalhe da gleba:</p>
        <ViabilidadesDaGleba glebaId="gleba-exemplo" viabilidades={daGleba} referencias={referencias} />
      </div>
      <div className="max-w-4xl space-y-2">
        <p className="text-sm text-muted-foreground">Como aparece na aba Negócio do painel do proprietário (permuta do painel de exemplo hoje: {(painel.permutaPct * 100).toLocaleString("pt-BR")}%, valor por m²: R$ {painel.valorM2.ref.toLocaleString("pt-BR")}):</p>
        <TrazerDaViabilidade p={painel} set={(parte) => setPainel({ ...painel, ...parte })} viabilidades={daGleba.map((v) => ({ id: v.id, nome: v.nome, principal: v.principal, premissas: v.premissas }))} />
      </div>
    </div>
  );
}
