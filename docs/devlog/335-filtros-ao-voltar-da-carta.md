# REQ-169 — Filtros mantidos ao voltar da carta

- Data 2026-12-14
- Horas da sessão 0.75 (dia inteiro, registro automático)

## Objetivo

Corrigir um bug relatado pelo autor: com um filtro ativo na mesa (ex.: Tipo "Evento aleatório"), abrir uma carta e voltar à aba "Coleções" perdia o filtro. As cartas já organizadas em grade continuavam no lugar (posições guardadas por coleção, REQ-166), mas as cartas fora do filtro reapareciam. O REQ-169 diz: "Os filtros valem até trocar de coleção ou recarregar a página". Por isso, nenhuma mudança na spec.

## Causa

`useCardFilters` guardava o estado em `useState` dentro de `CollectionsSection`. Abrir uma carta troca a rota para `/lab/editor/colecoes/:id/cartas/:cardId`, o componente desmonta e o estado é descartado. Na volta, a consulta saía sem filtros.

## Decisão

Guardar o último estado dos filtros numa variável de módulo em `src/lab/editor/useCardFilters.ts`, junto com o id da coleção. O hook passa a receber `collectionId` e só restaura o estado se for a mesma coleção. Assim:

- abrir uma carta e voltar mantém os filtros (SPA, o módulo continua carregado);
- recarregar a página zera (o módulo é recarregado);
- trocar de coleção zera (`choose()` já chamava `clear()` e o id guardado não bate).

Alternativas descartadas: `sessionStorage` sobreviveria ao recarregar, contra o REQ-169. Pôr os filtros na URL mudaria o contrato das rotas do editor sem necessidade.

## Arquivos

- `src/lab/editor/useCardFilters.ts`: estado `kept` de módulo, `useCardFilters(collectionId)`.
- `src/lab/editor/CollectionsSection.tsx`: chama `useCardFilters(selectedId)`.
- `src/lab/editor/EditorPage.test.tsx`: teste "REQ-169: abrir uma carta e voltar mantém os filtros".

## Checks

```
npx vitest run src/lab/editor
npm run typecheck
npx eslint src/lab/editor/useCardFilters.ts src/lab/editor/CollectionsSection.tsx src/lab/editor/EditorPage.test.tsx
npx prettier --write src/lab/editor/useCardFilters.ts src/lab/editor/EditorPage.test.tsx src/lab/editor/CollectionsSection.tsx
```

- Vitest em `src/lab/editor`: 419 passaram, 6 falharam. As 6 falhas estão em `AssetsSection.test.tsx` (REQ-156) e já falhavam sem esta mudança (conferido com `git stash`). Ficam pendentes. Revisão em 2026-12-15: a suíte de `src/lab/editor` passa inteira (426 de 426), porque as falhas foram corrigidas na 337.
- typecheck, ESLint e Prettier: limpos.

## Problemas

- Rodado pelo Git Bash (`/d/Github/...`), o Vitest falha em todos os arquivos com "Vitest failed to find the current suite" no `vitest.setup.ts`. Pelo PowerShell roda normalmente. Use o PowerShell para os testes.

## Como verificar

1. `npm run dev` e abra `/lab/editor`, escolha uma coleção.
2. Em "Filtros", escolha "Evento aleatório". O botão mostra "Filtros (1)" e só os eventos aparecem.
3. Dê duplo clique numa carta e volte à coleção. O botão continua "Filtros (1)" e só os eventos aparecem.
4. Troque de coleção ou recarregue a página: os filtros voltam ao padrão.

## Backend

Nenhuma dependência.

## Commit sugerido

`fix/keep card filters when returning from card page`
