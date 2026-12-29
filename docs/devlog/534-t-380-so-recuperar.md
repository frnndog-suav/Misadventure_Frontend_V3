# 534 — Contrato acordado e "Só recuperar" (T-380)

2026-12-28 · REQ-360 · FEAT-51 · SPEC-FRONTEND v2.194 · CONTRATO v1.173 · ROADMAP v1.142

## Objetivo

Aplicar o retorno do backend (FEAT-51 a FEAT-54 `acordado`) e entregar a opção de recuperar vida e Vigor sem mexer nas cartas.

## O que mudou

- **Contrato:** cópia integral da v1.173 recebida. Contra a v1.172, mudaram só o status das quatro seções, a versão e o histórico.
- **Cliente:** `RecoverAction.option` aceita `none`.
- **Tela:** quarto cartão no modal "Recuperar", com o ícone de vida. Quatro opções ficam em 2×2.
- **MSW:** `none` responde `partyRecoveredNoneFixture` (um ponto a menos; mão, deck e descarte iguais).

## Decisões

- As dicas diretas são conteúdo gravado pelo backend. A tela já mostra o texto recebido (REQ-347), então nada mudou nela.
- A ajuda da ação "Recuperar" ainda cita só as três opções antigas. O texto foi aprovado pelo autor, e a revisão dos textos de ajuda é da T-384.

## Como verificar

`npx vitest run src/api/deck.test.tsx src/features/party/PartySession.test.tsx -t "REQ-360"` e, no produto, zona atual → "Recuperar" → "Só recuperar".

## Checks

Formatação, lint, tipos, guarda de `src/` e build de release: ok. Unitários afetados: 2255 passaram. E2e da partida com MSW: 215 passaram e 1 falhou (`random-event.spec.ts`, REQ-59: o nome da recompensa ainda era "…" após 5 s, no início da rodada). Repetido 8 vezes isolado, passou em todas; a causa não foi investigada. O teste da grade 2×2 foi acrescentado depois e passou, junto com os e2e do Recuperar.

## Dependência do backend

A FEAT-51 está `acordado`, ainda sem implementação no backend. A validação na API real é da T-384.

## Commit sugerido

`feat/t-380 recover without touching cards`
