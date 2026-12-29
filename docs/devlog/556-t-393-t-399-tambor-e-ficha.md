# 556 — T-393 e T-399 — Tambor de quem joga e ficha do ajudante de IA

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.212 · Item 12 da revisão de voz · T-393 revista, T-399 aberta

O autor sentiu falta do componente do cabeçalho que mostrava de quem era a vez. Era a esteira do REQ-144 ([T-135](174-t-135-relogio-da-vez.md)), retirada na [T-359](516-t-359-cabecalho-mapa-zona.md). Ele volta como um tambor com giro em profundidade. Os critérios estão na [T-393](../SPEC-FRONTEND.md#critérios-da-t-393) e na [T-399](../SPEC-FRONTEND.md#critérios-da-t-399).

## Decisões aprovadas pelo autor

- Giro de tambor, e não o movimento antigo de subir uma linha. Só nomes, sem avatares. Visual marcante para quem joga.
- O tambor não aparece no combate. Com isso, a ficha de um ajudante não abre durante o combate.
- O nome do grupo fica acima do tambor. O botão com a lista de membros sai.
- Com mais de três participantes, o tambor gira pela roda do mouse ou pelo teclado e volta sozinho. Rejeitado: mostrar os seis de uma vez, pela altura.
- O próprio nome abre a ficha completa atual. Rejeitado por ora: um botão só para as missões.
- A ficha detalhada vale só para ajudantes de IA. O que se vê de outro jogador humano fica para decidir depois.
- Revisar a T-393 em vez de abrir outra tarefa para o mesmo espaço do cabeçalho.

## Achados na leitura do código

- A lista do grupo é hoje o único caminho para a ficha do host, onde ficam as missões e a ativação de efeitos fora do combate.
- A ficha do ajudante também abre por "Ver ficha", no mapa, e pelo retrato no cabeçalho, na vez dele.
- O estado de cada membro chega completo do backend. Para jogadores humanos, esconder dados só na tela não os protegeria.

## Backend

Nenhuma dependência para estas tarefas. A visibilidade entre jogadores humanos vai exigir o backend quando for decidida.

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem implementação, testes ou validações automatizadas.

## Commit sugerido

`docs/t-393 and t-399 plan turn drum and ai helper sheet`
