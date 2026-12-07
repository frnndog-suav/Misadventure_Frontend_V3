# 282 — T-195 — Fundação da revisão do autor

- **Data** 2026-12-07 · **Spec** v1.84, REQ-199 a REQ-202, REQ-215, D-85 a D-89, D-91 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Base reutilizável das tarefas T-196 a T-211: libs aprovadas, imagens no lugar da D-89 e os componentes da D-87.

## Decisões

- O autor mandou seguir a ordem da fila: a T-209 foi pedida, mas T-195 a T-208 estavam abertas; começou-se pela T-195.
- Detalhes de projeto em D-91 (`ModifierIcon` reaproveita `termCatalog`; `EditableList` genérica; `StepperModal` sem trava de avanço).

## Passos

1. `npm install @react-spring/web @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`.
2. Cópia de `FIXES/` para `src/assets/backgrounds/{new-game,map-default}.jpg`, `src/assets/modifiers/{frame,attack,defense,accuracy,evasion,celerity,piercing,reflection}.webp` e `assets-src/avatars/*.webp` (12).
3. Testes primeiro (falharam por falta dos módulos), depois os componentes.
4. `moveItem` em arquivo próprio (regra `react-refresh/only-export-components`); `src/testSetup.ts` (animações imediatas e `matchMedia`), ligado em `vitest.config.ts`.

## Arquivos

`src/ui/{HelpBadge,GlassPanel,OptionExplanation,ModifierIcon,StepperModal,EditableList}.tsx`, `src/ui/moveItem.ts`, `src/ui/kit.css`, seus `.test.tsx`, `src/testSetup.ts`, `vitest.config.ts`, `package.json`.

## Verificação

- `npm test`: 77 arquivos, 1573 testes passaram. `typecheck`, `lint`, `client-guard --all` e `test:build` passaram.
- `format:check` ainda acusa `FIXES/` (some na T-212) e `vitest.setup.ts` (fim de linha, já era assim).
- `npm audit`: 2 achados (cross-spawn crítico, minimatch baixo), já existiam antes das libs novas; não mexido.
- Reordenar por teclado no jsdom precisa de medidas simuladas das linhas (teste mocka `getBoundingClientRect`).
- Sem e2e: nenhum componente está numa tela ainda.

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-195 foundation components and libs`
