# 394 — T-272 · Amplificar na face da carta · 2026-12-17

REQ-269, D-148. Spec v2.72. Sem mudança de contrato (CONTRATO v1.105).

## O que mudou

- `src/ui/cards/cardFace.ts`: `AbilityBlock.amplifyText`, copiado de `amplify.text` só quando `amplify` não é nulo (ausente, `null` e legado: nada).
- `src/ui/CardFrame.tsx` + `CardFrame.css`: parágrafo `.ma-ability-amplify` logo abaixo do texto da habilidade, com `TermText`.
- `src/ui/cards/parts.tsx` + `cards.css`: mesmo parágrafo no popover (`AbilityInfo`).
- `src/ui/terms.ts`: termo `amplify` ("Amplificar"; só a forma com inicial maiúscula, como o texto do backend). **Texto do tooltip proposto por mim; o autor confirma (D-20).**
- `src/mocks/handlers.ts`: `fixture.rune-axe` também no GET do editor (fora da lista da coleção), para a prévia.

## Como verificar

`VITE_USE_MOCKS=true npm run dev`, abrir `/lab/editor/colecoes/fixture/cartas/fixture.rune-axe`: a prévia mostra "Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder." sob a habilidade; passar o mouse em "Amplificar" abre o tooltip.

## Checks

Vitest (src/ui, mocks, api, features): 1537 verdes; e2e do editor: 133 verdes; typecheck, lint, format:check e client-guard ok.

## Commit sugerido

`feat/t-272 amplify paragraph on card face and popover`

Horas em `null`.
