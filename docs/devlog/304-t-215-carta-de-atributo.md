# 304 — T-215: carta de atributo e visualizador

**Data:** 2026-12-09 · **Spec:** v2.05 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-221 (altera o REQ-197 e o visualizador do REQ-167): a carta de atributo fica só com arte, bordas e os ícones dos atributos; o visualizador do Editor perde "Dados completos" e mostra o id e a situação logo abaixo do frame.

## O que foi feito
- `src/ui/cards/cardFace.ts`: campo `attributeIcons` (id e nome); a carta de atributo deixa de entregar "Fornece", efeitos e sabor, então o frame não tem caixa de texto.
- `src/ui/CardFrame.tsx` e `CardFrame.css`: coluna `.ma-attribute-icons` logo depois do cabeçalho, à esquerda, cada ícone com `Hint` (tooltip e nome acessível).
- `src/ui/attributeIcons.ts`: mapa de ícones extraído do `AttributeCard`, que passa a importá-lo.
- `src/lab/editor/CardViewer.tsx`: sem `<details>` "Dados completos"; id e depois situação. CSS órfão removido de `EditorPage.css`.
- `tests/e2e/lab/lab.spec.ts`: apagados os e2e que liam a face detalhada no visualizador (REQ-28, 48, 53, 72, 78, 83) e o helper `fullFace`; o REQ-90/91 ficou só com valores e doação (D-110, decisão do autor).
- Instruções de commit (CLAUDE.md, skills `tarefa`, `registrar-etapa`, `retorno-backend`, `visual` e agentes `client-dev`, `ui-dev`, `ux-designer`, `motion-dev`): a mensagem sugerida passa a ser **em inglês**. O formato antigo (`tipo/descrição curta em minúsculas`) não dizia o idioma e puxava o português.

## Testes
`cardFace.test.ts`, `CardFrame.test.tsx`, `CardViewer.test.tsx` (REQ-221); e2e novo em `tests/e2e/editor/card-viewer.spec.ts`.

## Problemas
O `.env.development.local` do autor tem `VITE_USE_MOCKS=false` (validação da FEAT-40), e o Playwright reaproveita esse ambiente: sem o MSW, o Editor fica em "Servidor indisponível". Os e2e rodaram com `VITE_USE_MOCKS=true` no ambiente (30/30). Na primeira rodada, 3 falharam por tempo no aquecimento do Vite e passaram na seguinte.

## Checks
format, lint, guarda, typecheck, unitários afetados (980/980), e2e afetados (30/30), `test:build` (laboratório fora do release).

## Commit sugerido
`feat/t-215 attribute card icons and viewer without full data`
