# 422 — T-290: fundo da carta de montaria

2026-12-21 · T-290 · REQ-242, REQ-167, D-154 · spec v2.87 · status: concluída (revisada pelo autor em 2026-12-21) · horas: null

## Objetivo

A carta de montaria passa a ter as mesmas camadas da carta de item no frame PSX. O fundo da carta (arte do autor) fica atrás e a arte da montaria fica na frente, inteira e centralizada. Filtros, animações e transições são os mesmos do item.

## Decisões (do autor, 2026-12-21, D-154)

- Sem arte ou com falha de carga: aparece só o fundo, como no item.
- A imagem foi movida de `docs/montaria.webp` para `src/assets/card-backgrounds/mount.webp`, sem cópia duplicada.
- O fundo vale só onde o item já tem fundo (frame PSX: mesa, mão, tabela e prévias). A visão detalhada antiga (`MountCard`/`FullCard`) não muda, como a do item.
- Implementação: o campo da face `itemCategory` passou a se chamar `artBackground` (`ItemCategory | 'mount'`). O frame tem um único mapa de fundos. As classes `.ma-item-background` e `.ma-item-art` continuam as mesmas, e por isso a montaria herda sem CSS novo a animação do REQ-167 (fundo gira em 60 s, arte oscila em 12 s, nada com movimento reduzido).

## Passos

1. Testes primeiro: `src/ui/CardFrame.test.tsx` (caso `mount` no `it.each` do REQ-242) e `src/ui/cards/cardFace.test.ts` (montaria entrega `artBackground: 'mount'`). Falharam: 9 e 2.
2. `git mv docs/montaria.webp src/assets/card-backgrounds/mount.webp`.
3. `src/ui/cards/cardFace.ts`: `artBackground` no item (categoria) e na montaria (`'mount'`).
4. `src/ui/CardFrame.tsx`: o mapa `artBackgrounds` inclui `mount`, e a prop passou a se chamar `artBackground`.
5. e2e: cenário novo em `tests/e2e/editor/card-table.spec.ts` (fundo de montaria na mesa e no visualizador, animação ao fixar e parada ao soltar).
6. Spec v2.87: REQ-242 e REQ-167 estendidos, D-154 e T-290.

## Arquivos

- Movido: `docs/montaria.webp` → `src/assets/card-backgrounds/mount.webp`
- Alterados: `src/ui/CardFrame.tsx`, `src/ui/cards/cardFace.ts`, `src/ui/CardFrame.test.tsx`, `src/ui/cards/cardFace.test.ts`, `tests/e2e/editor/card-table.spec.ts`, `docs/SPEC-FRONTEND.md`, `docs/devlog/README.md`

## Como verificar

- `npm run dev` → `/lab/editor?colecao=fixture`. "Cavalo de Arado" mostra o fundo de montaria. Ao fixar a carta, o fundo gira e a arte oscila. Ao soltar, o movimento para. Com movimento reduzido, a carta fica estática.
- A montaria com arte transparente deixa o fundo aparecer pelas áreas vazadas. Uma arte opaca no formato da carta cobre o fundo.

## Problemas

- Duas falhas em `src/lab/editor/CardForm.test.tsx` (REQ-232 "Ver" e REQ-204 "?" do encantamento) **já existiam**: também falham com a árvore limpa (`git stash`). Não têm relação com esta tarefa e ficaram como estavam.

## Checks

- Vitest: `CardFrame.test.tsx` e `cardFace.test.ts`, 92 de 92 passaram.
- Playwright: `card-table.spec.ts -g "REQ-242|REQ-167"`, 2 de 2 passaram.
- `npm run typecheck`, ESLint e Prettier dos arquivos alterados e `client-guard --all` passaram sem erros.

## Backend

Nenhuma dependência. O contrato não muda.

## Commit sugerido

`feat/t-290 mount card background behind centered art`
