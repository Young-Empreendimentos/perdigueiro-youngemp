# Site da proposta (proposta.youngempreendimentos.com.br)

Pedido de Eduardo em 02/12/2026: o link enviado ao dono da área não deve mostrar o nome do sistema interno.

O site principal da Young está no Wix, que não serve uma página nossa dentro do domínio dele, e o GitHub Pages aceita
um domínio por repositório. Por isso a proposta abre num subdomínio próprio, servido por outro repositório:
`Young-Empreendimentos/proposta`.

## Como funciona

- Esse repositório tem só a página fixa desta pasta (`index.html`, `404.html`, `robots.txt`, `CNAME`) e a pasta
  `marca/` (ícone e imagem da prévia do link), copiada de `public/marca/`.
- A página carrega `https://perdigueiro.youngempreendimentos.com.br/p/carregar.js`, um arquivo de nome fixo gerado
  no build deste repositório (`vite.config.ts`, `carregadorDaProposta`), que carrega as folhas de estilo e o
  programa da página do proprietário, com os nomes da vez.
- Assim o site da proposta acompanha cada publicação do sistema sem cópia, sem chave de acesso entre repositórios e
  sem tarefa agendada. O navegador guarda o `carregar.js` por 10 minutos.
- O endereço que o proprietário vê é `proposta.youngempreendimentos.com.br/?<código>`. O nome do sistema interno
  aparece só no endereço de onde o programa é baixado, que não fica à vista.

## Quando mexer aqui

Só se mudar o título, a descrição ou a imagem da prévia do link. Depois de alterar, copiar os arquivos desta pasta
para o repositório `Young-Empreendimentos/proposta` (ramo `main`).

## DNS

No KingHost: CNAME de `proposta` para `young-empreendimentos.github.io`.
