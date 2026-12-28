# 506 — Dicas dos atributos da build

2026-12-27 · T-348 · REQ-321 · D-180 · horas: null

Somente o ponto 1 da revisão 505. NewGameBuild solicita ao Tooltip o posicionamento lateral em relação ao círculo inteiro. Os demais usos mantêm a posição padrão. FIXES preservado.

Em new-game.spec.ts, os dois testes novos falharam antes da correção em 1280×720. A dica de Força cobria +1, total e mínimo. A de Destreza invadia o rodapé. Após a correção, as dicas ficaram inteiras na janela, sem interceptar os textos, avisos ou rodapé, inclusive com Enter duas vezes e Delete duas vezes.

Inspeção das capturas em Chromium com MSW a 1280×720, cerca de 150 ms após a ação. No Guerreiro, clique com o cursor em Força mostrou 61 e +1 verde. No Ladino, Enter e Delete em Destreza mostraram o retorno a 60 cartas e −1 vermelho. Voltar, etapas e Criar grupo ficaram visíveis em ambos.

Playwright 4/4 (REQ-321 e REQ-293), incluindo encaixe da build em 720, 900 e 1080 px de altura. Vitest 16/16 selecionados (REQ-321 e REQ-137). Prettier passou. Vite PID 22580 encerrado e porta 5173 liberada. Demais pontos de 505 sem alteração.
