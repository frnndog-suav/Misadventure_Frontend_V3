# 501 — Objetivos por membro

2026-12-27 · T-353 · REQ-326 · D-180 (revisão solo) · horas: null

Em FIXES/ponto6.png, o nome se repetia em cada linha. Objectives.tsx e index.css agrupam as contagens por membro e encerram o painel monoespaçado com o histórico e os passos de Party.objectives. Sem somar inventários. As dicas de item, zona e chefe usam a negociação e as condições reveladas. O contrato não indica locais de obtenção dos itens. PartySession.tsx ativa a saída animada opcional de Popover.tsx. O painel fica inerte ao fechar e ambas as animações respeitam movimento reduzido.

PartySession.test.tsx falhou primeiro pela ausência das regiões por membro. Conferidos dois membros com contagens divergentes e a ocultação de zona e chefe. Passaram 28 testes de objetivos e overlays, TypeScript, ESLint e Prettier.

Quatro cenários de party-session.spec.ts passaram no Chromium com MSW. Inspeção do painel com Lia em 1280×720 e 360×600, sem rolagem horizontal. Dicas ao foco e cursor, saída por Escape e movimento reduzido na janela estreita. Corrigido o sublinhado que atingia a dica. Durante os cenários de conclusão houve avisos de navegação sem handler MSW e chave duplicada fixture.old-mine. Vite encerrado e porta 5173 liberada.

Retomada na T-354. Preservar FIXES até validar os oito pontos.
