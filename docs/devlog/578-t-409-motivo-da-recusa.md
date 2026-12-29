# 578 — Motivo da recusa do Reforço

2026-12-29 · T-409 · REQ-361 · SPEC-FRONTEND v2.231 · status: aguardando revisão

## Causa

Confirmada na API real (health 1.181), no grupo Batatinha: `POST …/combat/attack-boost-preview` com uma carta de `boostableCards` e os ids atuais do combate responde `409` com `combatDecisionPending`. O turno do humano aparece como decisão pendente do tipo `turn`, e a prévia do backend o trata como bloqueio. O pedido do frontend está certo. A correção é do backend, e a tela não contorna a recusa.

## O que mudou no frontend

- A recusa da prévia e do ataque mostra o motivo específico, no lugar de "Esta ação não é permitida agora.". Os textos ficam em `attackRefusal.ts`.
- Motivo sem texto próprio mantém a mensagem do backend. No ataque, um motivo que o cliente não conhece mostrava "Servidor indisponível."; agora também mostra a mensagem do backend.
- Nada é gasto numa recusa, e "Atacar sem reforço" continua possível.

## Como verificar

Num grupo com ajudante de IA, na sua vez no combate: aciono "Atacar", escolho uma carta, vejo a prévia do bônus e concluo com "Atacar com reforço".

## Validação na API real

O backend entregou a correção (T-259 de lá). Três grupos temporários, cada um com três ajudantes no combate, pela tela e com o MSW desligado:

| Classe | Prévia | Ataque |
| --- | --- | --- |
| Guerreiro | +20%, 6 → 7 | `200`, "Reforço +20%", mão 7 → 6, descarte 1 |
| Mago | +10%, 4 → 5 | `200`, "Reforço +10%", mão 7 → 6, descarte 1 |
| Ladino | +10%, 5 → 6 | `200`, errou o golpe e gastou a carta, como manda a regra |

Com o turno antigo, a resposta real `combatDecisionExpired` mostrou "O combate mudou. Escolha o ataque de novo.", com "Atacar sem reforço" ativo. No grupo Batatinha só a prévia foi pedida, pela API: +20%, 6 → 7. As outras nove classes não foram testadas. Os grupos temporários foram apagados.

O backend também confirmou os dois esclarecimentos do CONTRATO v1.185 e entregou o Ferreiro Arcano com o id `arcane-smith`, que não foi conferido daqui.

## Checks

Tipos, lint, guarda, formatação, build, testes da arena, da partida e do contrato do Reforço, e o e2e do Reforço.

## Commit

`fix/t-409 show boost refusal reason`
