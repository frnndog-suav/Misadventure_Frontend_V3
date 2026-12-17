# 378 — UX: seções da carta de equipamento

Data: 2026-12-17

## Objetivo

Reorganizar a face da carta de equipamento (pedido do autor):

- modificadores saem da caixa de texto e vão para a lateral esquerda, sob a caixa de título, um sob o outro (mesmo tamanho dos ícones da carta de atributo);
- classes acima das habilidades;
- refino e encantamento numa seção própria, abaixo das habilidades e efeitos;
- destaque com tooltip em Classes, Refino e Encantamento.

## Arquivos

- `src/ui/cards/cardFace.ts`: `modifierIcons`, `classText`, `upgradeText` (equipamento deixa de usar `modifiersLine`).
- `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css`: coluna de `ModifierIcon` (o 1º com "(principal)" no tooltip), linha de classes, seção "Refino e encantamento".
- `src/ui/terms.ts`: termos `playerClass`, `refinement`, `enchantment` (ids do CONTRATO §2). Textos aprovados pelo autor em 2026-12-17; "efeito" = tipo de slot de encantamento (confirmado).
- Testes: `cardFace.test.ts`, `Term.test.tsx`.

## Verificação

Typecheck, lint e guarda limpos; testes de `src/ui/cards`, `CardFrame`, `Term`, `TermText`: 232 passaram.
Falha pré-existente (também sem esta mudança): `CardForm.test.tsx` › "zona com ferreiro abre com o encantamento de elemento…".

## Commit sugerido

`style/equipment card modifier column and upgrade section`
