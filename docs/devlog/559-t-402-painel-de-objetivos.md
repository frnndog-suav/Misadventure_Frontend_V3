# 559 — T-402 — Painel de Objetivos com o visual do jogo

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.215 · Item 15 da revisão de voz · Tarefa aberta

O autor achou o painel de Objetivos simples e com uma fonte diferente do resto do jogo. Pediu sombra, efeito, animação e transição. Os critérios estão na [T-402](../SPEC-FRONTEND.md#critérios-da-t-402).

## Decisões aprovadas pelo autor

- `--font-title` nos títulos e nomes, `--font-body` nos textos, contagens e dicas. O REQ-326 deixa de pedir painel monoespaçado.
- Sombra em camadas, brilho na borda e cabeçalho destacado, a partir do popover de informações da carta.
- Ordem: objetivo atual, contagem de cada membro e dimensões concluídas.
- Barra de progresso só em objetivos de contagem. Os de fazer uma vez ficam só com a situação. O exemplo do autor foi um futuro "falar com o NPC X na zona Y".
- O painel surge do botão, as linhas entram em sequência e depois tudo fica parado. O autor quer testar a animação na tela.

Não escolhido: brilho contínuo com o painel aberto.

## Achados na leitura do código

- `.overlay-popover.objectives-panel`, em `src/index.css`, força `ui-monospace`, e os títulos `h2` e `h3` herdam essa fonte. O REQ-326 pedia o painel monoespaçado (T-353, devlog 501).
- O painel não tem sombra. A entrada dura 160 ms e a saída, 140 ms, com deslocamento de 6 px.
- `Objectives.tsx` mostra os membros antes do "Progresso do grupo", que lista as dimensões concluídas antes da atual.
- O contrato já entrega `required` por item e `quantity` e `missing` por membro.

## Backend

Nenhuma dependência. Um objetivo de tipo novo, como o do NPC, exigiria mudança no contrato e fica fora da tarefa.

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem implementação, testes ou validações automatizadas.

## Commit sugerido

`docs/t-402 plan objectives panel rework`
