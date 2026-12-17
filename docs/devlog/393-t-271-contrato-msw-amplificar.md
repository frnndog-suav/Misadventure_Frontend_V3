# 393 — T-271 · Contrato e MSW da FEAT-42 · 2026-12-17

REQ-269 a REQ-271, D-148. Spec v2.71. CONTRATO v1.105 (`implementado (BE)`). Sem mudança de contrato.

## O que mudou

- `src/api/catalog.ts`: `abilityAmplifySchema` e `amplify` (`nullable().optional()`) em `executableAbilitySchema`. Ausente = `null`, sem normalizar: com `default(null)` o schema acrescentava `amplify: null` e o editor, que devolve o que recebeu, mudava o conteúdo (30 testes de ida e volta quebraram).
- `src/api/combat.ts`: `abilityAmplifyOptionSchema` (`maxUnits`, `payableUnits`, `unitPaymentCosts`, `text`) e `amplify` na opção de habilidade (`default(null)`, o backend sempre envia); `amplifiedUnits` (padrão 0) em `combatAbilityUsed`; `AbilityAmplifyRequest` em `useAbility`.
- `src/api/parties.ts`: `amplify?` em `prepare` `useAbility`; motivos `notAmplifiable`, `amplifyUnitsExceeded` e `notEnoughAmplifyCost`. `PartySession.tsx` mostra a `message` do backend nesses motivos (REQ-270).
- MSW: `fixture.rune-axe` (só no GET da carta, fora das listas da `fixture`, para não mudar contagens); cenário `party-combat-amplify` (mão com 2 Força e 1 Destreza, Vigor 10, duas habilidades: uma com Amplificar e uma sem) com as respostas por unidades; recusas e formato (`amplify.units` negativo → `400` `notNonNegativeInteger`) no handler, comparando com os dados da própria opção.
- Fixtures antigas de opção de habilidade ganharam `amplify: null`.

## Fora desta tarefa

Cenário de Preparar com Amplificar (T-273, junto da tela), Editor com `amplify` (T-274).

## Como foi verificado

- `src/api/amplify.test.ts`: 7 testes (catálogo, opção, `amplifiedUnits`, amplificado, sem amplificar, recusas, formato).
- `vitest related` dos 10 arquivos alterados: 79 arquivos, 1893 verdes (uma execução anterior teve 1 falha intermitente que não se repetiu). typecheck, lint, format:check e client-guard ok.
- Vitest no Windows roda a partir de `D:\` (maiúsculo).

## Commit sugerido

`feat/t-271 feat-42 amplify contract and msw scenarios`

Horas em `null`.
