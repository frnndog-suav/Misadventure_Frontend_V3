# 174 — Relógio da vez

- **Data** 2026-12-01
- **Status** T-135 aguardando revisão · REQ-144
- **Documentos** spec v1.32: T-135 `[x]`, D-77 item 16. Contrato sem mudança (v1.33).

## Objetivo

A região "A vez" sai da gaveta provisória e vira o relógio no cabeçalho, entre o nome do grupo e a dimensão: "Rodada {round}", "Vez de {nome}", "{n} pontos de ação", "Encerrar a vez" e a esteira "Ordem dos jogadores" com três linhas (anterior, atual com `aria-current` e destaque da D-74, próximo), circular em `turnOrder`. A esteira entra subindo uma linha a cada troca do membro da vez; com movimento reduzido, troca sem animação. A lista completa da gaveta sai.

## Decisões

- D-77 item 16: durante o combate, rodada, vez, pontos e "Encerrar a vez" ficam ocultos como antes (o combate tem a própria ordem); só a esteira aparece.
- O clique no nome da esteira (abre a ficha do REQ-145) fica para a T-136, porque a ficha ainda não existe. **Pendente de confirmação do autor.**
- Animação: `hud-clock-rise`, 200 ms em `steps(4)` (PSX), disparada pela troca de `key` da lista quando `turn.memberId` muda; dentro de `prefers-reduced-motion: no-preference`.
- CSS órfão removido: `.campaign-turn`, `.campaign-turn-bar`, `.campaign-turn-actions`.

## Arquivos

- `src/features/party/PartySession.tsx` (`TurnState` → `TurnClock` no `header`; `onEndTurn` sai do `PreparedMatch`), `src/index.css`.
- `src/features/party/PartySession.test.tsx`: 3 testes novos do REQ-144; 5 testes antigos ajustados ao novo lugar/esteira (REQ-30, REQ-34, REQ-36, REQ-103 a REQ-105, REQ-141).
- `tests/e2e/party/hud.spec.ts` (REQ-144 com e sem movimento reduzido), `party-session.spec.ts` (esteira).
- `docs/SPEC-FRONTEND.md`.

## Problemas

- O `.env.development.local` do autor tem `VITE_USE_MOCKS=false`; o e2e roda com `VITE_USE_MOCKS=true` no ambiente (o Vite dá prioridade à variável do processo).

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- Vitest relacionados: 428 passaram.
- e2e `party` (MSW): 84 passaram.
- `test:build`: laboratório fora do release.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/fixture.party-with-3-helpers-recovery` → relógio no cabeçalho.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-135 turn clock`
