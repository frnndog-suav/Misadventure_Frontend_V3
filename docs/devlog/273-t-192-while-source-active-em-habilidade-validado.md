# 273 — T-192 — `whileSourceActive` em habilidade validado na API real

**Data:** 2026-12-07 · **FEAT:** FEAT-11 / FEAT-37 (aditivo) · **Contrato:** v1.70 → v1.71

## Objetivo
Validar contra o backend real (T-162 do BE, devlog 185) a recusa de `whileSourceActive` em efeitos de habilidade e na duração de habilidade Contínua.

## Passos
- Copiado `docs/CONTRATO.md` v1.70 do backend (só a seção do aditivo e o histórico mudaram).
- Script Node com `fetch` contra `http://localhost:3333` (`LAB_ENABLED=true`), MSW fora. Bases: `t192-defense-mxamiv37.furia` (arma) e `t192-defense-mxamiv37.dois` (combate), copiadas para uma coleção descartável `wsa-*`, apagada no fim (204).

## Resultado (14 conferências, todas passaram)
| Cenário | Resposta |
|---|---|
| criar, editar rascunho, editar publicada (efeito de habilidade) | 400 `CONTENT_INVALID`, `abilities.0.effects.0.duration`, «Variação de efeito desconhecida.» |
| Contínua | 400, `abilities.0.duration` |
| inimigo: efeito / Contínua | 400, `enemies.0.abilities.0.effects.0.duration` / `enemies.0.abilities.0.duration` |
| passivo da carta (`effects[]`) | 201 |
| lote `cards` (prévia e gravação) | só a carta afetada `rejected` em `cards.0.…`; a outra `accepted`/`imported` |
| import avulso | 400, `cards.0.card.abilities.0.effects.0.duration` |
| lote `collections` (prévia e gravação) | só a coleção afetada `rejected` em `collections.0.cards.0.card.…` |

## Observação
`GET /health` informa `contractVersion: "1.66"` (metadado desatualizado no backend; comportamento confere com a v1.70).

## Dependência do backend
Nenhuma. O backend copiou a v1.71 e corrigiu o `/health` para 1.71 (vale após reiniciar; ainda não conferido aqui).

## Commit sugerido
`docs/t-192 validate while source active in ability effects`
