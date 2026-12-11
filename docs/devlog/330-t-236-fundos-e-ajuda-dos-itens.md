# 330 — T-236: fundos e ajuda dos itens

**Data:** 2026-12-10 · **Spec:** v2.23 · **Requisito:** REQ-242 · **Horas:** `null`

Retomada do devlog 329. O adaptador `src/ui/cards/cardFace.ts` entrega a categoria ao frame compartilhado. `src/ui/CardFrame.tsx` e `src/ui/CardFrame.css` sobrepõem a arte centralizada e sem recorte aos oito fundos fornecidos em `FIXES`, copiados para `src/assets/item-backgrounds/`. Sem arte ou em caso de falha no carregamento, aparece o fundo da categoria.

Em `src/lab/editor/CardForm.tsx`, os campos de preço de estoque, lote e coleção do booster usam a ajuda existente do Editor. Os exemplos mostram o fator e o arredondamento do preço no Mercado, a quantidade por lote na compra e na venda e a seleção de cartas publicadas elegíveis ao abrir um booster. A etapa preserva o contrato v1.90.

Os testes em `src/ui/CardFrame.test.tsx` e `src/lab/editor/CardForm.test.tsx` falharam inicialmente pela ausência das camadas e da ajuda. No Chromium, a captura da área de arte transparente coincidiu com a captura do fundo sozinho, e a arte opaca na proporção da área produziu a mesma imagem sobre dois fundos diferentes. O Vite de teste foi encerrado e a porta liberada.

Passaram os 306 testes dos seis arquivos afetados, cobrindo o adaptador da face, os frames e o formulário, a tabela e o visualizador do Editor. O teste de validação do lote confirma que a mensagem de erro continua na descrição acessível junto com a ajuda. Também passaram o typecheck, o ESLint e o Prettier dos arquivos alterados verificados e `git diff --check`.

Na revisão visual da T-237, abrir um item no Editor, alternar a categoria e conferir o fundo na prévia. Com arte transparente, o fundo deve aparecer pelas áreas vazadas. Com arte opaca na proporção da carta, o fundo deve ficar coberto. Ao remover a arte, deve aparecer o fundo da categoria. Conferir a ajuda dos três campos com foco pelo teclado.
