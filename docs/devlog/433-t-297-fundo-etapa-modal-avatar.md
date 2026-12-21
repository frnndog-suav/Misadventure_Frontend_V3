# 433 — T-297 — Fundo em movimento, troca de etapa e modal do avatar

- **Data:** 2026-12-21
- **Tarefa:** T-297 (REQ-284; D-157)
- **Estado:** concluída

## Objetivo

No Novo jogo: zoom lento no fundo, entrada animada do conteúdo de cada etapa e modal do avatar redesenhado.

## Decisões

- Fundo: `@keyframes` CSS no `::before` de `.new-game` (escala 1,00 → 1,08 → 1,00, 30 s, `ease-in-out`, infinito); `prefers-reduced-motion: reduce` põe `animation: none`. Vantagem de CSS: roda fora do React e fica parado sem código. Desvantagem: não usa o `@react-spring/web` (D-85); aceito porque é um ciclo contínuo, não uma transição de estado.
- Etapa: `StepContent` (em `NewGame.tsx`), remontado por `key={step}`, com `useSpring` (fade + `translateX` de 24 px, 220 ms). O sentido vem de comparar a etapa de destino com a atual (avançar = entra da direita; voltar = da esquerda). Na primeira exibição (sentido 0) e com movimento reduzido, só aparece. Só a entrada anima: o conteúdo anterior sai na hora (simples, nunca bloqueia cliques).
- Modal: duas `<section>` ("Escolher um avatar" com o `radiogroup` rotulado pelo `h3`; "Enviar do computador" com os formatos e "Escolher arquivo"). O botão "Enviar imagem" virou "Escolher arquivo"; o campo oculto segue com o rótulo "Arquivo do avatar". O retrato fica num `.new-game__portrait` redondo, com contorno no escolhido.
- Testes antigos alterados porque o REQ-284 mudou o texto: nome do `radiogroup` ("Avatar" → "Escolher um avatar") e do botão ("Enviar imagem" → "Escolher arquivo"). O teste do REQ-152 (`unknownAvatar`) passou a esperar o fim do fade (`waitFor(toBeVisible)`), já que a etapa agora entra com opacidade 0.

## Arquivos

- `src/features/party/NewGame.tsx`, `NewGame.css`, `NewGameIdentity.tsx`.
- `src/features/party/NewGame.test.tsx` (2 testes novos, ajustes citados), `tests/e2e/party/new-game.spec.ts` (4 e2e novos, 1 ajuste).
- `FIXES/ponto1-3.png` → `docs/visual-references/correcoes-2026-12-21/` (`git mv`); `FIXES/` deixou de existir.

## Como verificar

`npm run dev` com `VITE_USE_MOCKS=true`, abrir `/novo`: o fundo respira devagar; "Próximo" e "Voltar" deslizam o conteúdo em sentidos opostos; o círculo do avatar abre o modal com as duas seções.

## Checks

Typecheck, lint, guarda de `src/` e Prettier passaram. Testes afetados: 8 arquivos, 546/546. e2e `new-game.spec.ts`: 16/16.

## Backend

Sem mudança de contrato.

## Commit sugerido

`feat/t-297 new game background zoom, step transition and avatar modal`
