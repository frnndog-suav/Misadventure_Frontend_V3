# T-262 — Materiais de refino em miniatura

- Data: 2026-12-17
- Horas: null
- REQ-263, D-144 (spec 2.57 → 2.58)

## Objetivo

Mostrar os materiais do refino como as recompensas de "Coisa boa"/"Coisa ruim": miniatura da carta e o rótulo "quantidade× nome". No Editor, o nome deve vir do rascunho; antes aparecia o id (ex.: `123-123-123.rubi-solar`).

## Decisões

- A miniatura reaproveita a das recompensas (`RewardCard`, agora exportada por `RandomEventFace.tsx`). O comportamento fica igual ao das recompensas:
  - no Editor, a imagem abre o popover de informações e o nome vem do rascunho (`useEditorCard`);
  - fora do Editor, o nome vem do catálogo e a imagem não abre popover.
  - Vantagem: um só componente, e o defeito do id no Editor some.
  - Desvantagem: na partida, a miniatura não abre o popover. Se o autor quiser isso, vale para as recompensas também e precisa de uma mudança própria na spec.
- `alwaysCount` mantém "1× nome" mesmo com uma unidade, como pede o REQ-263. Nas recompensas, nada muda.
- Sem materiais, a caixa continua "Materiais por tentativa: não definidos".

## O que mudou

- `src/ui/cards/RandomEventFace.tsx`: `RewardCard` exportada, com a opção `alwaysCount`.
- `src/ui/CardFrame.tsx`: a caixa Refino mostra "Refino: até +N", o título "Materiais por tentativa" e a lista `ul.event-rewards` com as miniaturas. Saiu o uso de `CardName`.
- Testes:
  - o teste da face do REQ-78 em `BlacksmithFields.test.tsx` foi alinhado ao novo formato (lista, rótulo e miniatura);
  - novo e2e `REQ-263: materiais do refino em miniatura…` em `tests/e2e/editor/card-form.spec.ts`.

## Como verificar

- `npx vitest related --run src/ui/CardFrame.tsx src/ui/cards/RandomEventFace.tsx`: 1132 de 1133 passaram (veja Problemas).
- E2E do Editor e da partida com MSW (porta 5174): 250 passaram.

## Problemas

- `EditorPage.test.tsx` ("REQ-19 e REQ-164: com sucesso, volta às coleções…") falhou uma vez na rodada grande. Isolado, passou três vezes, com e sem esta mudança: é intermitente sob carga.

## Backend

- Nenhuma dependência.

## Commit sugerido

`feat/t-262 refine materials as card thumbnails`
