# 295 — T-208 — Imagens leves no frontend

- **Data** 2026-12-08 · **Spec** v1.97, REQ-217 (parte sem contrato), D-104 · **Contrato** sem mudança.

## Objetivo

Deixar as telas com muitas artes mais leves sem depender do backend: carregar sob demanda, decodificar fora da thread principal, reservar dimensões e não renderizar o que está fora da tela (REQ-217). A `thumbnailUrl` (FEAT-40) fica para a T-212.

## Decisões

D-104: `loading="lazy"` e `decoding="async"` no `RemoteImage` (toda arte do backend passa por ele); `content-visibility: auto` na moldura `.ma-card-root`, que já reserva o tamanho pela proporção 848/1264. Sem lib de virtualização.

## O que mudou

- `src/ui/RemoteImage.tsx`: atributos `loading` e `decoding`.
- `src/ui/CardFrame.css`: `content-visibility: auto` em `.ma-card-root`.

## Arquivos

`src/ui/RemoteImage.tsx`, `src/ui/CardFrame.css`; testes: `src/ui/RemoteImage.test.tsx`, `tests/e2e/party/images.spec.ts`.

## Como verificar

- `npx vitest run src/ui/RemoteImage.test.tsx`
- `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/images.spec.ts -g "REQ-217"`

## Problemas

- O `.env.development.local` do autor tem `VITE_USE_MOCKS=false`; os e2e precisam de `VITE_USE_MOCKS=true` no ambiente.
- O e2e "REQ-155: carta com imageUrl mostra a imagem na mão e no detalhe" falha também sem a mudança (3 de 3 com `git stash`; intermitente com ela). Fora do escopo.

## Checks

client-guard limpo, typecheck, lint e format:check ok; `npx vitest run src/ui` 189/189; e2e images, table, hud e random-event: 30 ok, 1 falha anterior (REQ-155).

## Backend

Nenhuma dependência nesta parte. A `thumbnailUrl` (FEAT-40, `acordado`) entra na T-212.

## Commit sugerido

`feat/t-208 light images`
