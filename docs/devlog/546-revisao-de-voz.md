# 546 — Revisão de voz e planejamento do lote

**Data** 2026-12-29 · **Horas** `null` · **Situação** três tarefas abertas

A [SPEC-FRONTEND v2.203, §4](../SPEC-FRONTEND.md#revisão-de-voz--todo-para-execução-em-lote) reúne decisões, critérios, dependências e validações para execução posterior.

| Tarefa | Onde atuar | Dependência |
| --- | --- | --- |
| T-386 | Técnicas em HostSummary, PartySession, MemberHand, CombatArena e laboratório | Acordar a revisão da FEAT-53 com o backend, inclusive persistência por classe e compatibilidade dos saves. Avaliar o atalho da mão com o autor. |
| T-387 | Separação e ajuda em NewGameClass.tsx e NewGame.css | Conferir o texto com a regra entregue na T-386. |
| T-388 | Atalhos e alinhamento em PartySession.tsx e src/index.css | Medir as colunas e confirmar visualmente a causa do desnível. |

Esta etapa altera apenas a spec, o devlog, seu índice e a linha do tempo em tempo.html. O lote não altera os marcos já validados. A revisão dos documentos compartilhados fica para a execução da T-386. Sem implementação ou testes funcionais.
