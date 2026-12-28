# 515 — Novo jogo: classe e build

2026-12-28 · T-358 · REQ-331 e REQ-332 · D-183 · FEAT-50 (só visual, sem dependência) · spec v2.176 · contrato v1.166 · aguardando revisão

## O que mudou

- Etapa Classe: o painel ocupa a altura até a navegação, com mais espaço entre textos, seções e atributos. O divisor vertical das especializações vale também na linha de baixo.
- Etapa Build: modificadores base na altura do nome da classe, no lado oposto, numa linha só e sem moldura.

Arquivos: `NewGame.css`, `NewGameClass.tsx`, `NewGameBuild.tsx`, `tests/e2e/party/new-game.spec.ts`.

## Como verificar

Novo jogo, etapas Classe e Build, em 1280×720: sem rolagem da página.

## Checks

Executados em conjunto para T-357 a T-363; resultados em [521](521-t-366-fechamento-fixes.md).

## Backend

Nenhuma dependência.

Commit sugerido: `feat/rework class and build steps layout`
