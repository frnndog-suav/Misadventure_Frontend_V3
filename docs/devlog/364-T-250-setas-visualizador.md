# T-250 — Setas no visualizador

- Data: 2026-12-16
- Horas: null

O clique nas setas chegava ao grupo da carta. Em `CardViewer.tsx`, o visualizador agora ignora cliques em botões internos, inclusive no símbolo da seta. Clicar no corpo mantém o acesso às informações.

Em `CardViewer.test.tsx`, a regressão falhou com duas aberturas antes do ajuste. Depois passaram os 10 testes de CardViewer e CombatEventCard e a verificação de tipos.

Diagnóstico separado, sem alteração nos ícones: em teste temporário, ao trocar de três tipos Dracônico repetidos para um inimigo sem esse tipo, sobraram dois dragões. O React avisou sobre chaves repetidas em `CardFrame.tsx` (rótulo do ícone). Os dados da coleção da captura não foram verificados.
