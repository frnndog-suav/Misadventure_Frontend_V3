# 294 — T-207 — Evento em sobreposição

- **Data** 2026-12-08 · **Spec** v1.96, REQ-210, D-103 · **Contrato** sem mudança.
- **Horas da sessão** 2.00 (registro automático do dia, 117 min ativos).

## Objetivo

Tirar o evento aleatório do mapa e abri-lo numa sobreposição com carta, equipamentos, inventário, mão e linha do tempo das fases (REQ-210).

## Decisões

D-103: a sobreposição ocupa o palco no lugar do mapa (região "Evento em andamento"); o visualizador de equipamentos sai da gaveta para a esquerda dela; à direita, o mesmo `MemberInventory` do modal; o verso da carta é o próprio botão "Revelar carta" (sem permissão, "A carta está oculta."); linha do tempo com as 4 fases do `EventPhase` e `aria-current="step"` na fase do backend; o "Resultado do último evento" continua no mapa.

## O que mudou

- `RandomEventPanel.tsx`: `RandomEventPanel` dividido em `RandomEventEncounter` (controles + `PhaseTimeline`) e `RandomEventResult` (desfecho); verso `.event-card-back`.
- `PartySession.tsx`: com `randomEventEncounter`, o palco mostra `.event-overlay` (equipamentos | encontro | inventário) em vez do `PartyMap`; o mapa só recebe `RandomEventResult`.
- `index.css`: grade da sobreposição, verso com faixas reflexivas em degraus, painel metálico das fases com luz acesa; animações só com `prefers-reduced-motion: no-preference`.

## Arquivos

`src/features/party/RandomEventPanel.tsx`, `src/features/party/PartySession.tsx`, `src/index.css`; testes: `src/features/party/PartySession.test.tsx`, `tests/e2e/party/random-event.spec.ts`.

## Como verificar

- `npx vitest run src/features/party/PartySession.test.tsx -t "REQ-210"`
- `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/random-event.spec.ts`
- No dev com mocks, `/grupo/party-evento-aleatorio` → zona atual → "Iniciar evento": o mapa some, a sobreposição abre com a luz em Antecipação; "Revelar carta" acende Encontro; pagar os dois requisitos fecha a sobreposição e mostra o resultado no mapa.

## Problemas

- O `.env.local` do autor tem `VITE_USE_MOCKS=false`; os e2e precisam de `VITE_USE_MOCKS=true` no ambiente (já anotado na D-100).
- 5 falhas e2e em `tests/e2e/party/` existem também sem a mudança (conferido com `git stash`): REQ-29 (new-game), REQ-118, REQ-30 e REQ-75 (party-session), REQ-134 (trade-combat-finish).

## Checks

client-guard limpo, typecheck, lint e format:check ok; `npx vitest run src/features/party/` 467/467; e2e `tests/e2e/party/` 97 ok, 5 falhas anteriores.

## Backend

Nenhuma dependência (fase e permissões já vêm no estado da partida).

## Commit sugerido

`feat/t-207 event overlay`
