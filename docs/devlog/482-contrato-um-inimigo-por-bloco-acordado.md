# 482 — Contrato: um inimigo por bloco acordado

2026-12-24 · FEAT-04 / FEAT-13 / FEAT-31 · T-337 · SPEC 2.150 → 2.151 · CONTRATO 1.154 → 1.155 · ROADMAP 1.120 → 1.121 · status: concluída

## Objetivo

Conferir a revisão do backend (CONTRATO v1.154, README B.31 AE2) e fechar o acordo do aditivo "Um inimigo por bloco".

## Decisões

- **Aceito sem mudanças.** Os ajustes ficam no backend: limite de 1 a 99, índice do corpo enviado, conversão de todo o conteúdo gravado e contagem de inimigos diferentes.
- **`count` e `copyIndex` em respostas antigas:** os schemas de `src/api/` usam `z.object`, que descarta campos a mais. Basta a T-338 retirar os dois campos.
- **"Inimigos diferentes" (AE2):** nenhum texto ou tooltip do frontend explica a contagem. A ajuda do gatilho no Editor só fala da quantidade, então nada muda.

## Passos

1. Comparação dos três arquivos trazidos com os daqui: só mudou o que o backend descreveu.
2. Cópia dos arquivos; aditivo marcado `acordado` no CONTRATO 1.155 e linha no ROADMAP 1.121.
3. Spec: T-338 liberada, com os cuidados de validação.

## Arquivos

`docs/README.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md`, `docs/devlog/`.

## Como verificar

Em `docs/CONTRATO.md`, a seção "Um inimigo por bloco" está `acordado` e tem oito cenários.

## Problemas

- O cliente atual exige `count` e `copyIndex`: o backend novo quebra as cartas de combate e o combate até a T-338. O backend atual exige `count` ao salvar: o Editor da T-338 só salva inimigos no backend novo.
- O cenário 6 precisa de um save criado na versão atual do backend, antes da atualização.

## Checks

`npm run format:check`. A suíte não rodou: não houve mudança de código.

## Backend

Aviso de backend dado com CONTRATO v1.155 e ROADMAP v1.121.

## Commit sugerido

`docs/t-337 one enemy per block contract agreed`
