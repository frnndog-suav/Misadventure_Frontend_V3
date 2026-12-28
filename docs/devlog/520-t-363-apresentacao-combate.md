# 520 — Apresentação das transições do combate

2026-12-28 · T-363 · REQ-341 · D-183 · FEAT-50 (só visual, sem dependência) · spec v2.176 · contrato v1.166 · aguardando revisão

## O que mudou

- `combatPlayback.ts` transforma a resposta em quadros, a partir do estado anterior. Só usa valores recebidos (`targetHealth`, `actorHealth`); nada é calculado.
- A arena mostra um quadro por vez: balão, golpe até o alvo, dano, vida descendo e "Ciclo n". "Pular" vai ao estado recebido. Com movimento reduzido não há deslocamento.
- Durante a apresentação não há ação, e o cabeçalho, a recompensa e o resultado não se adiantam a ela.
- O combate do host passa na arena e não se repete em "Vezes dos ajudantes". A luta só da IA continua em textos.

## Problemas

- Quem recusou o convite deixaria de aparecer quando o combate começa direto: a arena mostra "Recusaram: …" antes do início.
- Combate que começa e acaba na revelação não tinha a carta carregada e pulava a apresentação: agora ela espera a carta.
- A fase do inimigo é oculta (REQ-338): o balão e o leitor de tela dizem só que mudou de fase.

## Como verificar

Atacar e acompanhar a vez do inimigo até o fim, depois repetir com "Pular". Recarregar a página: nada é repetido.

## Checks

Executados em conjunto para T-357 a T-363; resultados em [521](521-t-366-fechamento-fixes.md).

## Backend

Nenhuma dependência.

Commit sugerido: `feat/play combat transitions in the arena`
