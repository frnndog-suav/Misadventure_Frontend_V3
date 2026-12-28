# 530 — E2E do REQ-306, do REQ-338 e do REQ-138 estáveis

2026-12-28 · T-371 · REQ-306, REQ-338, REQ-138 · spec v2.189 · contrato v1.171 · aguardando revisão

## Objetivo

Acabar com três e2e que falhavam às vezes (devlog 475, 528 e 529). As três causas estavam no teste, não no produto.

## Causas

- **REQ-306 e REQ-138:** o clique direito na zona chegava antes dos dados da carta. A zona ainda mostrava "…", sem arte, e sem a carta não há detalhe para abrir.
- **REQ-338:** as duas medições eram feitas em chamadas separadas, com a carta subindo na animação de entrada (cerca de 12 px). O vão entre o nome e os ícones é sempre o mesmo (4,11 px).

## Mudanças

- `tests/e2e/party/table.spec.ts`: os dois testes esperam o texto "Porto Cinzento" na zona antes do clique.
- `tests/e2e/party/combat-card.spec.ts`: o nome e os ícones são medidos no mesmo quadro, depois de os dois estarem visíveis. O limite (`-1` px) é o mesmo.

## Como verificar

`npx playwright test tests/e2e/party/table.spec.ts tests/e2e/party/combat-card.spec.ts -g "REQ-306: a carta ocupa|REQ-338|REQ-138" --repeat-each=30 --fully-parallel --workers=6`

## Problema encontrado, fora da tarefa

`tests/e2e/party/stage.spec.ts:21` (REQ-304, em 1280×720) falha às vezes: os equipamentos ocupam menos de 90% da lateral (409 px, mínimo de 419 px). Falhou 1 vez na área `party` e 2 em 60 repetições isoladas. Causa não investigada: pode ser do teste ou do produto (T-372).

## Checks

- Antes: os três testes, 30 repetições em cada tamanho com 6 workers, tiveram 24 falhas em 150.
- Depois: 150 de 150. Com 40 repetições, como pede a tarefa: 200 de 200.
- Com as cartas do catálogo atrasadas em 1,5 s (alteração temporária em `src/mocks/handlers.ts`), REQ-306 e REQ-138 passam 4 de 4; os testes antigos falham 4 de 4. As 40 repetições e o atraso foram conferidos depois do commit da tarefa.
- Com os ícones sobrepostos ao nome de propósito, o REQ-338 falha (-23,8 px).
- Guarda, `format:check`, `lint`, `typecheck` e `test:build`: sem erros.
- E2E da área `party`: 212 passaram e 1 falhou, a do REQ-304 acima.
- Unitários: nenhum afetado.

## Backend

Nenhuma dependência.

Commit sugerido: `test/t-371 stabilize req-306 req-338 and req-138 e2e`
