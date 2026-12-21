# 424 — T-291: bloco do inimigo no popover de informações

2026-12-21 · T-291 · REQ-280, D-155 · spec v2.88 · status: concluída · horas: null

## Objetivo

Três ajustes no popover "Informações" de uma carta de evento de combate, pedidos pelo autor:

1. O tipo do inimigo (ex.: "Aberração") aparecia solto, sem rótulo.
2. O valor de "Comportamento" (ex.: "Agressivo") não tinha destaque nem explicação.
3. "Vigor" vinha depois dos modificadores. Agora vem logo abaixo de "Vida".

Também registra a aprovação do autor (2026-12-21) do texto da ajuda de "Tipo N" do slot de encantamento (devlog 423).

## Decisões (D-155)

- Os perfis ficam em `behaviorDescriptions` (`src/ui/terms.ts`) e não no `termCatalog`. O destaque automático de texto (`splitTerms`) marcaria "Caçador" (especialização, README 8.8) e "Suporte" (palavra comum) em qualquer frase. O destaque aparece só no valor do campo.
- Os textos dos tooltips foram derivados do README 19.6, sem números, e foram **aprovados pelo autor em 2026-12-21** (D-20).
- O rótulo do tipo é "Tipo: X" (ou "Tipos: X, Y"), o mesmo padrão dos ícones da face (REQ-262), sem tooltip próprio.

## Passos

1. Testes primeiro em `src/ui/cards/CombatEventCard.test.tsx`: rótulo do tipo, Vigor depois da Vida e tooltip de cada um dos quatro comportamentos. Os testes do REQ-13 foram atualizados para o tipo com rótulo.
2. `src/ui/cards/CombatEventCard.tsx` (`EnemyBlock`): parágrafo "Tipo/Tipos", valor do comportamento com `Tooltip` e classe `.term`, e Vigor movido para depois da Vida.
3. `src/ui/terms.ts`: novo `behaviorDescriptions`.
4. e2e: cenário REQ-280 em `tests/e2e/editor/combat-card.spec.ts`, no popover aberto pela prévia do Editor.
5. `src/ui/Term.test.tsx`: falhava antes desta tarefa, porque o termo `scavengeTool` (devlog 419) não estava na lista esperada. Foi acrescentado.

## Arquivos

- `src/ui/cards/CombatEventCard.tsx`, `src/ui/terms.ts`
- `src/ui/cards/CombatEventCard.test.tsx`, `src/ui/Term.test.tsx`, `tests/e2e/editor/combat-card.spec.ts`
- `docs/SPEC-FRONTEND.md`, `docs/devlog/README.md`

## Como verificar

- `npm run dev` → `/lab/editor`, Coleção de Teste, "Lobos Uivantes" → "Ver informações da carta". No bloco do inimigo, conferir "Tipo: Fera", "Agressivo" com destaque e tooltip ao passar o cursor ou focar, e "Vigor" logo abaixo de "Vida" (num inimigo com Vigor).

## Checks

- `vitest related` de `terms.ts` e `CombatEventCard.tsx`: 1335 de 1336 passaram. A única falha era a de `Term.test.tsx`, que já existia antes desta tarefa e foi corrigida. Depois disso, `Term.test.tsx` e `CombatEventCard.test.tsx` passaram (21 de 21).
- Playwright `combat-card.spec.ts`: 14 de 14 passaram.
- `npm run typecheck`, ESLint, Prettier e `client-guard --all` passaram sem erros.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-291 enemy type label behavior tooltip and vigor after health`
