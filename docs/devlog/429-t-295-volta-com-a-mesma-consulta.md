# 429 — T-295 — Volta a `/` com a mesma consulta

- **Data:** 2026-12-21
- **Tarefa:** T-295 (REQ-283, último critério; D-156)
- **Estado:** concluída, aguardando revisão do autor

## Objetivo

Depois de abrir um grupo pelo "Continuar" da tabela "Seus jogos", voltar a `/` com a mesma query (filtros, ordem, página e tamanho), junto com a mensagem da área de status.

## Decisões

- A query vai no `state` da navegação (`homeSearch`), não numa query própria de `/grupo` (que poluiria a URL da partida). Só vale se começar com `?`.
- Sem `state` (link direto, recarga em `/grupo`), a volta é a `/` sem query.

## Arquivos

- `src/features/home/homeReturn.ts` (+ `.test.ts`): `homeReturnState` e `homeReturnTo`.
- `src/features/home/SavedGames.tsx`: o "Continuar" passa `homeReturnState(location.search)`.
- `src/features/party/PartySession.tsx`: "Encerrar sessão", "Voltar ao início" e o "Continuar" do save congelado usam `homeReturnTo`.
- `tests/e2e/party/party-session.spec.ts`: e2e do REQ-283.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/?sort=name&order=asc` → "Continuar" em "Os Teimosos" → Menu → "Encerrar sessão" → URL `/?sort=name&order=asc`, "Grupo" crescente, status "Sessão encerrada.".

## Checks

format, typecheck, lint, client-guard, 547 unitários afetados, 68 e2e (party e app), `test:build`: verdes.

## Backend

Sem dependência nova. A validação do aditivo segue na T-296.

## Commit sugerido

`feat/t-295 returns home with the same saves query`
