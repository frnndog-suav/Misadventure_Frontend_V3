# 388 — T-268 · Validação da FEAT-41 · 2026-12-17

FEAT-41, REQ-264 a REQ-266. Contrato v1.100 (`validado`), roadmap v1.65, spec v2.65.

## Como foi verificado

Backend em `http://localhost:3333` (`CONTENT_DIR=test/fixtures/content`, `LAB_ENABLED=true`), MSW desligado, chamadas HTTP por script Node no scratchpad (fora do repositório).

- Primeira rodada (health 1.95): cinco cenários passaram (Estado inicial, Realinhar, Recusas, Índice inválido, Laboratório). Dois divergiram do texto do contrato v1.98: "Falha" fazia PATCH `realignThreshold: 21` no meio da partida, mas o grupo usa a configuração de quando foi criado (CONTRATO, FEAT-14 e FEAT-15); "Formato" esperava `notNonNegativeInteger` para `modifierIndex` ausente e o backend devolve `required`. Aviso levado ao backend.
- Retorno do backend (CONTRATO v1.99, health 1.99): os dois cenários foram corrigidos no contrato. Rodados de novo: grupo novo com `realignThreshold: 21` → 200, `success: false`, roll 1–20, ouro 300→250, minério 2→1, estado de `B` igual; `modifierIndex` ausente → 400 `required`, `-1` → 400 `notNonNegativeInteger`.
- Grupos de teste apagados e laboratório restaurado aos padrões.

## Alinhamento

O MSW (`src/mocks/handlers.ts`) e o teste REQ-265 de `src/api/blacksmith.test.tsx` seguiam o texto antigo; passam a devolver e esperar `required` para `modifierIndex` ausente. O CONTRATO.md recebido do backend ainda estava em v1.98: as mudanças da v1.99 foram aplicadas aqui conforme o aviso.

## Commit sugerido

`feat/t-268 feat-41 validated against real backend`

Horas em `null`.
