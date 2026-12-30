# 596 — UX — Título inteiro na carta do combate

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.243 (REQ-311) · CONTRATO 1.193 · Horas `null`

## Problema

Na carta do palco de combate, o título que não cabia numa linha ficava cortado ("COROA NO ESC") e só aparecia inteiro ao passar o mouse (REQ-220).

## Decisão

Reaproveitar a regra da T-406, que já mostrava o nome inteiro na carta do evento aleatório. Em `src/index.css`, ela passou a valer também no combate, no recrutamento e no resultado do combate. O título quebra em linhas quando preciso. Nesses lugares saiu também o esmaecido da borda, que apagava a última letra. Nas outras cartas, o título continua deslizando ao passar o mouse.

## Como verificar

Num combate, a carta à esquerda mostra o título inteiro. Conferido na campanha "FEAT-59 Laudo em Branco", com a API real, em 1280 × 720, 1600 × 900 e 2560 × 1440, com "Coroa no Escuro" e com um título mais longo que os publicados.

`npx playwright test tests/e2e/party/arena.spec.ts -g "REQ-311"`

## Backend

Nenhuma dependência.

## Commit sugerido

`fix/show the whole card title in combat`
