# 586 — T-387, T-395 a T-397 e T-413: Novo jogo, classe e build

**Data:** 2026-12-29 · **Spec:** 2.238 (D-203)

## O que mudou

- **Classe (T-387 e T-413).** Técnica embaixo de Atributos principais, separada por uma linha; Especializações na direita. Linha "Trava" na classe e nas especializações, com `lockMinimums` do catálogo. As três etapas usam as mesmas medidas, e a etapa ocupa a janela sem altura calculada à mão.
- **Quadro do atributo (T-395).** Deixa de seguir o ponteiro. Fica dentro do item da linha, então ponteiro e teclado chegam aos termos.
- **Linha de atributos (T-396).** Sai o círculo. Total grande, problemas junto dele e o motivo do botão desabilitado ao lado do botão. A trava não cumprida vira aviso.
- **Pilha (T-397).** `DeckPile`: um bloco por atributo na ordem da linha, porcentagem ao lado e o espaço que falta em cima.

## Problemas

- "Trava" e "Afinidade" no catálogo de termos passariam a ser destacadas em qualquer texto: `splitTerms` as deixa de fora.
- Com os nove atributos e dois problemas, a etapa passava 15 px em 1280×720: blocos da pilha mais baixos.

## Como verificar

`NewGame.test.tsx` e `tests/e2e/party/new-game.spec.ts`. Medido em 1280×720, 1920×1080 e 2560×1440.

## Dependência do backend

Contrato v1.185, `acordado`: `deckLockNotMet` fora das recusas e `lockMinimums` no catálogo. Falta validar contra o backend real.
