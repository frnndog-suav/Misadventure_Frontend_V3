# 465 — ROADMAP: situações da FEAT-44 e do aditivo da mão da FEAT-11

2026-12-23 · FEAT-44, FEAT-11 · ROADMAP 1.106 · SPEC 2.135 (sem mudança) · CONTRATO 1.140 (sem mudança) · status: aguardando revisão

## Objetivo

Receber o ROADMAP v1.106 do backend, que só corrige situações, e conferir se ele diverge da SPEC-FRONTEND.

## Decisões

- FEAT-44 (IA de jogador mais forte) passa a `pronto` no backend (T-218 a T-224). A coluna do frontend continua `—`: a spec deixa a IA de jogador fora do escopo daqui e não tem REQ nem tarefa para essa FEAT.
- FEAT-11 aparece como `validado` nos dois lados, sem a ressalva do aditivo da mão. Combina com a spec (REQ-297, T-315 `[x]`), com o CONTRATO v1.132 e com o ROADMAP v1.95.
- Sem divergência com a spec, que não muda de versão.

## Passos

1. O autor copiou o `docs/ROADMAP.md` v1.106.
2. `git diff docs/ROADMAP.md`: mudaram só a versão, as linhas da FEAT-11 e da FEAT-44 e o histórico.
3. `diff` do roadmap e do contrato contra as cópias enviadas pelo autor: iguais.
4. Busca por FEAT-44, IA de jogador, T-315 e REQ-297 em `docs/SPEC-FRONTEND.md`.

## Arquivos

`docs/ROADMAP.md` (cópia do autor), `docs/devlog/`.

## Como verificar

`git diff docs/ROADMAP.md` mostra só as quatro mudanças acima. Nada muda no produto.

## Problemas

Nenhum.

## Checks

Revisão por leitura. Nenhum teste rodado: não houve mudança de código. A entrega da FEAT-44 é informação do backend (devlog 268 de lá) e não foi conferida daqui.

## Backend

Nenhuma pendência e nenhum Aviso de backend.

## Commit sugerido

`docs/sync roadmap feat-44 and feat-11 statuses`
