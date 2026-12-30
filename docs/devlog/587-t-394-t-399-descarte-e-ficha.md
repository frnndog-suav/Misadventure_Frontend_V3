# 587 — T-394 e T-399: descarte em carrossel e ficha do ajudante

**Data:** 2026-12-29 · **Spec:** 2.239 (D-204)

## O que mudou

- **Descarte (T-394).** A pilha se eleva e brilha com o ponteiro ou o foco e abre `DiscardViewer`: carrossel por `scroll-snap`, com a última carta no centro em toda abertura. Lê `attributeDiscardPile` (FEAT-57), opcional.
- **Fundo dos modais grandes.** `Modal` com `size="wide"` escurece e clareia o fundo em 220 ms.
- **Ficha do ajudante (T-399).** `HelperSheet` substitui a sequência de listas para os ajudantes. `MemberState` fica só com a ficha do próprio jogador, e a pasta em lista saiu.

## Problemas

- "Resistência" não cabia no título da carta reduzida: a fonte do título é menor nas duas telas.

## Como verificar

`DiscardViewer.test.tsx`, `PartySession.test.tsx` (REQ-44, REQ-45, REQ-145 e REQ-146) e `tests/e2e/party/sheets.spec.ts`. Visto em 1280×720 e 1920×1080.

## Dependência do backend

FEAT-57 no contrato v1.185, `acordado`. Falta validar contra o backend real.
