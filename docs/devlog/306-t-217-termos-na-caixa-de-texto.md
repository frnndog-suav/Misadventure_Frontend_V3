# 306 — T-217: termos na caixa de texto

**Data:** 2026-12-09 · **Spec:** v2.07 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-223: no frame da carta, os termos do catálogo (`src/ui/terms.ts`) no texto das habilidades e dos efeitos aparecem com o destaque de termo e um tooltip.

## O que foi feito
- `src/ui/terms.ts`: termos `vigor` e `power` (README 7.2 e 17).
- `src/ui/splitTerms.ts`: separa o texto em trechos comuns e termos (nome com a inicial maiúscula, palavra inteira, o mais longo primeiro).
- `src/ui/TermText.tsx`: desenha os termos com a classe `term` e o `Tooltip` em portal.
- `src/ui/CardFrame.tsx`: `ma-ability-text` e `ma-effect-body` usam `TermText`.
- `src/ui/Term.test.tsx`: a lista fixa do catálogo passou a incluir `vigor` e `power`, como pede o REQ-223.

## Decisões
D-112.

## Testes
`TermText.test.tsx` (REQ-223: separação, minúscula/palavra parcial, termo de várias palavras, tooltip, frame); e2e `tests/e2e/editor/card-viewer.spec.ts` (REQ-223, Tônico de Força).

## Problemas
- Não há Python na máquina; as edições foram feitas com o Edit e com Node.
- Uma rodada do Vitest com três arquivos falhou com "failed to find the current suite" no `vitest.setup.ts`; repetida, passou. Instabilidade do ambiente, não do código.

## Checks
format, lint, guarda, typecheck, unitários afetados (34 arquivos, 1035/1035), e2e `card-viewer` 4/4, `test:build`.

## Commit sugerido
`feat/t-217 highlighted terms in card text box`
