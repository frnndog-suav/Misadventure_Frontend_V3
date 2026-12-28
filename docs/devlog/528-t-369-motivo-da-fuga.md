# 528 — Motivo da fuga indisponível em pt-BR

2026-12-28 · T-369 · REQ-346 · D-185 · spec v2.186 · contrato v1.171 · aguardando revisão

## Objetivo

Tirar da arena o código cru "Fuga indisponível: escapeForbidden" (devlog 527). A mesma sessão planejou a T-370, sobre os nomes dos campos do Editor (spec v2.185).

## Decisões

Estão na D-185. `escapeForbidden` tem texto neutro, porque o contrato usa o mesmo código para "Sem fuga" e para Pico zero. Motivo desconhecido mostra só "Fuga indisponível.", porque o contrato define `unavailableReason` como texto livre.

## Mudanças

- `src/features/party/CombatArena.tsx`: `escapeUnavailableText` troca o código pelo texto.
- `src/mocks/dimensionCompletionFixtures.ts`: o chefe final sem fuga usa `escapeForbidden`. O valor antigo, `noEscape`, não é um motivo do contrato; `src/api/dimensionCompletion.test.ts` acompanha.
- `src/features/party/CombatArena.test.tsx`: cinco testes do REQ-346. A função `playing` saiu do bloco do REQ-341 para servir aos dois.
- `tests/e2e/party/arena.spec.ts`: um teste com o chefe final em 1280×720.

## Como verificar

`npm run dev`, abrir `/grupo/party-chefe-final`, clicar na zona atual, "Concluir dimensão (1 PA)" e "Pular". O rodapé da arena mostra "Fuga indisponível: não é possível fugir deste combate agora.".

`VITE_USE_MOCKS=true npx playwright test tests/e2e/party/arena.spec.ts -g REQ-346`

## Problema encontrado, fora da tarefa

`tests/e2e/party/table.spec.ts:390` (REQ-306, em 2560×1440) falha às vezes: o clique direito na zona atual não abre o detalhe da carta. Falhou 2 de 24 com a mudança e 2 de 36 com a arena e a fixture do último commit, portanto é anterior à T-369. Causa não investigada: pode ser do teste ou do produto.

## Checks

- Guarda, `format:check`, `lint`, `typecheck` e `test:build`: sem erros.
- Unitários afetados: 1772 passaram, em 54 arquivos.
- E2E, suíte inteira (`--fully-parallel --workers=5`): 441 passaram e 1 falhou, a do REQ-306 acima.

## Backend

Nenhuma dependência. Não foi repetido contra a API real.

Commit sugerido: `fix/t-369 show flee unavailable reason in portuguese`
