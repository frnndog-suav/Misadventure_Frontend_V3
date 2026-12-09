# 305 — T-216: mesa do Editor

**Data:** 2026-12-09 · **Spec:** v2.06 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-222 (altera o REQ-166 e o REQ-174): a carta da mesa usa o frame compacto (bordas, cantoneiras, título e arte) e o menu do botão direito fica em coluna.

## O que foi feito
- `src/ui/CardFrame.tsx`: prop `compact`, que omite sub-linha, raridade, medalhão, ícones de atributo e caixa de texto.
- `src/lab/editor/CardTable.tsx`: a carta da mesa desenha `<CardFrame {...cardFace(card)} compact />` no lugar da imagem e do título. CSS órfão (`.card-table__art`, `.card-table__title`) removido de `EditorPage.css`.
- `EditorPage.css`: `.card-table__menu` em `flex-direction: column`.
- `src/mocks/handlers.ts`: com `?type=`, a coleção `fixture` devolve só as fixtures do tipo (D-111, decisão do autor).
- e2e `card-table.spec.ts`: as asserções da miniatura do REQ-192 (faixa com desfoque, `object-fit`) viraram as do frame compacto.

## Testes
`CardFrame.test.tsx` e `CardTable.test.tsx` (REQ-222); e2e novo em `tests/e2e/editor/card-enlarge.spec.ts` (menu em coluna).

## Problemas
- O e2e do REQ-169 (filtros) já era instável: o MSW ignorava `?type=` na coleção `fixture` e o teste só passava ao pegar "Carregando cartas…" (1/5 falhas na base, 4/5 com o frame). Corrigido no handler.
- Como na T-215, os e2e rodam com `VITE_USE_MOCKS=true` no ambiente, por causa do `.env.development.local` do autor.
- Na área `editor` inteira, os três primeiros testes de cada worker (REQ-156, REQ-158, REQ-168) falham por tempo no aquecimento do Vite, também na base, e passam isolados.

## Checks
format, lint, guarda, typecheck, unitários afetados (1514/1514), e2e `editor` 86/89 (as 3 falhas de aquecimento acima passam isoladas), `test:build`.

## Commit sugerido
`feat/t-216 compact card frame on editor table and column context menu`
