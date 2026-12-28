# 499 — Classe sem rolagem

2026-12-27 · T-351 · REQ-324 · D-180 (revisão solo) · horas: null

NewGameClass.tsx agrupa o resumo e as especializações. NewGame.css os posiciona lado a lado desde 1280×720, com as classes à direita conforme FIXES/ponto4.png. Em janelas menores, os detalhes continuam roláveis, com altura mínima para acesso em telas baixas.

Em tests/e2e/party/new-game.spec.ts, REQ-324 falhou primeiro com 519 px de excesso no Guerreiro. Depois, Guerreiro e Ladino couberam em 1280×720 com a navegação visível. Passaram 70 testes de NewGame.test.tsx e 16 cenários no Chromium com MSW, incluindo Voltar ao topo em 1280×520 e movimento reduzido. ESLint e formatação conferidos.

Inspeção visual em 1280×720 e 1280×520. Para aproximar a referência, também simulei 12 opções e descrições maiores no DOM. Em 2560×720 havia 52 px de excesso na página. Após limitar a fonte pela altura e retirar a reserva do status vazio, página e detalhes sem rolagem em 1280×720, 1440×900, 1920×1080, 1920×720 e 2560×720. Em 390×640, rolagem vertical disponível sem excesso horizontal. O MSW tem duas classes. Catálogo real não verificado. Vite encerrado e porta 5173 liberada.

Retomada na T-352. Preservar FIXES até concluir os oito pontos.
