# T-252 — Desfechos opcionais na carta de combate

- ID: T-252 (REQ-255, D-137)
- FEAT: FEAT-13, FEAT-20 (aditivo de contrato 1.92, `implementado (BE)` na 1.94)
- Data: 2026-12-16
- Status: aguardando validação (backend real)
- Spec: v2.49 · Contrato: v1.94 (sem mudança)

## Objetivo

Coisa boa e coisa ruim do evento de combate passam a ser opcionais (README 14.1, B.26 AA2): o bloco vazio não aparece e o formulário aceita os campos em branco.

## Decisões

- Vazio = texto em branco (só espaços conta) e sem passos. Helper `isEmptyOutcome` em `src/ui/cards/outcome.ts`.
- Formulário (`combatOutcome` em `cardFormValues.ts`): em branco sem passos → `{ text: "", steps: [] }`; texto sem passos definidos → só `{ text }` (como antes); em branco com passos → enviado, o backend responde `CONTENT_INVALID` no campo. Evento aleatório inalterado (os dois obrigatórios).
- Prévia do combate sem "…" nos desfechos em branco.
- Correção encontrada: `cardIdsOf` (`PartySession.tsx`) não pedia a carta do `lastCombatResult`, então o relatório de combate (REQ-253) só mostrava a carta por acaso. Uma linha. Sem ela o critério do relatório não seria observável.
- MSW: carta `fixture.executable-wolves-no-bad` (coisa ruim vazia) e cenário `party-combat-no-bad`.

## Arquivos

- `src/ui/cards/outcome.ts` (novo), `CombatEventFace.tsx`, `CombatEventCard.tsx`, `parts.tsx`
- `src/lab/editor/cardFormValues.ts`
- `src/features/party/PartySession.tsx`
- `src/mocks/combatFixtures.ts`, `src/mocks/handlers.ts`
- Testes: `CombatEventFace.test.tsx`, `CombatEventCard.test.tsx`, `CardForm.test.tsx`, `cardFormValues.test.ts`, `CombatPanel.test.tsx`; e2e `tests/e2e/editor/combat-card.spec.ts`, `tests/e2e/party/combat-card.spec.ts`

## Como verificar

Ver o roteiro de testes da entrega. Os e2e rodam com `VITE_USE_MOCKS=true` no ambiente quando o `.env.local` tem `false`.

## Checks (2026-12-16)

Unitários de `src/ui/cards`, `src/lab/editor` e `src/features/party`: 897 passam. E2E de `tests/e2e/party` e `tests/e2e/editor`: 238 passam. `typecheck`, `lint`, `format:check` e guarda de `src/` limpos.

## Backend

Aditivo já `implementado (BE)`. Falta validar os cenários de nocaute e de tela contra o backend real (ver devlog 361).

## Commit sugerido

`feat/t-252 optional combat outcomes in card face and form`
