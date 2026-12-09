# 302 — T-213: ícones da interface

**Data:** 2026-12-09 · **Spec:** v2.03 · **Contrato:** v1.82 (sem mudança)

## Objetivo
Abrir a revisão do autor de 2026-12-09 (pasta `FIXES/`) e trocar o "?" em texto pela imagem de ajuda do autor (REQ-219, D-108).

## O que foi feito
- Planejamento da revisão na spec v2.02: REQ-219 a REQ-227, D-108, T-213 a T-221. Regra de movimento por partes (REQ-227) na skill `/tarefa` e no agente `ui-dev`.
- Ícones copiados de `FIXES/` com os nomes dos identificadores do contrato: `src/assets/abilities/{targeted,projectile,area,continuous,channeled,passive,recharge}.png` (usados a partir da T-214) e `src/assets/ui/help.webp`. Os `.jpeg` não foram copiados. Os 12 avatares são idênticos aos de `assets-src/avatars/`.
- `src/ui/HelpIcon.tsx` (imagem decorativa, `alt=""`). Ela é usada no `HelpBadge` e nos "?" de `CardForm` (lista e Criatura), `CollectionPage`, `CollectionsSection` (mesa) e `LabPage`. Todos usam a classe `help-badge`, agora sem borda nem fundo, porque o círculo já vem na imagem.
- A ajuda de "Criatura" deixou de ser um parágrafo que abre no clique e virou um tooltip (foco ou hover). Os "?" com popover continuam abrindo no clique (D-108 item 9).

## Testes
- `HelpBadge.test.tsx`: REQ-219 (imagem, sem caractere "?").
- `CardForm.test.tsx`: ajuda de Criatura por foco, com o tooltip.
- `tests/e2e/editor/card-form.spec.ts` (REQ-177): imagem e tooltip ao passar o mouse.

## Problemas
O e2e do editor não rodou contra o MSW: o Playwright reaproveita o `npm run dev` já aberto (`reuseExistingServer`), que estava ligado ao backend real. Os testes 544, 613 e 676 travam ao procurar "Coleção de Teste", também sem as mudanças desta tarefa.

## Commit sugerido
`feat/t-213 icones da interface e ajuda em imagem`
