# 275 — T-192 — Duração da habilidade Contínua validada na API real

**Data:** 2026-12-07 · **FEAT:** FEAT-13 / FEAT-37 (aditivo) · **Contrato:** v1.74 → v1.75

## Objetivo
Validar contra o backend real (T-163 do BE) que a Contínua só aceita `forOwnCombatTurns` e `forCombatCycles`.

## Passos
- Copiado `docs/CONTRATO.md` v1.74 do backend.
- Script Node com `fetch` contra `http://localhost:3333` (health 1.74), MSW fora. Bases `t192-defense-mxamiv37.furia` (arma) e `.dois` (combate) copiadas numa coleção descartável `cnt-*`, apagada no fim (204).

## Resultado (11 conferências, todas passaram)
| Cenário | Resposta |
|---|---|
| Contínua com `forOwnCombatTurns` 2 / `forCombatCycles` 2 | 201 |
| Contínua com `immediate` / `untilEndOfRound` (criar) e `immediate` (editar) | 400 `CONTENT_INVALID`, `abilities.0.duration`, «Variação de efeito desconhecida.» |
| Contínua de inimigo com `immediate` | 400, `enemies.0.abilities.0.duration` |
| Contínua com `duration: null` | 400, «O campo é incompatível com a habilidade.» |
| Direcionada com duração | 400, «O campo é incompatível com a habilidade.» |
| Lote `cards` (prévia e gravação) | só a carta inválida `rejected` em `cards.0.abilities.0.duration`; a outra `accepted`/`imported` |

## Fora desta validação
O tempo do status em combate (2 turnos ou ciclos, terminando junto com a habilidade) não foi jogado aqui. Ele fica coberto pelos e2e do backend e pelo roteiro da T-192.

## Dependência do backend
Nenhuma. O backend precisa copiar a v1.75.

## Commit sugerido
`docs/t-192 validate continuous ability duration`
