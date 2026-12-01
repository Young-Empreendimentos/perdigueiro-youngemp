# Painel do proprietário

Pedido de Eduardo Tebaldi (01/12/2026): substituir a carta-proposta em texto e a planilha de fluxo de caixa, enviadas aos donos de glebas, por uma **página de proposta aberta por link com senha**. O cadastro fica dentro da proposta do Perdigueiro, vinculado a ela, e quem cadastra são os membros do Perdigueiro.

São duas peças:

- **Painel** (interno, rota `/propostas/:id/painel`): onde se parametriza a página. Só para propostas de parceria ou mistas; no máximo um por proposta. Abre pelo botão no detalhe da proposta.
- **Página do proprietário** (pública, endereço `/p/?<identificador>`): o que o dono da gleba vê, depois de digitar a senha. Não tem login. É um arquivo próprio, `p/index.html`, separado do app interno.

## Regras que não podem ser quebradas

1. **Nada de dado interno na página do proprietário, nem escondido.** Ela recebe só o `PacoteCliente`, montado campo a campo em `proposta/pacote.ts` (nunca copiar o objeto inteiro). Custo base de implantação, notas internas e a conferência de margem ficam só no painel.
2. **A página do proprietário não carrega o app interno.** `p/index.html` carrega só `cliente/entrada.tsx` (o `vite.config.ts` tem as duas páginas como entrada e tira o Cesium desta). Os arquivos em `cliente/`, `dados/abertura.ts`, `proposta/calculo.ts`, `proposta/tipos.ts`, `motor/`, `formato.ts` e `rotas.ts` **não podem importar** `@/integrations/supabase`, componentes do Perdigueiro, `proposta/padrao.ts` nem `proposta/interno.ts`. Depois do build, `npm run conferir:pagina-proprietario` confere isso, o peso do que o proprietário baixa e a prévia do link.
3. **O nome do sistema interno não aparece para o proprietário.** Título, descrição e imagem da prévia do link (WhatsApp e afins) estão em `p/index.html` e mostram a Young. O identificador vai depois do "?" porque o Perdigueiro é publicado no GitHub Pages: um endereço como `/p/<identificador>` não existe como arquivo e só abriria depois de passar pelo `404.html` (resposta de erro, sem prévia). Quem chegar assim é levado ao endereço certo pelo `src/main.tsx`. O endereço em si continua sendo o do Perdigueiro (`perdigueiro.youngempreendimentos.com.br/p/?…`).
4. **A senha é conferida no servidor.** O proprietário chama a Edge Function `proposta-abrir`, que chama `perdigueiro.proposta_painel_abrir` com a service role. Nada é liberado para `anon`. A senha não fica guardada (só o hash); aparece uma vez no painel. Cinco senhas erradas seguidas bloqueiam por 15 minutos.
5. **O cálculo de vendas e financiamento é o do motor de viabilidade** (`motor/`, copiado do sistema de Viabilidade de empreendimentos). Não reescrever a conta aqui: se o motor mudar lá, copiar de novo.
6. **As réguas do proprietário ficam entre o mínimo e o máximo definidos no painel.** O PDF é só um resumo, sem valor de compromisso, sempre com os valores de referência; a simulação do proprietário sai marcada como simulação.

## Pastas

| Pasta | O que tem |
|---|---|
| `motor/` | Motor de viabilidade (cópia). |
| `proposta/` | Tipos (`Proposta` = cadastro interno; `PacoteCliente` = o que o proprietário recebe), cálculo, montagem do pacote, padrões da carta-proposta, conferência interna de margem e os testes. |
| `cliente/` | A página do proprietário, com o estilo do guia de marca da Young (`cliente.css`, sem Tailwind). |
| `dados/abertura.ts` | Chamada da página pública à função `proposta-abrir`. |
| `dados/banco.ts` | Leitura e gravação do painel (tabelas `perdigueiro.proposta_painel*`). Só o app interno. |
| `origem.ts` | O que o painel aproveita da proposta, da gleba e da pesquisa de mercado. |
| `rotas.ts` | Endereços públicos e a senha. |
| `../../p/index.html` | O HTML da página do proprietário (título, descrição e imagem da prévia do link). |

A tela do painel está em `src/components/painel-proprietario/` e `src/pages/PainelProprietario.tsx`.

## Banco

Tabelas `perdigueiro.proposta_painel`, `proposta_painel_institucional`, `proposta_painel_publicacao` e `proposta_painel_abertura`, e as funções `proposta_painel_publicar`, `proposta_painel_situacao` e `proposta_painel_abrir`: ver `supabase/migrations/20261201000200_painel_do_proprietario.sql` (já aplicada). Acesso: membro ativo do Perdigueiro; qualquer membro cria, altera e publica.

## Ver sem login, com dados fictícios (só em desenvolvimento)

- `/dev/painel-proprietario`: o painel com a proposta de exemplo. Nada é gravado.
- `/p/?_exemplo`: a página do proprietário com a mesma proposta.

## Testes

`npm test`: conferência do cálculo contra a planilha de cenários enviada hoje aos proprietários (cenários realista e pessimista iguais mês a mês, ao centavo; o otimista da planilha é inconsistente no mês do lançamento) e contra a tabela de aderência da carta-proposta; produto, fases, velocidade de venda, termômetro de preço, pacote sem dado interno e leitura da proposta e da gleba.

## Pontos em aberto (com Eduardo)

- Fonte dos indicadores "+2.000 imóveis lançados" e "+6.500 em licenciamento".
- Tabela de classes de renda: as rendas por classe (ABEP 2022) foram lançadas de memória e precisam ser conferidas na fonte.
- Textos jurídicos (os da carta, levemente editados), fotos e o selo Great Place To Work oficial.
- O endereço do link ainda é o do Perdigueiro (`perdigueiro.youngempreendimentos.com.br/p/?…`). A prévia já mostra só a Young; tirar "perdigueiro" do endereço exige outro endereço apontando para a página (o GitHub Pages só aceita um domínio por repositório).
