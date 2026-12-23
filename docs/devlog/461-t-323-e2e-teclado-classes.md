# 461 — T-323: e2e do teclado e ordem das classes

2026-12-23 · FEAT-19 · T-323 · REQ-115, REQ-116, REQ-291 · SPEC 2.132 · CONTRATO 1.136 · status: aguardando revisão

## Objetivo

Corrigir a falha registrada no devlog 460: o e2e "campanha solo com teclado" ainda esperava chegar a "Ladino" pelo Tab, mas desde a T-310 "Guerreiro" vem antes, e o Tab entra num grupo de rádios sem escolha pelo primeiro.

## Decisões

Nenhuma nova; o percurso está descrito na T-323. A tela não mudou.

## Passos

1. `npx playwright test tests/e2e/party/solo-layout.spec.ts` antes da mudança: 2 falhas no foco de "Ladino".
2. Novo percurso: Tab até "Guerreiro", Espaço, seta direita ("Ladino" marcado, com foco visível), seta esquerda ("Guerreiro").
3. `npm run format` e o mesmo teste: 2 passando.

## Arquivos

`tests/e2e/party/solo-layout.spec.ts`, `docs/SPEC-FRONTEND.md`, `docs/devlog/`.

## Como verificar

Na raiz, no PowerShell: `$env:VITE_USE_MOCKS='true'; npx playwright test tests/e2e/party/solo-layout.spec.ts` → 2 passando (1280×720 e 2560×1440).

## Problemas

Nenhum.

## Checks

Guarda, tipos, lint, formatação e `test:build` (REQ-05): ok. E2E afetado: 2 passando. Nenhum unitário afetado.

## Backend

Nenhuma dependência.

## Commit sugerido

`test/t-323 align keyboard e2e with alphabetical classes`
