/* Aba Resultado da viabilidade: critérios de investimento, indicadores por cenário, resultado do empreendimento e as
   visões do terrenista e do investidor. As mesmas tabelas da aba Resultado do sistema de Viabilidade.

   Os critérios e a taxa de desconto vêm do sistema de Viabilidade (só leitura). Sem acesso a eles, a tela diz isso e
   mostra só o que não depende deles. */
import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Bloco } from "@/components/painel-proprietario/campos";
import { defIndicador, INDICADORES } from "@/painel-proprietario/motor/criterios";
import { CENARIOS, type Cenario, type Totais } from "@/painel-proprietario/motor/tipos";
import { SISTEMA_DE_VIABILIDADE, type Referencias } from "@/viabilidade/dados";
import { inteiro, NOME_CENARIO, pct, reais, valor } from "@/viabilidade/formato";
import { avaliarCriterios, INDICADORES_SEM_PARAMETROS, pendenciasDoCalculo, type Checklist, type Resultados } from "@/viabilidade/premissas";
import type { Premissas } from "@/painel-proprietario/motor/tipos";
import { Esclarecimento, OrigemDosCriterios, Selo } from "./comuns";

const DRE: { chave: keyof Totais; nome: string; sinal: 1 | -1; forte?: boolean; mais?: boolean; parametros?: boolean }[] = [
  { chave: "vgvNominal", nome: "Vendas a valor de contrato (nominal)", sinal: 1 },
  { chave: "parceiro", nome: "Parte do terrenista (permuta financeira)", sinal: -1 },
  { chave: "investidor", nome: "Parte do investidor", sinal: -1 },
  { chave: "imposto", nome: "Impostos sobre a parte da Young", sinal: -1 },
  { chave: "comissao", nome: "Comissão sobre a parte da Young", sinal: -1 },
  { chave: "taxaAdm", nome: "Taxas de administração retidas (terrenista e investidor)", sinal: 1, mais: true },
  { chave: "marketing", nome: "Marketing", sinal: -1 },
  { chave: "obra", nome: "Custo de obra", sinal: -1 },
  { chave: "aporte", nome: "Aporte do investidor aplicado na obra", sinal: 1, mais: true },
  { chave: "desembolsos", nome: "Outros desembolsos planejados (área e demais)", sinal: -1 },
  { chave: "estoque", nome: "Taxa de condomínio ou associação dos lotes em estoque", sinal: -1 },
  { chave: "lucroBruto", nome: "Lucro bruto do empreendimento", sinal: 1, forte: true },
  { chave: "overhead", nome: "Custo fixo da matriz alocado", sinal: -1, parametros: true },
  { chave: "lucroLiquido", nome: "Lucro líquido do empreendimento", sinal: 1, forte: true, parametros: true },
];

const Nota = ({ children }: { children: ReactNode }) => <span className="block text-xs font-normal text-muted-foreground">{children}</span>;
const Rotulo = ({ children }: { children: ReactNode }) => <TableHead scope="row" className="h-auto py-2 font-normal text-foreground">{children}</TableHead>;
const Num = ({ children, suave }: { children: ReactNode; suave?: boolean }) => <TableCell className={"py-2 text-right tabular-nums " + (suave ? "text-muted-foreground" : "")}>{children}</TableCell>;

export function SemAcessoAosCriterios({ referencias }: { referencias: Referencias }) {
  if (referencias.acesso === "ok") return null;
  return (
    <Alert>
      <AlertTitle>{referencias.acesso === "sem_acesso" ? "Esta conta não tem acesso aos critérios de investimento" : "Não foi possível ler os critérios de investimento"}</AlertTitle>
      <AlertDescription className="space-y-1">
        {referencias.acesso === "sem_acesso" ? (
          <p>
            Os critérios de investimento e a taxa de desconto ficam no <a className="text-primary underline-offset-2 hover:underline" href={SISTEMA_DE_VIABILIDADE} target="_blank" rel="noreferrer">sistema de Viabilidade</a>,
            que só é lido por contas da Young (e-mail @youngempreendimentos.com.br). Com a conta em que você entrou, a viabilidade é calculada e gravada normalmente,
            mas não aparecem: a avaliação dos critérios, o VPL, o payback descontado, o ROI a valor presente e os números com custo fixo da matriz.
          </p>
        ) : (
          <p>O sistema de Viabilidade respondeu com erro ({referencias.mensagem}). Recarregue a página; enquanto isso, aparecem só os indicadores que não dependem da taxa de desconto.</p>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function AbaResultado({ p, res, checklist, setChecklist, referencias }: {
  p: Premissas; res: Resultados; checklist: Checklist; setChecklist: (c: Checklist) => void; referencias: Referencias;
}) {
  const ativos = CENARIOS.filter((c) => res[c]);
  const ok = referencias.acesso === "ok";
  if (!ativos.length) {
    const falta = pendenciasDoCalculo(p);
    return (
      <div className="space-y-4">
        <SemAcessoAosCriterios referencias={referencias} />
        <Bloco titulo="Ainda não há resultado">
          <p className="text-sm text-muted-foreground">Falta informar:</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">{falta.map((f) => <li key={f}>{f}</li>)}</ul>
        </Bloco>
      </div>
    );
  }
  const primeiro = res[ativos[0]]!;
  const av = ok ? avaliarCriterios(referencias.criterios, res, checklist) : [];
  const naoVende = ativos.filter((c) => res[c]!.totais.lotesNaoVendidos > 1e-6);
  const indicadores = ok ? INDICADORES : INDICADORES.filter((i) => INDICADORES_SEM_PARAMETROS.includes(i.chave));
  const cab = <TableHeader><TableRow><TableHead />{ativos.map((c) => <TableHead className="text-right text-foreground" key={c}>{NOME_CENARIO[c]}</TableHead>)}</TableRow></TableHeader>;
  const porCenario = (f: (c: Cenario) => ReactNode) => ativos.map((c) => <Num key={c}>{f(c)}</Num>);

  return (
    <div className="space-y-4">
      {naoVende.length > 0 && (
        <Alert className="border-amber-500/50 bg-amber-50 text-amber-950">
          <AlertDescription>No cenário {naoVende.map((c) => NOME_CENARIO[c].toLowerCase()).join(" e ")}, o ritmo informado não vende todos os lotes. Os indicadores consideram só o que é vendido.</AlertDescription>
        </Alert>
      )}
      <SemAcessoAosCriterios referencias={referencias} />

      {ok && (
        <Bloco titulo="Critérios de investimento" nota={<OrigemDosCriterios />}>
          {!av.length ? <p className="text-sm text-muted-foreground">Não há critério ativo no sistema de Viabilidade.</p> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Critério</TableHead><TableHead>Exigido</TableHead><TableHead>Cenário</TableHead><TableHead className="text-right">Resultado</TableHead><TableHead>Situação</TableHead></TableRow></TableHeader>
                <TableBody>
                  {av.map(({ criterio: c, situacao, valor: x }) => {
                    const def = c.indicador ? defIndicador(c.indicador) : undefined;
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="py-2">{c.nome}</TableCell>
                        <TableCell className="py-2">{c.tipo === "checklist" ? "sim" : c.limite == null ? "a definir" : `${c.comparacao === "ate" ? "até" : "pelo menos"} ${valor(c.limite, def?.unidade ?? "vezes")}`}</TableCell>
                        <TableCell className="py-2">{c.tipo === "checklist" || !c.cenario ? "—" : NOME_CENARIO[c.cenario]}</TableCell>
                        <TableCell className="py-2 text-right tabular-nums">
                          {c.tipo === "checklist" ? (
                            <select
                              value={checklist[c.id] === undefined ? "" : checklist[c.id] ? "s" : "n"} aria-label={c.nome}
                              className="h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              onChange={(e) => {
                                const novo = { ...checklist };
                                if (e.target.value === "") delete novo[c.id]; else novo[c.id] = e.target.value === "s";
                                setChecklist(novo);
                              }}
                            >
                              <option value="">responder</option><option value="s">Sim</option><option value="n">Não</option>
                            </select>
                          ) : situacao === "sem_dado" && x === null && !(c.cenario && res[c.cenario]) ? "cenário não preenchido"
                            : x === null && def?.unidade === "meses" ? "não retorna" : valor(x, def?.unidade ?? "vezes")}
                        </TableCell>
                        <TableCell className="py-2"><Selo situacao={situacao} /></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </Bloco>
      )}

      <Bloco
        titulo="Indicadores"
        nota={ok
          ? <>Taxa de desconto: {pct(referencias.parametros.taxaDescontoAno)} ao ano, real. Valores em reais de hoje. <OrigemDosCriterios assunto="A taxa de desconto e o rateio do custo fixo da matriz" className="ml-1" /></>
          : "Valores em reais de hoje. Só os indicadores que não dependem da taxa de desconto nem do custo fixo da matriz."}
      >
        <div className="overflow-x-auto">
          <Table>
            {cab}
            <TableBody>
              {primeiro.base.lotesTerrenista > 0 && <TableRow><Rotulo>Lotes do terrenista<Nota>permuta física; não entram nas vendas da Young</Nota></Rotulo>{porCenario((c) => inteiro(res[c]!.base.lotesTerrenista))}</TableRow>}
              <TableRow><Rotulo>Lotes vendidos</Rotulo>{porCenario((c) => inteiro(res[c]!.totais.lotesVendidos))}</TableRow>
              <TableRow><Rotulo>Vendas à vista (VGV de tabela)</Rotulo>{porCenario((c) => valor(res[c]!.totais.vgvVista, "reais"))}</TableRow>
              <TableRow><Rotulo>Vendas a valor de contrato</Rotulo>{porCenario((c) => valor(res[c]!.totais.vgvNominal, "reais"))}</TableRow>
              {ok && <TableRow><Rotulo>Vendas a valor presente<Nota>cada venda trazida ao mês da venda</Nota></Rotulo>{porCenario((c) => valor(res[c]!.totais.vgvVP, "reais"))}</TableRow>}
              {indicadores.map((i) => (
                <TableRow key={i.chave} className={i.chave === "exposicaoLiq" ? "border-t-2" : ""}>
                  <Rotulo>{i.nome}{i.esclarecimento && <Esclarecimento texto={i.esclarecimento} rotulo={`Esclarecimento: ${i.nome}`} />}{i.nota && <Nota>{i.nota}</Nota>}</Rotulo>
                  {porCenario((c) => {
                    const x = res[c]!.ind[i.chave];
                    return x === null && i.unidade === "meses" ? "não retorna" : valor(x, i.unidade);
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Bloco>

      <Bloco titulo="Resultado do empreendimento, projetado pelas premissas" nota="Totais nominais previstos pelas premissas para toda a vida do projeto. O percentual é sobre as vendas a valor de contrato.">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead />{ativos.map((c) => <TableHead className="text-right text-foreground" colSpan={2} key={c}>{NOME_CENARIO[c]}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {DRE.filter((l) => (ok || !l.parametros) && (l.forte || l.chave === "vgvNominal" || ativos.some((c) => Math.abs(res[c]!.totais[l.chave]) > 0.005))).map((l) => (
                <TableRow key={l.chave} className={l.forte ? "bg-muted/40 font-semibold" : ""}>
                  <Rotulo>{l.sinal < 0 ? "(−) " : l.mais ? "(+) " : ""}{l.nome}</Rotulo>
                  {ativos.map((c) => {
                    const t = res[c]!.totais, x = t[l.chave]; // dedução aparece positiva: o "(−)" está no nome da linha
                    return [<Num key={c}>{reais(x)}</Num>, <Num key={c + "p"} suave>{t.vgvNominal > 0 ? pct(x / t.vgvNominal) : "—"}</Num>];
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Bloco>

      {(primeiro.terrenista.resultado !== 0 || primeiro.base.lotesTerrenista > 0) && (
        <Bloco titulo="Visão do terrenista" nota={primeiro.terrenista.modo === "fisica"
          ? "Permuta física: ele fica com os lotes e vende por conta própria. O valor é o dos lotes dele a preço à vista."
          : "Permuta financeira: o que ele recebe da entrada líquida (depois de impostos e comissão), menos a taxa de administração."}>
          <div className="overflow-x-auto">
            <Table>
              {cab}
              <TableBody>
                {primeiro.terrenista.modo === "fisica" && <TableRow><Rotulo>Lotes do terrenista</Rotulo>{porCenario((c) => inteiro(res[c]!.terrenista.lotes))}</TableRow>}
                <TableRow><Rotulo>{primeiro.terrenista.modo === "fisica" ? "Valor dos lotes, à vista" : "Total recebido"}</Rotulo>{porCenario((c) => reais(res[c]!.terrenista.resultado))}</TableRow>
                {ok && primeiro.terrenista.modo === "financeira" && <TableRow><Rotulo>Valor presente</Rotulo>{porCenario((c) => valor(res[c]!.terrenista.vpl, "reais"))}</TableRow>}
                <TableRow><Rotulo>Por hectare da gleba{primeiro.terrenista.porHectare === null && <Nota>informe a área da gleba nas premissas</Nota>}</Rotulo>{porCenario((c) => (res[c]!.terrenista.porHectare === null ? "—" : reais(res[c]!.terrenista.porHectare!)))}</TableRow>
              </TableBody>
            </Table>
          </div>
        </Bloco>
      )}

      {primeiro.investidor && (
        <Bloco titulo="Visão do investidor" nota="Ele aporta no mês de entrada e recebe a sua parte da entrada líquida, menos a taxa de administração. Payback contado do aporte.">
          <div className="overflow-x-auto">
            <Table>
              {cab}
              <TableBody>
                <TableRow><Rotulo>Aporte</Rotulo>{porCenario((c) => reais(res[c]!.investidor!.aporte))}</TableRow>
                <TableRow><Rotulo>Resultado<Nota>recebido menos o aporte</Nota></Rotulo>{porCenario((c) => reais(res[c]!.investidor!.resultado))}</TableRow>
                {ok && <TableRow><Rotulo>VPL</Rotulo>{porCenario((c) => valor(res[c]!.investidor!.vpl, "reais"))}</TableRow>}
                <TableRow><Rotulo>TIR real ao ano<Esclarecimento texto={defIndicador("tir")!.esclarecimento!} rotulo="Esclarecimento: TIR real ao ano" /></Rotulo>{porCenario((c) => valor(res[c]!.investidor!.tir, "pct"))}</TableRow>
                <TableRow><Rotulo>Payback</Rotulo>{porCenario((c) => (res[c]!.investidor!.payback === null ? "não retorna" : valor(res[c]!.investidor!.payback, "meses")))}</TableRow>
                <TableRow><Rotulo>ROI<Nota>resultado ÷ exposição máxima</Nota></Rotulo>{porCenario((c) => valor(res[c]!.investidor!.roi, "pct"))}</TableRow>
              </TableBody>
            </Table>
          </div>
        </Bloco>
      )}
    </div>
  );
}
