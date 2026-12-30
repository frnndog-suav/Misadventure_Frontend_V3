# 584 — T-389, T-393, T-398, T-400, T-401 e T-402: cabeçalho, avisos, Objetivos e mapa

**Data:** 2026-12-29 · **Spec:** 2.236 (D-201)

## O que mudou

- **Avisos repetidos (T-389).** A chave do aviso incluía dados que mudam sem mudar o resultado, e o registro do que já sumiu ficava dentro da pilha, que é desmontada na apresentação dos ajudantes. Agora a chave vem da ação, da situação e do texto, e a memória (`useToastMemory`) fica na partida. O limite de avisos é aplicado antes de tirar os que sumiram, para um antigo não surgir depois.
- **Tempo e movimento (T-398).** 3,5 s e 6 s, fade no lugar e flutuação de 3 px. A saída espera só o fade: a flutuação infinita é retirada.
- **Cabeçalho (T-393).** `TurnDrum` novo; `GroupMembers` removido. Selo da rodada à esquerda, visor dos pontos à direita, "Seus recursos" e "Seus modificadores" rotulados. O retrato de outro humano não abre ficha.
- **Objetivos (T-402).** Dimensão atual primeiro, contagem por membro com barra, concluídas por último. Visual dos popovers de carta.
- **Mapa (T-400 e T-401).** A moeda do host é um botão irmão da peça e abre o resumo. Estandarte "Você está aqui" fora da peça e "Pode ir" nos destinos. As linhas do mapa ficaram mais afastadas para caber o estandarte.

## Problemas

- A moeda, no centro da peça, recebia o clique destinado à zona. Os testes e2e mostraram; ela subiu para o alto da peça.
- O estandarte cruzava a seta do norte: as setas verticais passaram a ficar junto da peça de cima.

## Como verificar

`tests/e2e/party/` (`hud`, `party-session`, `solo-layout`), `PartySession.test.tsx` e `ToastStack.test.tsx`. A causa dos avisos repetidos foi achada no código e coberta por teste de remontagem; não foi reproduzida com o backend real.

## Dependência do backend

Nenhuma.
