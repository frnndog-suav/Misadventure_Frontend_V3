# 460 — T-322: popover da zona na passagem de dimensão

2026-12-22 · FEAT-19 · T-322 · REQ-139, REQ-95 · SPEC 2.130 · CONTRATO 1.136 · status: aguardando revisão

## Objetivo

Corrigir o defeito visto no devlog 459: o popover e a marcação da zona antiga sobreviviam à passagem para a próxima dimensão.

## Decisões

Nenhuma nova. Em `PartyMap`, a zona escolhida é guardada com o `dimensionCardId` em que foi clicada e só vale enquanto ele for o da partida. Um `key` no `PartyMap` foi descartado: remontaria também os painéis passados como `children`.

## Passos

1. Testes do REQ-139 (popover aberto e fechado com Esc) e ampliação do e2e de conclusão; os dois unitários falharam antes da correção.
2. Correção em `PartyMap.tsx`; `npm run format`.

## Arquivos

`src/features/party/PartyMap.tsx`, `src/features/party/PartySession.test.tsx`, `tests/e2e/party/party-session.spec.ts`, `docs/SPEC-FRONTEND.md`, `docs/devlog/`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev`, abrir `/grupo/party-conclusao`, clicar na zona atual, "Concluir dimensão (1 PA)" e "Continuar": nenhum popover, nenhuma zona marcada.

## Problemas

`tests/e2e/party/solo-layout.spec.ts` (REQ-115 e REQ-116, 1280×720 e 2560×1440) falha no foco do rádio "Ladino". Falha também sem a mudança desta tarefa (conferido com `git stash` do `PartyMap.tsx`); não corrigido.

## Checks

Guarda, tipos, lint, formatação e `test:build`: ok. Unitários afetados: 584 passando (rodar a partir de `D:\`). E2E `party`: 148 passando, 2 falhas anteriores.

## Backend

Não depende.

## Commit sugerido

`fix/t-322 close zone popover on dimension change`
