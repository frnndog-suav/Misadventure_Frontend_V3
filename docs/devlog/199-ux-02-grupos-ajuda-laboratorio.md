# 199 — UX-02: acabamento dos grupos, da busca e do "?" no laboratório

- **Data:** 2026-12-02 · **Spec:** sem mudança · **Contrato:** sem mudança (v1.44)

## O que mudou
Só `src/lab/LabPage.css` (T-155, REQ-162): `.lab-group` com borda e título em negrito; `.lab-help` com área mínima de 24×24 px e foco visível (`--color-focus`, mesmo padrão do editor); nos quadros de "Comportamento", a `legend` flutua (`:has(+ .lab-help)`) para o "?" ficar na linha do título, sem entrar na `legend`.

## Decisão
Legenda flutuante: o "?" fica ao lado do título sem mudar o DOM. Desvantagem: a legenda sai da borda do fieldset; sem suporte a `:has()`, o "?" cai para baixo do título. Aceito por ser ferramenta de dev; não é decisão durável (sem D-xx).

## Verificação
ESLint e Prettier limpos; unitários de `src/lab/`: 338 passaram; e2e `lab` com `VITE_USE_MOCKS=true`: 47 passaram. Não conferido a olho no navegador.

## Commit sugerido
`style/lab groups search and help button finish`
