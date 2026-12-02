# 196 — Atalho para o laboratório na tela inicial

- **Data:** 2026-12-02 · **Spec:** 1.54 → 1.55 (REQ-160, D-24, D-80 planejada) · **Contrato:** sem mudança (v1.44)

## Objetivo
Link "Laboratório" na navegação "Campanha" da tela inicial, só no build de dev. Junto, a spec 1.54 planejou a reorganização do laboratório em abas (REQ-161 a REQ-163, D-80, T-154 e T-155).

## Decisões
- O link mora em `src/lab/labLink.tsx` e é entregue por `src/main.tsx` (import dinâmico atrás de `import.meta.env.DEV`) ao `App` pela prop `devNav`, como as rotas de dev (D-24). Assim o `App` não importa `src/lab/` e o texto "Laboratório" não entra no `dist/`.
- Visual: classe `campaign-secondary` (contorno), para não competir com "Novo jogo"; a `nav` da tela inicial ganhou `gap`.
- O código foi feito antes da spec (pedido direto do autor, commit `3aff60f`); a T-153 registrou o REQ, acrescentou o unitário e renomeou o e2e para REQ-160. Por isso os testes já nasceram verdes (não houve passo "red").
- Controle de quem vê o link: FEAT-25 (D-07).

## Arquivos
`src/lab/labLink.tsx`, `src/main.tsx`, `src/App.tsx`, `src/App.test.tsx`, `src/index.css`, `tests/e2e/lab/lab.spec.ts`, `docs/SPEC-FRONTEND.md`.

## Verificação
- Typecheck, ESLint, Prettier e client-guard limpos; unitários afetados: 450 passaram (`App.test.tsx`: 11).
- `npm run test:build`: "REQ-05 ok: o build de release não contém o laboratório."
- e2e `lab.spec` (REQ-05 e REQ-160): 2 passaram.

## Commit sugerido
`docs/t-153 lab shortcut spec and tests`
