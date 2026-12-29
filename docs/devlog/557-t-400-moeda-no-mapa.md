# 557 — T-400 — Abrir o resumo pela moeda no mapa

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.213 · Item 13 da revisão de voz · Tarefa aberta

O autor quer clicar na própria moeda, no tabuleiro, e abrir o mesmo resumo do avatar do cabeçalho. Pediu atenção à colisão de cliques entre os elementos empilhados. Os critérios estão na [T-400](../SPEC-FRONTEND.md#critérios-da-t-400).

## Decisões aprovadas pelo autor

- A moeda do jogador vira um botão próprio, na frente das outras, com destaque e dica ao passar o ponteiro. O resto da zona mantém o quadro de ações.
- As moedas dos ajudantes não são clicáveis por enquanto, porque ficam muito sobrepostas e a ficha deles já tem dois caminhos.

## Achados na leitura do código

- Em `PartyMap.tsx`, a moeda é um `span` dentro do botão da zona. Para ter clique próprio, precisa sair dele, porque um botão não pode conter outro.
- A moeda do host tem 4rem numa peça de 11rem. As vizinhas a cobrem em 0,8rem ou, com cinco ou mais, em 1,9rem.
- `MapCamera.tsx` já descarta o clique depois de um arrasto de mais de 5 px.
- A precisão do clique ainda não foi medida na tela.

## Backend

Nenhuma dependência.

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem implementação, testes ou validações automatizadas.

## Commit sugerido

`docs/t-400 plan player summary from map token`
