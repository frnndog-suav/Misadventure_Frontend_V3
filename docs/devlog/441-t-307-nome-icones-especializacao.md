# 441 — T-307 — Nome embaixo dos ícones da especialização

2026-12-21 · FEAT-39 · REQ-289 (1º critério) · concluída

## Objetivo

Nas linhas "Reforça:" e "Adiciona:" de cada especialização (etapa Classe do Novo jogo), cada ícone de atributo ganha o nome embaixo, como em "Atributos principais".

## Decisões

- O nome fica em `aria-hidden` (o ícone já tem nome acessível); o grupo mantém `role="group"` e o rótulo.
- O nome vem de `termCatalog`, sem texto novo.

## Arquivos

- `src/features/party/NewGameClass.tsx`: `SpecializationAttributes` envolve cada ícone num `.new-game__icon-named`.
- `src/features/party/NewGame.css`: regra `.new-game__icon-named` (grid, centralizado).
- `src/features/party/NewGame.test.tsx`: teste REQ-289.
- `tests/e2e/party/new-game.spec.ts`: confere "Resistência" visível no grupo "Reforça".

## Como verificar

`npx vitest run src/features/party` e `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/new-game.spec.ts` (de `D:\`). Na tela: `npm run dev` com MSW, `/novo`, etapa Classe, Guerreiro.

## Checks

Vitest party 537 ok, typecheck, lint e e2e (9) ok.

## Backend

Não depende. T-308 segue bloqueada até o backend entregar o conteúdo.

Commit sugerido: `feat/t-307 attribute names under specialization icons`
