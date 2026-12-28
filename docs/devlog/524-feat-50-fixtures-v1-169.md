# 524 — Fixtures da FEAT-50 alinhadas ao contrato v1.169

2026-12-28 · T-364 (ajuste) · REQ-344 · FEAT-50 · contrato v1.169 · roadmap v1.138 · aguardando revisão

## Objetivo

O backend esclareceu quatro pontos da FEAT-50 sem mudar tipos. Conferir a T-364 contra eles e corrigir o que divergia.

## O que mudou

As telas e a validação em `src/api/` já seguiam os quatro pontos. Só as fixtures de `src/mocks/combatFixtures.ts` divergiam:

- **"Estudar o inimigo"**: a cura vem antes da revelação (ordem dentro do efeito: dano, vida, revelação).
- **"Pague 1 ouro para recuperar 1 de Vida"**: pago em combate, manda `combatEffectActivated` e, logo depois, `combatHealthChanged`. Antes a vida subia sem transição. Fora de combate continua sem transição.
- **"Concentrar"**: tratado como efeito no próprio jogador, com o id dele em `targetIds`. A fixture não dizia em quem atuava.

As cópias novas de `CONTRATO.md` e `ROADMAP.md` entraram antes, no commit `2d42711`.

## Testes

Casos novos em `src/api/combat.test.ts`; a ordem mudou em `CombatArena.test.tsx` e em `tests/e2e/party/arena.spec.ts`. Seis falharam antes da correção, como esperado.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` e abrir `/grupo/party-combat-secrets`: ao usar "Estudar o inimigo", aparece "+3" e depois "Revelado: …".

## Checks

- `npm run typecheck`, `npm run lint`, `npm run format:check`, guarda de `src/` e `npm run test:build`: sem erros.
- Unitários afetados (61 arquivos): 1826 passaram, 2 falharam: REQ-200 em `CardForm.test.tsx` e REQ-56 em `LabPage.test.tsx` (tempo esgotado em 40 s). Os dois passaram rodados à parte; não usam as fixtures alteradas. Suspeita: carga da máquina na rodada completa.
- E2e que usam as fixtures de combate (`amplify`, `arena`, `combat-card`, `enemy-phases`, `stage`): 34 passaram.

## Backend

Nada a levar. A T-365 continua bloqueada até a FEAT-50 ficar `implementado (BE)`.

Commit sugerido: `fix/align feat-50 fixtures with contract v1.169`
