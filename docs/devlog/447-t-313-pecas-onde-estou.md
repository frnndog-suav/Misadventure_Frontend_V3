# 447 — T-313 — Peças maiores e "onde estou"

2026-12-21 · REQ-294, REQ-295 · D-163 · aguardando revisão

## Objetivo

Mapa legível: peças de tamanho fixo com a arte inteira e o título numa faixa; destacar a zona do host e centrar a câmera nela.

## Decisões

- Peça fixa `--zone-size: 9rem` (colunas de ligação `--zone-link: 1.5rem`), `justify-content: start`; o mapa passa do quadro e a câmera percorre. Arte opaca ocupando a peça (`inset: 0`); título em `[data-zone-title]` na base, até 2 linhas, sem quebrar palavras. A ordem do DOM não mudou (o nome acessível ainda começa pelo título); o posicionamento usa `order` no flex da peça.
- "Onde estou": moldura dourada com `@keyframes zone-here-pulse` (fixa em `prefers-reduced-motion`), selo `Você está aqui`, ficha do host maior (`data-host`).
- Câmera: `MapCamera` ganhou `centerOnTrigger`; `PartyMap` passa `turn.memberId === host.id`. Centra ao abrir e quando o gatilho passa a verdadeiro; fora disso não se move. Uma marca em ref evita somar o deslocamento duas vezes no StrictMode do dev.

## Arquivos

- `src/features/party/PartyMap.tsx`, `MapCamera.tsx`, `src/index.css`.
- Testes: `MapCamera.test.tsx` (2 novos), `PartySession.test.tsx` (2 novos), `tests/e2e/party/party-session.spec.ts` (1 novo).

## Como verificar

- Unitários (de `D:\`): `npx vitest run src/features/party -t "REQ-29[45]"`.
- E2E: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/party-session.spec.ts -g REQ-294`.
- Na tela: abrir a partida de exemplo.

## Problemas

- Com um `npm run dev` já aberto na 5173 (sem mocks), o Playwright reaproveita esse servidor e o grupo "não é encontrado". Rodei com um servidor próprio noutra porta.
- `solo-layout.spec.ts` (REQ-115/116, foco no rádio "Ladino") falha com e sem esta tarefa; não é desta área.

## Checks

typecheck, lint, format ok; Vitest `src/features/party` 549/549 (antes dos ajustes finais) e MapCamera 9/9; e2e `tests/e2e/party` 135 ok, 2 falhas pré-existentes em `solo-layout`.

## Backend

Nenhuma dependência: sem mudança de contrato nem do MSW.

Commit sugerido: `feat/t-313 larger map pieces and where am i`