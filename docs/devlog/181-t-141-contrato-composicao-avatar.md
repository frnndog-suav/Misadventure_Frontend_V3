# 181 — Contrato da composição e do avatar

- **Data** 2026-12-01
- **Status** T-141 aguardando o backend · REQ-151, REQ-152 · FEAT-34
- **Documentos** spec v1.41: T-141 `[x]`. Contrato v1.34 (FEAT-34 `proposto (FE)`, glossário §2.19). ROADMAP v1.25 (FEAT-34 criada no Momento 2).

## Objetivo

Propor ao backend o formato da composição de cada modificador (REQ-151) e da galeria de avatares com o id escolhido (REQ-152).

## Decisões (autor, 2026-12-01)

- Parcela da composição: `{ label, operation: 'add' | 'multiply', amount }`, na ordem de aplicação. O frontend só formata o sinal ("+3", "×1,10"). Alternativa descartada: valor em texto pronto.
- Galeria: `GET /catalog/avatars` → `{ id, name }[]`; `avatarId?` na criação, validado (`PARTY_INVALID` `unknownAvatar`); `PartyMember.avatarId: string | null`. Alternativa descartada: lista só no frontend, sem validação no backend.
- Rótulos e números exatos dos cenários de composição ficam para o backend confirmar a partir do README 7.4.

## Arquivos

- `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md`.

## Como verificar

Ler `docs/CONTRATO.md` §2.19 e a seção "FEAT-34". Sem código.

## Backend

Aviso de backend: levar o CONTRATO v1.34 e o ROADMAP v1.25; a T-142 espera "acordado".

## Commit sugerido

`docs/feat-34 contract proposal`
