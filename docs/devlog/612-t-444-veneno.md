# 612 — T-444 — Veneno do Toxicologista no início do turno

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.259 · CONTRATO 1.220 · ROADMAP 1.192 · Horas `null`

## Conferência na tela

Chrome a 1440 × 900, sem MSW, contra http://localhost:3333 (API 1.219). Campanha isolada `06b393ef-5ccd-4a95-b097-57b9f45ca5dd`, ciclo 3. Selecionei Alvo 1 e usei Atacar com Lia.

1. O golpe levou o alvo de 484 a 479 PV. A tela mostrou −5.
2. O aviso de início do turno de Alvo 1 apareceu com 479 PV.
3. A tela mostrou −3 e “Alvo 1 perdeu 3 de vida · 476 PV”. A resposta de combatAttack (HTTP 200) trouxe combatHealthChanged com amount −3 e targetHealth 476 após combatTurnStarted.
4. No ciclo 4, o alvo continuava com 476 PV e dois turnos de veneno. O dano entrou uma única vez.

## Resultado

Lote 7 validado após a correção T-322 do backend. Os demais cenários do lote 7 e os lotes 4, 5, 6, 8 e 9 passaram na API 1.218 (devlog 611). T-444 concluída. Sem mudança de formato ou de código do cliente.
