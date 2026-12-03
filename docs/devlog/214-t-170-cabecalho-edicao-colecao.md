# 214 — T-170 — Cabeçalho do Editor e edição compacta de coleção

- **Data** 2026-12-03 · **Spec** v1.68, REQ-174 · **Retomada** registro 213

## Implementação

- `EditorPage.tsx` usa o mesmo cabeçalho na mesa, nas abas e nos formulários. A troca de aba usa o roteador, que passa pela guarda de alterações quando ela está ativa. Os links contextuais continuam apontando para a coleção de origem.
- `CollectionPage.tsx` e `EditorPage.css` agrupam as ações e o retorno da coleção, aproximam o status e os problemas e colocam Identificador e Nome lado a lado quando há espaço. A Descrição ocupa a largura do formulário e as classes vêm abaixo. As ajudas de validação e exportação usam o `Popover` existente.
- `CollectionTools.test.tsx` cobre a guarda e a abertura das duas ajudas. Os e2e de coleções cobrem o empilhamento em tela estreita e o retorno de foco. Os testes de exportação selecionam o botão de ação pelo nome exato.

## Verificação

- Antes da implementação, os três casos unitários do REQ-174 falharam pela ausência do cabeçalho compartilhado e dos botões de ajuda. Os três passaram após a implementação.
- O Vitest passou nos 262 testes do Editor, distribuídos em 11 arquivos. O MSW registrou pedidos sem handler para `GET /catalog/cards/` em cenários do formulário de carta que passaram.
- O teste do link do Laboratório para o Editor passou isoladamente. A execução mais ampla de `LabPage.test.tsx` foi interrompida durante os cenários de configuração do jogo.
- O Chromium com MSW passou em 39 dos 40 cenários do Editor na primeira execução. O cenário de listagem de imagens expirou esperando dois itens e passou na repetição isolada. As duas instâncias de teste do Vite foram encerradas e a porta 5173 foi liberada.
- Typecheck, ESLint, Prettier e `git diff --check` passaram.

## Roteiro

- No Chromium, abra o Editor do Laboratório com MSW e edite a Coleção de Teste. Identificador e Nome aparecem lado a lado, Descrição abaixo e Classes depois do formulário. Com largura de 480 px, Identificador e Nome empilham.
- Abra os dois botões de ajuda. A validação explica que considera só cartas publicadas e a exportação explica como reaproveitar o JSON. Esc fecha a ajuda e retorna o foco. As ações propriamente ditas exibem o resultado da validação e baixam `fixture.json`.
- Como caso de borda, altere Nome e escolha Imagens. A guarda pede confirmação. Continuar editando mantém o valor digitado e Descartar abre a aba Imagens.
