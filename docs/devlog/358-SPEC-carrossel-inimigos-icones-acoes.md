# Planejamento — carrossel de inimigos e ícones de descarte e seleção

- ID: SPEC (REQ-254, D-135, D-136, T-250, T-251; REQ-247 atualizado)
- FEAT: nenhuma
- Data: 2026-12-16
- Status: aprovado pelo autor
- Spec: v2.44 · Contrato: sem mudança

## Objetivo

Registrar os pedidos do autor de 2026-12-16 sobre a carta de evento de combate:

1. Com vários inimigos, mostrar um por vez, num carrossel infinito com setas sobre as laterais da moldura (REQ-254, T-250).
2. Corrigir o ícone de Vigor da grade de modificadores, que aparecia deslocado (REQ-254, T-250).
3. Mover os ícones novos `docs/images/descarte.webp` e `docs/images/selecao.webp` para `assets-src/actions/` e `src/assets/actions/` e usá-los nos efeitos (D-136, T-251).

## Decisões

- O autor respondeu: giram só o bloco do inimigo e a fileira de ícones do canto; título, ambientação, "Sem fuga" e desfechos ficam fixos. O carrossel é infinito. Não há indicador visível de posição.
- Mapeamento dos ícones aprovado: `drawCards` e `searchAttribute` usam a seleção de atributo; `discardHandCards` (um ícone por exigência) e `millDeck` usam o descarte; `handToDeckTop` e `returnDiscardToDeckTop` continuam com o baralho.
- Os custos de descarte das habilidades não mudam agora, porque nenhuma tela os mostra como ícone.

## Backend

Nenhuma dependência.
