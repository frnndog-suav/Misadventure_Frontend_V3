# 589 — T-386 e T-412: Técnica no combate e inimigo que impede o Reforço

**Data:** 2026-12-29 · **Spec:** 2.241 (D-206) · **FEAT:** 56 e 59

## O que mudou

- **Técnica (T-386):** o menu do próprio avatar na arena oferece "Usar {Técnica}", com o custo. A escolha das cartas reaproveita o formulário da barra da classe (`TechniqueForm`), num modal. A ação `useClassTechnique` do combate leva `playerClass` e `discardCopyIds`.
- **Limite por classe:** `techniqueUsesPerTurn` saiu da configuração do laboratório e das fixtures.
- **Reforço (T-412):** `boostTargetIds` diz em quais inimigos "Reforçar ataque" aparece, e a prévia leva `targetId`. Sem o campo, vale o comportamento anterior. A recusa `boostForbidden` tem texto em pt-BR.
- **Editor:** "Impedir Reforço" pode ser posto só em habilidade Passiva de inimigo.

## Decisões

A classe já usada some do menu de combate, sem motivo à vista (D-206).

## Como verificar

`CombatArena.test.tsx`, `attackBoost.test.ts`, `CardForm.test.tsx` e `arena.spec.ts`. Grupos de exemplo: `party-combat-boost` e `party-combat-boost-forbidden`.

## Checks

Unitários afetados: 1378 de 1379 na rodada conjunta; o que falhou (REQ-200, Editor) passou isolado, sem mudança no código. E2e da arena e do palco: 32 de 32. Tipos, lint e guarda de `src/` limpos.

## Dependência do backend

FEAT-56 e FEAT-59 no contrato v1.185, `acordado`. Falta validar contra o backend real, e a lista de inimigos que recebem o efeito é conteúdo do backend.
