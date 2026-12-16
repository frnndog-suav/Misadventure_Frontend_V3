# T-250 — Setas na carta ampliada

- Data: 2026-12-16
- Horas: null

Em `CardEnlargement.tsx`, o diálogo ignora cliques nos botões internos e em seus símbolos. Assim como o alternador de arte, as setas funcionam sem fechar a ampliação.

Em `CardTable.test.tsx`, o clique no símbolo chamava o fechamento uma vez antes da correção. A regressão verifica avanço, retorno e fechamento pelo corpo da carta. Passaram os 29 testes de CardTable e CombatEnemyCarousel.
