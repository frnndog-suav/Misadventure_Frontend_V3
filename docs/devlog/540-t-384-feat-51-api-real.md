# 540 — FEAT-51 contra a API real

2026-12-29 · T-384 (parte da FEAT-51) · REQ-360 · SPEC-FRONTEND v2.199 · CONTRATO v1.177 · ROADMAP v1.148 · status: concluída

## Objetivo

Aplicar a entrega do backend (T-255, CONTRATO v1.176, ROADMAP v1.147) e validar os quatro cenários da FEAT-51 com o MSW desligado e a API em `http://localhost:3333` (health 1.176), no grupo "FEAT-51".

## Resultado

| # | Observado | Onde foi visto | Resultado |
| --- | --- | --- | --- |
| 1 | `200`: vida 7 → 10, Vigor 9 → 10, pontos 2 → 1; as mesmas 3 cartas na mão, deck 53, descarte 4 | "Só recuperar" na tela, com o grupo relido na API | passou |
| 2 | `409` `ACTION_NOT_ALLOWED`, `noActionPoints`, com 0 pontos; grupo idêntico depois | API | passou |
| 3 | `400` `ACTION_INVALID`, `unknownOption` em `option`; grupo idêntico depois | API | passou |
| 4 | Os três textos exatos | API e tela (tooltip de cada item em "Objetivos") | passou |

Também conferido:

- No cenário 1, só mudaram vida, Vigor, pontos, `revision` e `savedAt`.
- O ponto restante foi gasto com outro `none`, já com o Vigor cheio: `200`, vida 10 → 13, cartas iguais.
- Com 0 pontos, a tela não oferece "Recuperar"; por isso o cenário 2 foi por HTTP. O 3 também, porque a tela não envia opção desconhecida.

Nada foi corrigido.

## Limites

- A ordem do deck não é visível na API: só a quantidade foi conferida.
- O grupo é solo: ajudantes de IA e `Idempotency-Key` não foram exercitados. `none` com a vida cheia também não.
- O grupo foi consumido: está com vida 13/22 e 0 pontos. Repetir o cenário 1 exige recriá-lo.

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md`, este devlog e o índice. Nenhum arquivo de `src/` mudou.

## Checks

Testes, lint e build não rodaram: só documentos mudaram.

## Backend

FEAT-51 encerrada nos dois lados: o backend copiou o CONTRATO v1.177 e o ROADMAP v1.148 e o health responde 1.177. A T-384 continua aberta pela FEAT-53 e pela revisão dos textos de ajuda.

## Commit sugerido

`docs/validate feat-51 against real api`
