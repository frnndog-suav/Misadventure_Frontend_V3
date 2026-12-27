# 492 — Tempo da partida

2026-12-27 · FEAT-48 · T-346 · SPEC 2.162 → 2.163 · CONTRATO 1.159 (sem mudança) · status: aguardando revisão

## Objetivo

Avisar o backend enquanto a tela da partida está visível (REQ-318), mostrar o tempo no painel "Dimensão concluída" e pedir que ele seja apagado no "Continuar" (REQ-319).

## Decisões

Estão na D-182. Para quem continua:

- `usePlayTime(partyId, opening, counting)` concentra os avisos. `opening` identifica a última abertura aceita (`submittedAt` da mutação) e vale `null` com uma abertura em andamento; `counting` é falso com o painel aberto ou fora da sessão.
- O efeito que envia `paused` na saída é declarado antes do efeito do intervalo: o React roda as limpezas nessa ordem, e a do intervalo não pode enviar `paused` quando só as dependências mudam.

## Passos

1. Testes em `usePlayTime.test.tsx`, `PartySession.test.tsx` e `tests/e2e/party/party-session.spec.ts`. Os unitários foram vistos falhando por falta da implementação; o e2e foi escrito depois dela.
2. Implementação do hook e do painel.
3. Revisão do diff: um `409` atrasado da abertura anterior desligava o `paused` da nova. Teste escrito, visto falhar e corrigido.
4. Roteiro executado no navegador, inclusive com o MSW alterado de propósito para responder `409` (restaurado).

## Arquivos

- Novos: `src/features/party/usePlayTime.ts`, `usePlayTime.test.tsx`.
- Alterados: `src/features/party/PartySession.tsx`, `PartySession.test.tsx`, `tests/e2e/party/party-session.spec.ts`.

## Como verificar

`npm run dev` com `VITE_USE_MOCKS=true`, com a aba Rede do navegador filtrada por `play-time`: `/grupo/party-os-teimosos` envia `active` ao abrir e a cada 30 s, e `paused` ao trocar de aba. `/grupo/party-dimensao-concluida` mostra "Tempo na dimensão: menos de 1 min"; "Continuar" envia `acknowledge`.

## Problemas

- Nos testes de tela, o `paused` da tela desmontada no teste anterior chega ao seguinte; o coletor ignora um `paused` sem `active` antes.
- `tests/e2e/party/amplify.spec.ts` (REQ-270) falhou uma vez ("element(s) not found"), passou em três repetições seguidas e na rodada completa seguinte. A causa não foi investigada; é possível que tenha sido o servidor de dev frio.

## Checks

- Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok.
- Unitários ligados aos arquivos alterados: 644 em 12 arquivos.
- E2E: `party` 185 e `app` 26, todos passaram. As outras áreas não rodaram.

## Backend

O lado FE da FEAT-48 está pronto com MSW. Aviso de backend dado: implementar a FEAT-48 (CONTRATO v1.159). A validação contra a API real é a T-347.

## Commit sugerido

`feat/t-346 match play time`
