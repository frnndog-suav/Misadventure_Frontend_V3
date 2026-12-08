# 293 — T-206 — Mapa como tabuleiro

- **Data** 2026-12-08 · **Spec** v1.95, REQ-208, D-88, D-102 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Mostrar cada zona do mapa como peça de tabuleiro e os jogadores como fichas (REQ-208).

## Decisões

D-102: arte sempre de pé (o contrato não traz rotação da zona); a peça é o botão da zona; "{nome} está aqui" fica fora da vista dentro da ficha; espaço `--space-4` e inclinação 24°; `MemberAvatar` em arquivo próprio.

## O que mudou

- `PartyMap`: botão da zona com `data-piece`, arte da carta ao fundo (`RemoteImage`) e fichas (`data-token`) com avatar ou inicial.
- `MemberAvatar` sai de `PartySession` para `MemberAvatar.tsx`.
- `index.css`: peça quadrada em madeira com relevo, ficha em moeda acolchoada, mais espaço entre zonas e mesa a 24°.

## Arquivos

`src/features/party/PartyMap.tsx`, `src/features/party/MemberAvatar.tsx`, `src/features/party/PartySession.tsx`, `src/index.css`; testes: `PartySession.test.tsx`, `tests/e2e/party/party-session.spec.ts`.

## Como verificar

`npx vitest run src/features/party/PartySession.test.tsx -t "REQ-208"`; e2e: `npx playwright test tests/e2e/party/party-session.spec.ts -g "REQ-208"`; no dev, `/grupo/party-os-teimosos`.

## Problemas

- As 3 falhas antigas de `party-session.spec.ts` (REQ-118, REQ-30, REQ-75), registradas na 291, seguem sem relação com a tarefa.

## Commit sugerido

`feat/t-206 map as board`
