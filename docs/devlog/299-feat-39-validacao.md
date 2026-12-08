# 299 — Validação da FEAT-39 contra o backend real

**Data:** 2026-12-08 · **Contrato:** v1.80 · **Roadmap:** v1.54

## Objetivo
Rodar os cenários da FEAT-39 contra a API real depois que o backend criou os dados pendentes (`test/prepare-feat-39.cjs`).

## Como foi verificado
Chamadas HTTP (curl) em `http://localhost:3333` (health `1.78`):
- `GET /catalog/classes`: warrior com afinidades (`strength`/`endurance` essenciais), descrição, ambientação e as 4 especializações (knight, guardian, berserker, duelist) com textos.
- `build-check`: 60 → sem issues; 40 → `deckTooSmall`; com `fixture.strength-exclusive` → `notStandardBasic` com `cardId`; `{build:3}` → `notArray`; `copies:-1` → `build.0.copies`/`notNonNegativeInteger`; mage → 404; `standardBasics` com as 3 básicas.
- `POST /parties`: build 40 → `PARTY_INVALID`/`deckTooSmall`; build 60 → deck + mão = 60; avatar enviado aceito.
- Uploads: PNG → `origin: "uploaded"`; texto → `ASSET_INVALID`.
- Preferências: sem preferência → URL da capa da `fixture`; PUT com imagem enviada → URL dela; `"nope"` → `PREFERENCES_INVALID` com `{ field, reason }`; voltou a `null` no fim.
- `GET /player/map-backgrounds`: capa com `origin: "collectionCover"`.

## Não rodado
Upload de 3 MB e o caso sem capas (pede outro conteúdo). A imagem da capa dá 404 no nginx (aviso do backend); só o valor do campo foi conferido.

## Commit sugerido
`chore/feat-39 validada contra o backend real`
