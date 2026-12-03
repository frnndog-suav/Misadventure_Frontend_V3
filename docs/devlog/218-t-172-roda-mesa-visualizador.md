# 218 — T-172 — Roda da mesa e visualizador

- **Data** 2026-12-03 · **FEAT-37** · **Spec** REQ-176

## Implementação

- `CardTable.tsx` usa o alvo da roda para escolher a ação. No fundo, aplica os passos e limites de zoom existentes com âncora no ponteiro. Em uma carta, encaminha seu identificador e o deslocamento ao visualizador. O listener cancela a ação padrão do navegador nos dois casos.
- `CardsSection.tsx` resolve a carta da lista atual. `CollectionsSection.tsx` exibe a carta antes de rolar o painel no mesmo gesto e atualiza a ajuda da mesa. `CardViewer.tsx` remove o link de edição da carta. A edição pelo menu da mesa e a ampliação pelo visualizador continuam disponíveis.

## Verificação

- `CardTable.test.tsx`, `CardViewer.test.tsx` e `CollectionsSection.test.tsx` cobrem o REQ-176. Antes da implementação, os testes acusaram falta de zoom sem Ctrl, encaminhamento sem a carta sob o ponteiro, link de edição presente e gestos antigos na ajuda. Os 264 testes do Editor passaram em 11 arquivos após a implementação.
- No Chromium com MSW, a roda no fundo alterou o zoom de 100% para 90% com uma carta fixada. Com a primeira carta ainda fixada, o primeiro evento de roda na segunda carta trocou e rolou o painel no mesmo gesto, inclusive sem movimento prévio do ponteiro. Com a roda do mouse sobre a segunda carta, a página e a mesa mantiveram a rolagem e o zoom ficou em 90%.
- `card-table.spec.ts` verifica a âncora do zoom e o arranjo persistido após pan. A primeira execução acertou uma carta no ponto usado anteriormente como fundo. O teste passou após identificar um ponto livre na mesa transformada.
- `card-viewer.spec.ts` confirmou o retorno à carta fixada ao sair de outra, a ausência do link e a edição por duplo clique. `card-enlarge.spec.ts` confirmou a edição pelo menu e a ampliação por mouse e teclado.
- `npm.cmd run typecheck` e `npm.cmd run lint` passaram.
- Os 40 cenários do Editor passaram no Chromium com MSW em `npm.cmd run test:e2e -- tests/e2e/editor --workers=1`. A falha inicial do REQ-169 na execução com dois workers não se repetiu na verificação focada nem na execução completa com um worker. A causa da falha de filtros não foi confirmada.
- Prettier nos arquivos de código alterados e `git diff --check` passaram. As instâncias do Vite da verificação foram encerradas e a porta 5173 ficou livre.
