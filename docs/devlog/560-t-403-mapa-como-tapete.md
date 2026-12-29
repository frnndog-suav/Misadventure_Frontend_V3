# 560 — T-403 — Mapa como tapete da mesa

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.216 · Item 16 da revisão de voz · Tarefa aberta

O autor quer que o mapa ocupe o máximo da tela, como um playmat de TCG, com a mão e os botões por cima dele. Pediu atenção à colisão de cliques entre as camadas e um hover melhor nos botões. Os critérios estão na [T-403](../SPEC-FRONTEND.md#critérios-da-t-403).

## Decisões aprovadas pelo autor

- O mapa vai da coluna de equipamentos até a borda direita, e do cabeçalho até o fim da tela.
- Os equipamentos ficam fora do tapete, em coluna própria. O inventário fica por cima dele.
- As pilhas de deck e descarte perdem a moldura e ganham sombra.
- "Encerrar a vez" vai para o cabeçalho, como teste. O agente havia recomendado mantê-lo no canto inferior direito.
- Os botões de zoom ficam sobre o mapa, no canto superior direito da área livre.

Rejeitado: o mapa passar também por baixo dos equipamentos.

## Tarefas revistas

- **T-388:** o mapa deixa de ficar entre as duas laterais, e os botões da câmera passam para cima dele.
- **T-392:** no mapa, o inventário fica sobre o tapete.
- **T-393:** o botão no cabeçalho deixa de ser só proposta do agente e vira teste aprovado.

## Achados na leitura do código

- `.hud-main` divide a tela em duas linhas, conteúdo e mão. `.table-hand` reserva a altura da mão e tem um degradê de fundo.
- `.table-hand` não recebe o ponteiro, mas todos os filhos diretos recebem. `.table-hand__fan` ocupa a largura livre: sobre o mapa, bloquearia cliques e arrastos também onde não há carta.
- Em `MapCamera.tsx`, os botões são irmãos da área de arrasto, e não filhos. "Encerrar a vez" também fica fora dela. Pela estrutura, o clique neles não chega à zona de trás. Falta conferir no navegador.
- "Centralizar em mim" usa o centro da área inteira do mapa. Com painéis por cima, a zona poderia parar atrás deles.
- A câmera corrige a posição quando a altura do mapa muda (REQ-295).

## Backend

Nenhuma dependência.

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem implementação, testes ou validações automatizadas.

## Commit sugerido

`docs/t-403 plan map as table playmat`
