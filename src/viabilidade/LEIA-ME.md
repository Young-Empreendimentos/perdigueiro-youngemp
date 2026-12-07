# Viabilidade na gleba

Estudo de viabilidade de uma gleba, dentro do Perdigueiro, para decidir se o negócio fecha. Usa o mesmo motor de cálculo e os mesmos critérios do sistema de Viabilidade de empreendimentos (`viabilidade.youngempreendimentos.com.br`), mas **sem versão fechada e sem previsto × realizado**: o acompanhamento do resultado continua sendo só de lá. Aprovado por Eduardo em 03/12/2026.

## O que tem

- **Página Viabilidades** (`/viabilidades`, no menu): lista com gleba, nome, indicadores e botão de criar. Ao criar, escolhe-se a gleba; área, percentual de permuta e lote mínimo vêm do cadastro dela, como premissas editáveis.
- **Editor** (`/viabilidades/:id`): abas Premissas, Cenários, Mercado, Resultado, Mês a mês e Gráficos, com um resumo sempre à vista. Grava sozinho, 0,8 s depois da última alteração.
- **Várias viabilidades por gleba**, cada uma com nome, e **uma principal** (no máximo uma por gleba, garantido no banco). A primeira criada já nasce principal.
- **Pesquisa de mercado**: lista as pesquisas da cidade da gleba (a busca acha as outras), vincula e desvincula, mostra os terrenos e o resumo das vinculadas (quantidade, mediana e faixa do preço por m², filtro por tipo de terreno). O botão "Usar a mediana como preço de venda por m²" só preenche o campo; quem decide o preço é quem estuda.
- **Detalhe da gleba**: a seção "Viabilidade" aparece quando a gleba tem alguma, com os indicadores da principal, a lista das outras e o atalho para abrir ou criar.
- **Painel do proprietário**: na aba Negócio, o bloco "Viabilidade da gleba" traz as premissas de uma viabilidade para o painel (ver abaixo).

## Regras

1. **O cálculo é o do motor** (`src/painel-proprietario/motor/`, cópia do sistema de Viabilidade). Não reescrever conta aqui. `npm run conferir:motor` compara a cópia com o `main` do repositório `Young-Empreendimentos/viabilidade-empreendimentos` e, com `--atualizar`, copia de novo; `motor/copia.test.ts` acusa no `npm test` qualquer alteração feita só aqui.
2. **As premissas são gravadas no formato `Premissas` do motor**, sem campo próprio do Perdigueiro, para que um dia a viabilidade possa ser importada no sistema de Viabilidade (isso ainda não existe). O que vier do banco passa por `normalizarPremissas`, que completa o que faltar.
3. **Critérios de investimento e taxa de desconto não são cadastrados aqui.** São lidos, só para leitura, de `viabilidade.criterio` e `viabilidade.parametros`. Para mudar: menu "Critérios e parâmetros" do sistema de Viabilidade. As telas dizem isso num esclarecimento (o "i", que abre com o mouse e com o teclado) e trazem o link.
4. **Conta sem acesso ao esquema `viabilidade`** (ele só é lido por e-mail `@youngempreendimentos.com.br`): a viabilidade é calculada e gravada normalmente, a tela avisa, e deixam de aparecer a avaliação dos critérios e o que depende da taxa de desconto ou do custo fixo da matriz (VPL, payback descontado, ROI a valor presente, números com custo fixo).
5. **Os indicadores não são gravados**: saem das premissas, na hora, em toda tela (lista, detalhe da gleba, editor). Assim nunca ficam diferentes do que o editor mostra.
6. **Área da gleba**: a coluna `glebas.tamanho_m2`, apesar do nome, guarda hectares em quase todos os cadastros. `areaDaGlebaHa` lê como hectares e, de 10.000 para cima, como m². A tela de criação mostra como leu, e o campo é editável.

## Outros desembolsos planejados (pedido de Eduardo em 04/12/2026)

Pagamentos que não são obra nem permuta (compra ou parcela da área, outorga, contrapartida, projetos): descrição, valor total, mês da primeira parcela, número de parcelas e meses entre elas. Saem só do caixa da Young e entram na margem, na exposição e no payback. É a mesma premissa do sistema de Viabilidade (`Premissas.desembolsos`); aparecem na aba Premissas, numa linha do Resultado e numa coluna do Mês a mês.

## Painel do proprietário traz da viabilidade

`painel.ts` (`trazerDaViabilidade`) monta uma **cópia do momento do clique**: depois, tudo continua editável no painel, e mexer no painel não altera a viabilidade. Antes de copiar, a tela mostra o que vem e o que não vem.

- Vem: área da gleba, aproveitamento, tamanho do lote, valor por m², taxa de permuta, comissão, taxa de administração, regime de impostos, ritmo de venda e financiamento de cada cenário e custo base de implantação. Nas réguas do painel (referência, mínimo e máximo), a referência nova leva mínimo e máximo na mesma proporção.
- Não vem: marketing (na viabilidade é custo da Young; no painel, dedução dividida com o proprietário), investidor, outros desembolsos planejados, tipo de empreendimento, fases, datas, distratos, pesquisa de mercado e textos.
- Vem aproximado, com aviso: venda informada mês a mês (vira lançamento + prazo) e lançamento de mais de um mês.

## Pastas

| Onde | O que tem |
|---|---|
| `premissas.ts` | Premissas vazias e iniciais, o que vem da gleba, cálculo dos cenários, resumo dos indicadores e dos critérios. |
| `mercado.ts` | Preço por m², mediana, agrupamento das grafias do tipo de terreno, resumo das pesquisas vinculadas. |
| `painel.ts` | A cópia de premissas para o painel do proprietário. |
| `dados.ts` | Leitura e gravação (tabelas abaixo) e a leitura dos critérios e parâmetros do sistema de Viabilidade. |
| `formato.ts` | Formatação de valores, percentuais e datas. |
| `viabilidade.test.ts` | Testes dos quatro primeiros. |
| `../components/viabilidade/` | As telas: editor, abas, seção do detalhe da gleba, diálogo de criação. |
| `../pages/Viabilidades.tsx`, `../pages/ViabilidadeDetalhe.tsx` | As duas páginas. |
| `../components/painel-proprietario/TrazerDaViabilidade.tsx` | O bloco da aba Negócio do painel. |

## Banco

`supabase/migrations/20261203000100_viabilidade_na_gleba.sql` (aplicada em 07/12/2026):

- `perdigueiro.viabilidade`: gleba, nome, se é a principal, premissas e respostas dos critérios de sim ou não (`checklist`), quem criou e quem alterou. Índice único garante uma principal por gleba; marcar outra desmarca a anterior. Excluir a gleba exclui as viabilidades dela.
- `perdigueiro.viabilidade_pesquisa`: o vínculo entre viabilidade e pesquisa de mercado.

Acesso: membro ativo do Perdigueiro (`public.perdigueiro_esta_autorizado()`). Nada para `anon`.

## Ver sem login, com dados fictícios (só em desenvolvimento)

`/dev/viabilidade`: o editor, a seção do detalhe da gleba e o bloco do painel, com a troca entre conta da Young e conta sem acesso aos critérios. Nada é gravado, e a rota não existe no build de produção.
