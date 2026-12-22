# 442 — T-308 — Validação do conteúdo padrão das classes

2026-12-21 · FEAT-39 · REQ-289 (2º e 3º critérios) · concluída

## Objetivo

Validar contra o backend real o Aditivo FEAT-39 "Conteúdo padrão das classes" (CONTRATO v1.127, `implementado (BE)`).

## Passos

- Copiados os arquivos do backend: CONTRATO v1.127 e ROADMAP v1.90.
- `GET http://localhost:3333/health` → `contractVersion: "1.127"`.
- `GET /catalog/classes`: 12 classes de `base`, `description` string (194 a 332 caracteres), 4 especializações cada.
- `warrior`: knight, barbarian, swordsman, gladiator; `barbarian` adicional `spirit`, reforça `strength` e `endurance`. `rogue.assassin` adicionais `intelligence` e `luck`.
- Resposta real aceita por `classDefinitionSchema` (teste descartável, apagado).
- Autor: `description` de `mage` editada no Editor permaneceu após reiniciar o backend; texto original restaurado.
- Autor: as 12 classes conferidas na etapa Classe do Novo jogo com MSW desligado.

## Arquivos

- `docs/CONTRATO.md` v1.128 (aditivo `validado`), `docs/ROADMAP.md` v1.91, `docs/SPEC-FRONTEND.md` v2.107 (T-308 `[x]`).

## Backend

Nada pendente. Levar CONTRATO v1.128 e ROADMAP v1.91.

## Commit sugerido

`docs/t-308 validate default class content`
