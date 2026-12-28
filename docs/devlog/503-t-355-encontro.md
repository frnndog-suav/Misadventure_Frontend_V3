# 503 — Encontro e inventário lateral

2026-12-27 · T-355 · REQ-328 · D-180 (revisão solo) · horas: null

Em FIXES/ponto8.mp4, entre 0 e 5 s, a rolagem alterna entre a carta e as ações. PartySession.tsx, RandomEventPanel.tsx e index.css agora mostram ambas sobre fundo desfocado, com equipamentos compactos e quatro entradas de inventário por página. O modal da exploração permanece disponível. O desfecho mantém a carta central e o retorno ao mapa. A luz da fase pulsa em amarelo, verde ou vermelho e fica estática com movimento reduzido.

Em handlers.ts e partyFixtures.ts, o MSW preserva o avatar do host por grupo na sessão da aba. Pico e Vigor representam os dois avatares de teste. A API real continua responsável pelo avatar da partida. randomEventFixtures.ts inclui um inventário com cinco itens.

Os testes em random-event.spec.ts e new-game.spec.ts falharam inicialmente pela ausência do inventário lateral e da imagem após criar o grupo. A medição do desfecho também revelou rolagem transitória de até 5 px, corrigida com entrada por opacidade. Passaram 49 testes Vitest e 11 cenários Chromium com MSW, incluindo pagamento, recompensa, desistência, retorno ao mapa, paginação, movimento reduzido e recarga do avatar.

Inspeção visual em 1280×720 com inventário vazio e cheio, carta e pagamento simultâneos, e êxito com retorno visível também em 2560×1440. Em 360×600 há rolagem para acesso ao conteúdo e persiste a sobreposição no cabeçalho já registrada em 502. Continua o aviso de chave repetida fixture.gray-harbor. Vite encerrado e porta 5173 liberada.

FIXES preservado até a validação integral dos oito pontos. T-356 não iniciada.
