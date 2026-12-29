# 578 — Motivo da recusa do Reforço

2026-12-29 · T-409 · REQ-361 · SPEC-FRONTEND v2.230 · status: aguardando o backend

## Causa

Confirmada na API real (health 1.181), no grupo Batatinha: `POST …/combat/attack-boost-preview` com uma carta de `boostableCards` e os ids atuais do combate responde `409` com `combatDecisionPending`. O turno do humano aparece como decisão pendente do tipo `turn`, e a prévia do backend o trata como bloqueio. O pedido do frontend está certo. A correção é do backend, e a tela não contorna a recusa.

## O que mudou no frontend

- A recusa da prévia e do ataque mostra o motivo específico, no lugar de "Esta ação não é permitida agora.". Os textos ficam em `attackRefusal.ts`.
- Motivo sem texto próprio mantém a mensagem do backend. No ataque, um motivo que o cliente não conhece mostrava "Servidor indisponível."; agora também mostra a mensagem do backend.
- Nada é gasto numa recusa, e "Atacar sem reforço" continua possível.

## Como verificar

Num grupo com ajudante de IA, com o backend ainda sem a correção: aciono "Atacar", escolho uma carta e vejo "O combate está esperando outra decisão.". Depois da correção, a prévia do bônus aparece e o ataque com Reforço conclui.

## Falta

Validar na API real com ajudantes e mais de uma classe, depois da correção do backend.

## Checks

Tipos, lint, guarda, formatação, build, testes da arena, da partida e do contrato do Reforço, e o e2e do Reforço.

## Commit

`fix/t-409 show boost refusal reason`
