# 430 — T-296 — Validação dos saves paginados contra o backend real

- **Data:** 2026-12-21
- **Tarefa:** T-296 (aditivo FEAT-05; REQ-281 a REQ-283; D-156)
- **Estado:** concluída, aguardando revisão do autor

## Objetivo

Rodar os 14 cenários do aditivo FEAT-05 (saves paginados, filtrados e ordenados) contra o backend real e marcar o aditivo `validado`.

## Passos

1. Copiado o `docs/CONTRATO.md` v1.119 do backend (aditivo `implementado (BE)`, regra nova: `savedFrom`/`savedTo` exigem data, hora e fuso).
2. A primeira tentativa achou o backend fora do ar (`curl` exit 7). Foi dado um Aviso de backend. O autor subiu o backend em `http://localhost:3333`, com o banco limpo `misadventures_t296` e o laboratório ligado.
3. Um script Node no scratchpad (fora do repositório) fez, com `fetch`:
   - criou A "Os Teimosos"/Lia, B "Ávidos"/João e C "os errantes"/Bia, todos `warrior`, com cerca de 1,1 s entre eles;
   - abriu a sessão de B (`POST /parties/<B>/session` → 200 `inSession`);
   - rodou os 14 cenários da seção e mais 2 extras: `?savedFrom=2026-12-01` → 400 `invalidDate`; `?status=idle&status=frozen` → 400 `invalidValue`.
   - Comando: `node <scratchpad>\t296.mjs`.
4. Conferido que `src/features/home/SavedGames.tsx` envia `savedFrom`/`savedTo` com `toISOString()` (fuso `Z`), como exige a v1.119.

## Resultado

16/16 passaram. Destaques:

- sem query, ordem B, C, A, conferida contra os `savedAt` devolvidos;
- `sort=name` dá B, C, A;
- `sort=status` dá B, C, A;
- `createdAt asc` dá A, B, C;
- `savedFrom` igual ao `createdAt` de C dá B e C; `savedTo` igual a ele dá só A;
- os 3 erros vêm com `"Filtro de jogos inválido."` e os `fields` exatos.

As telas não foram conferidas no navegador contra o backend real. A validação foi feita só por HTTP.

## Arquivos

- `docs/CONTRATO.md` v1.120: aditivo `validado`, com a linha no histórico.
- `docs/ROADMAP.md` v1.83.
- `docs/SPEC-FRONTEND.md` v2.94: T-296 marcada `[x]`.

## Como verificar

Com o backend no ar e o banco limpo: `curl "http://localhost:3333/parties?sort=name"` e os demais cenários da seção do contrato. Na tela: `npm run dev` sem `VITE_USE_MOCKS`, `VITE_API_URL=http://localhost:3333` e a tabela "Seus jogos" com filtros, ordem e páginas.

## Backend

Dependeu do backend (`implementado (BE)` na v1.119). Houve um Aviso de backend para subir o servidor. Nada fica pendente com o backend.

## Commit sugerido

`docs/t-296 paginated saves validated against real backend`
