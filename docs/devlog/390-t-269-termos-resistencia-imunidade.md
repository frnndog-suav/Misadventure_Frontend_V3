# 390 — T-269 · Termos de resistência e imunidade a elemento · 2026-12-17

REQ-267, D-146. Spec v2.67. Contrato sem mudança.

## O que mudou

- `src/ui/terms.ts`: termos `elementResistance` ("Resistência a elemento") e `elementImmunity` ("Imunidade a elemento"). As formas (`forms`) são geradas de `elementLabels` × {a, ao, à} × {minúscula, maiúscula}. O `splitTerms` já escolhe o nome mais longo, então "Resistência a Gélido" vence o atributo "Resistência"; "resistência a dor" não é destacada.
- Tooltips aprovados pelo autor (D-20): "O dano desse elemento recebido é reduzido pela metade." e "Nenhum dano desse elemento é recebido." (README 19.2, E17).
- Testes: `src/ui/TermText.test.tsx` (REQ-267, cinco casos), lista de ids em `src/ui/Term.test.tsx`, e2e em `tests/e2e/editor/card-form.spec.ts` (prévia da coisa ruim do evento de combate).

## Como foi verificado

Vitest de `src/ui` (407 verdes) e e2e do editor (REQ-250, 258, 263, 267). A porta 5173 estava com o servidor do autor, com `VITE_USE_MOCKS=false` (`.env.development.local`, da T-268); o e2e rodou num servidor próprio na 5174 com `VITE_USE_MOCKS=true`, config temporária no scratchpad.

## Commit sugerido

`feat/t-269 element resistance and immunity terms`

Horas em `null`.
