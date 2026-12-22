# 452 — T-316: saldo inicial de 1 PA

2026-12-22 · FEAT-08 · T-316 · concluída, sem mudança de código · REQ-36 · D-164 · SPEC 2.119 · CONTRATO 1.132 · horas: null

## Objetivo

Descobrir por que um jogo novo começou com 1 PA antes de qualquer ação (relato 6 do devlog 451), se o padrão é 3. O relato citava a coleção 123-123-123, mas o jogo usa a `base` (devlog 453). A causa abaixo não depende da coleção.

## Causa

A configuração do laboratório estava em 1 PA. O preparador `test/prepare-feat-42.cjs` do backend (linha 132) envia `PATCH /lab/config` com `actionPointsPerTurn: 1` e não restaura o valor. A configuração fica no banco, sobrevive a reinícios e é copiada para cada grupo na criação, em qualquer coleção (CONTRATO FEAT-03/08). Não há defeito no frontend.

## Evidências

| Ponto | Resultado | Origem |
|---|---|---|
| Configuração | `game_config` com `{"actionPointsPerTurn": 1}`, atualizada em 2026-12-20 22:46:49 UTC, antes do vídeo de 2026-12-22 | Leitura do banco informada pelo backend. Não repetida aqui |
| Autor da gravação | O `PATCH` do preparador da FEAT-42, sem restauração | Atribuição do backend. O código do script foi conferido aqui |
| Primeira vez | A criação do grupo usa `config.actionPointsPerTurn` | Código do backend lido aqui |
| Renovação da vez | Usa a configuração copiada no grupo, menos a dívida de PA | Código do backend lido aqui |
| HUD | Mostra `turn.actionPoints` sem cálculo, também após ação e renovação | `PartySession.tsx` e testes REQ-36/REQ-38 com MSW |

## Verificação

Testes unitários de `PartySession` filtrados por REQ-36, 37, 38, 144 e 206: 23 passaram. Cobrem 3 PA, 1 PA, o saldo após Movimentar e a rodada 2 após encerrar a vez.

O saldo após uma ação e a renovação **não** foram conferidos na API real. O retorno do backend dispensou o grupo de controle. Sem e2e, lint, typecheck ou build, porque só documentos mudaram.

## Pendências

- Voltar `actionPointsPerTurn` para 3 no laboratório (autor). Vale só para grupos novos. Os já criados continuam com 1 PA por vez.
- O preparador da FEAT-42 ainda não restaura a configuração. Rodá-lo de novo repete o problema (backend).
- Próxima tarefa: T-317, com autorização do autor.
