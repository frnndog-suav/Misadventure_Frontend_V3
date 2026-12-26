# 487 — Overlay de início da vez

2026-12-26 · T-342 · SPEC 2.157 → 2.158 · status: concluída

## Objetivo

REQ-320: avisar na tela quando a vez de um membro começa, em grupos com dois ou mais.

## Decisões

Na D-178.

## Passos

1. Testes primeiro (`TurnOverlay.test.tsx` e e2e `turn-overlay.spec.ts`); falharam sem o componente.
2. Componente `TurnOverlay`, ligado à tela da sessão e ao passo `turnStarted` da apresentação dos ajudantes; "Criar grupo" marca o grupo novo na navegação.

## Arquivos

Em `src/features/party/`: `TurnOverlay.tsx`, `TurnOverlay.css`, `TurnOverlay.test.tsx` e `memberLabels.ts` (novos; a inicial da classe saiu de `PartySession.tsx`), `PartySession.tsx`, `HelperPresentation.tsx`, `NewGame.tsx` e `PartySession.test.tsx`. Em `tests/e2e/party/`: `turn-overlay.spec.ts` (novo) e `new-game.spec.ts`.

## Como verificar

Com `VITE_USE_MOCKS=true`, abrir `/grupo/fixture.party-with-1-helpers` e clicar "Encerrar a vez".

## Problemas

- Três buscas de `PartySession.test.tsx` por "Rodada n" passaram a achar também o overlay. Foram restritas à rodada do cabeçalho; o que verificam não mudou.
- Um e2e de `table.spec.ts` (REQ-306, detalhe da carta) falhou numa rodada e passou na repetição.
- `npm run format:check` acusa `src/lab/editor/CardPreview.tsx`, que já estava assim e não foi alterado.
- O servidor de e2e registra aviso de chave repetida (`fixture.gray-harbor`); não foi investigado.

## Checks

Lint, tipos, guarda de `src/` e build passaram. Unitários afetados: 613 passaram. E2E de `party`: 182 de 183 na última rodada completa, e o restante passou na repetição.

## Backend

Não depende do contrato.

## Commit sugerido

`feat/t-342 turn start overlay`
