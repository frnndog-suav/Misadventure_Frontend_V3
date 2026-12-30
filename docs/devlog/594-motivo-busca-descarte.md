# 594 — FEAT-57 — Motivo na recusa da busca no descarte

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.242 (REQ-54) · CONTRATO 1.192 · Horas `null`

## Objetivo

Corrigir a falha registrada no devlog 593: ao recusar a busca no descarte, a tela mostrava só "Esta ação não é permitida agora.".

## Decisão

Em `src/features/party/PartySession.tsx`, a ativação de efeitos mostrava a mensagem do backend em qualquer recusa, como pedia o REQ-54. Agora `attributeNotInDiscard` mostra também "Nenhuma carta do atributo pedido no descarte.". Os demais motivos continuam só com a mensagem do backend.

## Como verificar

Pela tela é raro, porque a oferta some quando não há carta do atributo. O teste cobre o caso:

`npx vitest run src/features/party/PartySession.test.tsx -t "REQ-54: ativação recusada"`

## Backend

Nenhuma dependência. O motivo já vem na resposta.

## Commit sugerido

`fix/show reason when discard search is refused (feat-57)`
