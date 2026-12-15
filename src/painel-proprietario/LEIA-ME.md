# Painel do proprietário

Pedido de Eduardo Tebaldi (01/12/2026): substituir a carta-proposta em texto e a planilha de fluxo de caixa, enviadas aos donos de glebas, por uma **página de proposta aberta por link com senha**. O cadastro fica dentro da proposta do Perdigueiro, vinculado a ela, e quem cadastra são os membros do Perdigueiro.

São três peças:

- **Painel** (interno, rota `/propostas/:id/painel`): onde se parametriza a página. Só para propostas de parceria ou mistas; no máximo um por proposta. Abre pelo botão no detalhe da proposta.
- **Padrão do painel** (interno, rota `/propostas/painel-padrao`, só administradores alteram): os textos da página, as seções exibidas numa proposta nova e o conteúdo de "Quem somos" (com fotos aéreas dos empreendimentos e a imagem do selo).
- **Página do proprietário** (pública, endereço `/p/?<identificador>`): o que o dono da gleba vê, depois de digitar a senha. Não tem login. É um arquivo próprio, `p/index.html`, separado do app interno.

## Regras que não podem ser quebradas

1. **Nada de dado interno na página do proprietário, nem escondido.** Ela recebe só o `PacoteCliente`, montado campo a campo em `proposta/pacote.ts` (nunca copiar o objeto inteiro). Custo base de implantação, notas internas e a conferência de margem ficam só no painel.
2. **A página do proprietário não carrega o app interno.** `p/index.html` carrega só `cliente/entrada.tsx` (o `vite.config.ts` tem as duas páginas como entrada e tira o Cesium desta). Os arquivos em `cliente/`, `dados/abertura.ts`, `proposta/calculo.ts`, `proposta/tipos.ts`, `motor/`, `formato.ts` e `rotas.ts` **não podem importar** `@/integrations/supabase`, componentes do Perdigueiro, `proposta/padrao.ts` nem `proposta/interno.ts`. Depois do build, `npm run conferir:pagina-proprietario` confere isso, o peso do que o proprietário baixa e a prévia do link.
3. **O nome do sistema interno não aparece para o proprietário.** Título, descrição e imagem da prévia do link (WhatsApp e afins) estão em `p/index.html` e mostram a Young. O identificador vai depois do "?" porque o Perdigueiro é publicado no GitHub Pages: um endereço como `/p/<identificador>` não existe como arquivo e só abriria depois de passar pelo `404.html` (resposta de erro, sem prévia). Quem chegar assim é levado ao endereço certo pelo `src/main.tsx`. O endereço em si continua sendo o do Perdigueiro (`perdigueiro.youngempreendimentos.com.br/p/?…`).
4. **A senha é conferida no servidor.** O proprietário chama a Edge Function `proposta-abrir`, que chama `perdigueiro.proposta_painel_abrir` com a service role. Nada é liberado para `anon`. A senha não fica guardada (só o hash); aparece uma vez no painel. Cinco senhas erradas seguidas bloqueiam por 15 minutos.
5. **O cálculo de vendas e financiamento é o do motor de viabilidade** (`motor/`, copiado do sistema de Viabilidade de empreendimentos). Não reescrever a conta aqui: se o motor mudar lá, copiar de novo com `npm run conferir:motor -- --atualizar` (sem `--atualizar`, só compara com o `main` de `Young-Empreendimentos/viabilidade-empreendimentos`). A pasta `motor/` é usada também pela viabilidade na gleba (`src/viabilidade/LEIA-ME.md`); `motor/ORIGEM.json` guarda o commit e a impressão digital de cada arquivo copiado, e `motor/copia.test.ts` acusa no `npm test` qualquer alteração feita só aqui.
6. **As réguas do proprietário ficam entre o mínimo e o máximo definidos no painel.** O PDF é só um resumo, sem valor de compromisso, sempre com os valores de referência; a simulação do proprietário sai marcada como simulação.
7. **Publicar fecha o painel.** Com o link na mão do proprietário, os parâmetros, as seções e os textos não mudam mais: a tela trava e o banco recusa a gravação (`proposta_painel.fechado_em`). Proposta diferente = outra proposta do Perdigueiro para a mesma gleba, com painel próprio (a tela oferece copiar os parâmetros do painel anterior): sai com outro nome e outro código, que aparecem na capa. Só administrador reabre ou exclui um painel fechado. Com o painel fechado ainda dá para trocar a senha e tirar a página do ar.
8. **Bloco oculto não é enviado.** O que está oculto na proposta não entra no `PacoteCliente` (não basta esconder na tela). A exceção é a prévia em modo de edição, dentro do painel, que recebe tudo para o bloco poder ser mostrado de novo com um clique.

## Decisões de Eduardo em 01/12/2026 (segundo lote)

- A régua de preço é o **valor por m² de lote**: o valor do lote é tamanho × valor por m², então lote maior custa mais.
- Juros dos financiamentos sempre em **taxa efetiva** (12% ao ano = 0,949% ao mês). A opção "dividida por 12" saiu.
- Deduções com **regime tributário**: lucro presumido (composição da carta, 6,73%) ou RET (alíquota única, padrão 4%). O proprietário vê o regime escolhido.
- **Qualquer seção ou bloco pode ser ocultado**, por proposta (aba "Seções e textos" ou direto na prévia) e por padrão (tela do padrão). A lista está em `proposta/blocos.ts`.
- **Todos os textos podem ser alterados**: no padrão (todas as propostas) e em cada proposta, clicando no texto na prévia. A lista, com os textos do sistema, está em `proposta/textos.ts`; textos aceitam variáveis entre chaves (`{permuta}`, `{cidade}`…). Vale o da proposta, depois o do padrão, depois o do sistema.
- Quem assina começa sendo **quem cadastrou a proposta** no Perdigueiro.
- Painel gravado no formato antigo é convertido ao ser lido (`proposta/normalizar.ts`).

## Permuta financeira em detalhe (pedido de Eduardo em 01/12/2026, terceiro lote)

- A página abre no cenário **realista**.
- **Premissas dos cenários**: uma frase com o essencial do cenário escolhido e, recolhida, a tabela dos três cenários lado a lado (lançamento, prazo, à vista, financiamentos, total a receber e último repasse). Bloco `fluxo.premissas`.
- **Planilha do fluxo**, por ano ou mês a mês: lotes vendidos, receita total, impostos, comissão, taxa de administração, receita líquida, participação e distribuição (com a acumulada). Bloco `fluxo.deducoes`; componente `cliente/PlanilhaFluxo.tsx`. As linhas saem de `fluxoFinanceira` (`linhas`) e fecham mês a mês com o motor: receita líquida × participação = o que o proprietário recebe (teste em `calculo.test.ts`).

## Textos e deduções (pedidos de Eduardo em 01/12/2026, quarto lote)

- **Todo texto da página é editável**: títulos, frases, rótulos de números, linhas de tabela, legendas e botões estão em `proposta/textos.ts` (277 textos). No padrão (tela "Padrão do painel") e em cada proposta (aba "Seções e textos", lista por seção, ou clicando no texto na prévia). Texto com valor da proposta usa variável entre chaves. Ficam de fora: a tela da senha, o resumo em PDF (menos a ressalva da intermediação, que repete o texto da página), os nomes dos tributos e o que vem do cadastro (nomes de etapas, de fases, de empreendimentos).
- Texto solto no código da página não entra mais: usar `<T k="…">` (editável com clique na prévia) ou `useTexto()` (rótulo de botão, régua ou atributo). Um teste confere que toda chave usada existe no cadastro.
- **Outras deduções** (`deducoes.outras`): lista livre, cada uma com nome, percentual e base (valor da venda, no mês da venda, ou recebido, mês a mês). Entram antes da taxa de administração. O padrão traz **Marketing, 3% sobre o VGV**; painel gravado sem a lista ganha esse padrão ao ser lido. Aparecem nas condições e na planilha do fluxo.
- Na planilha, as linhas se chamam "Participação" e "(=) Distribuição".
- **Dedução sem percentual** (pedido de Eduardo em 02/12/2026): na lista de outras deduções, marcar "Sem %" grava `pct: null`. A dedução consta nas condições ("a apurar", com nota) e no rodapé da planilha, e **não desconta nada nas projeções**. Serve para o que é incerto, como o IPTU dos lotes em estoque.

## Intermediação do negócio (pedido de Eduardo em 15/12/2026)

- A proposta traz a ressalva de que **a comissão de intermediação do negócio é por conta do proprietário do terreno**. É a comissão de quem aproximou as partes (corretor ou imobiliária da área); não é a comissão de venda dos lotes, que é uma dedução da permuta financeira.
- Bloco próprio `condicoes.intermediacao`, na seção Condições, logo depois das deduções: vale para as duas permutas, por isso não fica dentro de "Deduções na permuta financeira". Pode ser ocultado por proposta (negócio sem intermediário) e o texto pode ser alterado no padrão ou na proposta (`condicoes.intermediacao.titulo` e `.texto`).
- O resumo em PDF repete a ressalva, com o mesmo texto da página.
- **Só aparece em página publicada a partir desta mudança.** O pacote novo leva a marca `intermediacao`; pacote publicado antes não tem a marca e a página não mostra o bloco (regra 7: o que está com o proprietário não muda). Para a ressalva entrar numa proposta já publicada, um administrador reabre o painel e publica de novo. Até lá, a prévia do painel mostra o bloco e a página no ar não.

## Mapa dos empreendimentos (pedido de Eduardo em 02/12/2026)

- Na tela "Padrão do painel", cada empreendimento tem o **link do Google Maps**. Ao colar, as coordenadas são lidas do link (`proposta/mapa-link.ts`) e gravadas no padrão (`lat`, `lng`); também dá para digitar latitude e longitude.
- Link curto (`maps.app.goo.gl`) não traz coordenadas: é aberto pela Edge Function `mapa-link` (só usuário logado; só segue endereços do Google Maps), que devolve o endereço completo.
- O proprietário vê "Ver no mapa" em cada empreendimento e, no bloco `quem-somos.mapa`, um mapa do Rio Grande do Sul com um ponto por empreendimento localizado (`cliente/MapaEmpreendimentos.tsx`). A página não consulta o Google: usa as coordenadas já gravadas.
- Só vai para o proprietário link do Google Maps em https; com o bloco do mapa oculto, as coordenadas não vão.

## Distratos (opcional; pedido de Eduardo em 01/12/2026)

**Desligados por padrão**: não entram no cálculo, não vão no pacote e o proprietário não vê nada. Ligam-se na aba Cenários do painel (`distratos.ativo`). Ligados:

- Cada cenário tem a sua **razão de venda** (contratos assinados ÷ lotes; 1,30 = 30% a mais de contratos que lotes). De cada venda, a fração 1 − 1/razão é desfeita.
- O ritmo de venda do cenário passa a ser de vendas brutas: o lote desfeito volta ao estoque e é vendido de novo, então vender tudo leva mais tempo (`vendasComDistratos`).
- Contrato desfeito: o comprador paga uma parte do lote até o distrato; no distrato devolve-se o que não é retido e pagam-se os custos (tabelionato, registro, leiloeiro). Da comissão dessa venda só se paga uma parte (`comissaoPagaPct`): a já paga não é estornada e a restante é cancelada.
- O motor de viabilidade calcula os contratos que ficam (vendas mês a mês); os desfeitos entram por cima, em `fluxoFinanceira`. O motor não foi alterado. Se a viabilidade ganhar distratos no motor, trocar esta camada pela dele.
- O proprietário vê a premissa na tabela de cenários e as linhas "lotes distratados", "devoluções de distratos" e "custos de distratos" na planilha.
- Números sugeridos (`DISTRATOS_PADRAO`, `RAZAO_DE_VENDA_PADRAO`): do histórico do Sienge medido em 01/12/2026 (contratos, parcelas, contas pagas e comissões), anotado em `proposta/padrao.ts`: recebido de 10% do lote, retenção de 90%, 30% da comissão paga na venda desfeita. O custo de 3,5% do lote é de Eduardo (ITBI de 2% mais emolumentos e leilão). Regras confirmadas por ele em 01/12/2026: a comissão não é estornada no distrato; o proprietário recebe sobre a receita líquida das devoluções; a revenda paga comissão normalmente.

## Trazer premissas da viabilidade (aprovado por Eduardo em 03/12/2026)

Na aba Negócio, o bloco "Viabilidade da gleba" lista as viabilidades da gleba da proposta (`perdigueiro.viabilidade`) e traz as premissas de uma delas para o painel: área, aproveitamento, lote, valor por m², permuta, comissão, taxa de administração, impostos, cenários de venda e custo base. É uma cópia do momento do clique: depois, tudo continua editável no painel, e mexer no painel não altera a viabilidade. Antes de copiar, a tela mostra o que vem, o que não vem e o que vem aproximado. Regras em `src/viabilidade/painel.ts`; componente `TrazerDaViabilidade.tsx`. Proposta sem gleba não mostra viabilidade nenhuma.

## Endereço da proposta (pedido de Eduardo em 02/12/2026)

O link do proprietário não deve mostrar o nome do sistema interno. A proposta abre em `proposta.youngempreendimentos.com.br`, servido pelo repositório `Young-Empreendimentos/proposta`, que tem só uma página fixa; o programa é carregado daqui, por `p/carregar.js` (gerado no build). Explicação e manutenção em `proposta-site/LEIA-ME.md`. O painel gera o link no endereço novo (`rotas.ts`, `linkDoProprietario`); quem abrir o endereço antigo (`/p/?…`) é levado ao novo. A prévia do painel continua usando a página de dentro do sistema.

## Pastas

| Pasta | O que tem |
|---|---|
| `motor/` | Motor de viabilidade (cópia), com os critérios de investimento, os testes do motor, o caso de referência e o registro de origem (`ORIGEM.json`). |
| `proposta/` | Tipos (`Proposta` = cadastro interno; `PacoteCliente` = o que o proprietário recebe), cálculo, montagem do pacote, blocos que podem ser ocultados, textos que podem ser alterados, padrões da carta-proposta, conversão de formato antigo, conferência interna de margem e os testes. |
| `cliente/` | A página do proprietário, com o estilo do guia de marca da Young (`cliente.css`, sem Tailwind). `edicao.tsx` traz o texto editável e o bloco que liga e desliga, usados pela prévia do painel. |
| `dados/abertura.ts` | Chamada da página pública à função `proposta-abrir`. |
| `dados/banco.ts` | Leitura e gravação do painel (tabelas `perdigueiro.proposta_painel*`). Só o app interno. |
| `origem.ts` | O que o painel aproveita da proposta, da gleba e da pesquisa de mercado. |
| `rotas.ts` | Endereços públicos e a senha. |
| `../../p/index.html` | O HTML da página do proprietário (título, descrição e imagem da prévia do link). |

A tela do painel está em `src/components/painel-proprietario/` e `src/pages/PainelProprietario.tsx`; a do padrão, em `PadraoEditor.tsx` e `src/pages/PainelPadrao.tsx`. A prévia (`Moldura.tsx`) é a própria página do proprietário numa moldura: recebe o pacote por mensagem e, no modo de edição, devolve por mensagem cada bloco ocultado e cada texto alterado.

## Banco

Tabelas `perdigueiro.proposta_painel`, `proposta_painel_institucional`, `proposta_painel_publicacao` e `proposta_painel_abertura`, e as funções `proposta_painel_publicar`, `proposta_painel_situacao` e `proposta_painel_abrir`: ver `supabase/migrations/20261201000200_painel_do_proprietario.sql` (já aplicada). Acesso: membro ativo do Perdigueiro; qualquer membro cria, altera e publica.

Segundo lote, em `supabase/migrations/20261201000300_painel_do_proprietario_trava_padrao_comentario.sql`: trava do painel (`fechado_em`, `fechado_por`, gatilho que recusa alteração de painel fechado, função `proposta_painel_reabrir` só para administrador), padrão gravado só por administrador, coluna `propostas.comentario` (até 280 caracteres) e o balde público de imagens `proposta-painel` (só administrador envia). Nada para `anon`.

## Ver sem login, com dados fictícios (só em desenvolvimento)

- `/dev/painel-proprietario`: o painel com a proposta de exemplo. Nada é gravado.
- `/dev/painel-padrao`: o editor do padrão. Nada é gravado (o envio de imagem precisa de login de administrador).
- `/p/?_exemplo`: a página do proprietário com a mesma proposta.
- `/dev/viabilidade`: o editor da viabilidade e o bloco "Viabilidade da gleba" do painel.

## Testes

`npm test`: conferência do cálculo contra a planilha de cenários enviada hoje aos proprietários (cenários realista e pessimista iguais mês a mês, ao centavo; o otimista da planilha é inconsistente no mês do lançamento) e contra a tabela de aderência da carta-proposta; produto, fases, velocidade de venda, termômetro de preço, pacote sem dado interno (e sem o dado dos blocos ocultos), RET, seções e textos, conversão do formato antigo, cópia de painel entre propostas e leitura da proposta e da gleba.

## Pontos em aberto (com Eduardo)

- Fonte dos indicadores "+2.000 imóveis lançados" e "+6.500 em licenciamento".
- Tabela de classes de renda: as rendas por classe (ABEP 2022) foram lançadas de memória e precisam ser conferidas na fonte.
- Textos jurídicos (os da carta, levemente editados): agora podem ser ajustados na tela do padrão.
- Fotos aéreas dos empreendimentos e a imagem oficial do selo Great Place To Work: um administrador envia na tela do padrão. Sem a imagem, o selo aparece só como quadro de texto.
- O endereço do link ainda é o do Perdigueiro (`perdigueiro.youngempreendimentos.com.br/p/?…`). A prévia já mostra só a Young; tirar "perdigueiro" do endereço exige outro endereço apontando para a página (o GitHub Pages só aceita um domínio por repositório).
