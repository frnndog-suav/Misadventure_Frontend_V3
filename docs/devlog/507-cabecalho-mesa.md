# 507 — Membros e pontos de ação

2026-12-27 · T-353 · REQ-326 · D-180 · horas: null

Retomada do ponto 6 de 505. Em src/index.css, até 40rem o cabeçalho usa uma coluna com identificação, relógio e ações em linhas separadas. FIXES preservado. Demais pontos fora desta etapa.

Em tests/e2e/party/party-session.spec.ts, a regressão falhou em 360×600 antes da correção e passou em 1280×720. Depois, os três cenários REQ-326 passaram em Chromium com MSW, incluindo o painel com movimento reduzido.

Inspeção visual em /grupo/party-os-teimosos a 360×600 confirmou Membros abaixo dos pontos, ao lado de Objetivos e Menu. Em 1280×720 as capturas do cabeçalho com e sem a regra foram idênticas. Vite PID 36940 encerrado e porta 5173 liberada.
