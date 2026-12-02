# 195 — Arte padrão "?" para carta sem imagem (FEAT-35)

- **Data:** 2026-12-02 · **Spec:** 1.53 (REQ-155, D-79) · **Contrato:** sem mudança (v1.44)

## Objetivo
Carta com `imageUrl: null`, ou com imagem que não carrega, mostra a arte padrão do autor (um "?" dourado) no lugar da moldura neutra.

## Decisões
- O substituto continua centralizado no `CardFrame` (`src/ui/cards/parts.tsx`), que usa o `RemoteImage`: todas as telas que mostram a arte de uma carta (mão, detalhe, catálogo, mercado, cofre, editor) passam por ele.
- O substituto agora é um `<img>` com `src/ui/cards/default-card-art.webp` e a classe `game-card-art--pending` (mantida para os seletores existentes). Uma falha da própria arte padrão não dispara nova troca, então não há loop.
- O avatar não muda (CONTRATO §2.19).

## Arquivos
`src/ui/cards/default-card-art.webp` (era `unknown.webp` na raiz), `src/ui/cards/parts.tsx`, `src/ui/cards/cards.css`, `src/ui/cards/CardFrame.test.tsx`, `tests/e2e/party/images.spec.ts`, `docs/SPEC-FRONTEND.md`.

## Verificação
- Typecheck, ESLint e client-guard limpos; unitários de `src/ui/cards` e do `CardForm`: 172 passaram (rodar com o caminho `D:\…` — em `/d/…` o vitest carrega duas vezes e toda suíte falha com "failed to find the current suite").
- e2e `images.spec` e `lab.spec` passaram. O `table.spec` tem 8 falhas que já existiam antes desta mudança (a região "Mapa" não aparece).
- Build: a imagem entra no `dist/` (~1 MB).
- Com o backend real: `GET http://localhost:3333/catalog/cards/fixture.blade-of-dusk` vem com `imageUrl: null`, e a carta aparece com o "?".

## Commit sugerido
`feat/default card art for cards without image`
