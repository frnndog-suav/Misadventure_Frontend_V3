# T-242 — Ícones nos efeitos dos desfechos

- Data 2026-12-15
- REQ-247, D-126, D-128

## Objetivo

Mostrar os efeitos de "Coisa boa" e "Coisa ruim" como ícones com rótulo de valor e seta, com o texto do efeito no tooltip, e acabar com a repetição de texto.

## Passos

1. Testes primeiro: `src/ui/effectIcons.test.ts` (tabela do REQ-247) e `src/ui/cards/RandomEventFace.test.tsx` (ícone, rótulo, seta, tooltip, ação fora da tabela). Falharam por falta do módulo.
2. `src/ui/effectIcons.ts`: mapeamento ação → ícones, sem cálculo. `null` quando alguma ação está fora da tabela.
3. `src/ui/modifierIcons.ts`: glifos de modificador tirados do `ModifierIcon` para serem compartilhados.
4. `src/ui/cards/EffectIcons.tsx` e `StepView`/`OutcomeBlock` em `RandomEventFace.tsx`; estilo `.event-reward--icons`.
5. `executableEventFixture` com um passo `effect` na "Coisa boa" (um passo na "Coisa ruim" quebrava um teste do CardForm, então ficou só um).
6. E2e: `tests/e2e/party/random-event.spec.ts` e `tests/e2e/editor/card-viewer.spec.ts`.

## Decisões

Veja a D-128.

## Como verificar

`npx vitest run src/ui/effectIcons.test.ts src/ui/cards/RandomEventFace.test.tsx`. E2e: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/random-event.spec.ts tests/e2e/editor/card-viewer.spec.ts` (o `.env.development.local` do autor desliga os mocks; a variável no ambiente tem precedência).

## Problemas

O `.env.development.local` com `VITE_USE_MOCKS=false` fazia todos os e2e falharem na primeira rodada. Não foi alterado. Dois testes tiveram falha intermitente na partida a frio (e2e REQ-167 e o de renomear coleção do `CardForm`/editor) e passaram na reexecução, sem mudança.

## Checks

Guarda, tipos, lint, formatação, `test:build` (REQ-05 ok), 64 arquivos de teste relacionados (1648 testes) e 8 e2e passaram.

## Backend

Sem dependência.

## Commit sugerido

`feat/t-242 effect icons in random event outcomes`
