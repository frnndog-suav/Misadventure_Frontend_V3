# T-256 — Popover de informações horizontal

- Data: 2026-12-16
- Horas: null
- REQ-259, D-140 (spec 2.51)

## O que mudou

- **Largura (`overlays.css`):** `.overlay-popover--card` passa de `min(34rem, …)` para `min(60rem, calc(100vw - 16px))`. Só o popover de informações da carta usa essa classe (`preferSide`).
- **Colunas (`parts.tsx`, `cards.css`):** componente `InfoColumns`, que só cria estrutura dentro do popover (`CardInfoContext`): `.card-info-columns` com duas `.card-info-column`. Sem a parte da direita, ou fora do popover, não muda nada no DOM. O `.card-info` virou `container-type: inline-size` e a grade passa a duas colunas com `@container (min-width: 48rem)`; abaixo disso fica uma coluna.
- **Evento de combate (`CombatEventCard.tsx`):** à esquerda, coisa boa, coisa ruim, limiar de fuga, passos e o sabor (no popover o sabor vai para o fim dessa coluna); à direita, os inimigos. Fora do popover a ordem e o DOM são os de antes.
- **Equipamento (`EquipmentCard.tsx`):** os dados na esquerda e as habilidades na direita; sem habilidades, uma coluna só. Fora do popover as habilidades continuam entre as classes e os efeitos.
- **Modificadores do inimigo:** grade de duas colunas (`ul[aria-label='Modificadores']` dentro de `.game-card-block`), sempre, também em uma coluna.
- As outras cartas ficam numa coluna, só com a largura nova.

## Testes

- Unitários `InfoColumns.test.tsx` (REQ-259): colunas no popover, sem direita, fora do popover; evento de combate com o evento à esquerda e o inimigo à direita.
- E2E `combat-card.spec.ts` (dois REQ-259): janela 1920 (largura igual a 60rem, mais larga que alta, inimigo à direita, grade de 2 colunas, sem rolagem horizontal) e janela 640 (uma coluna). As medidas são lidas numa única passagem, depois que a posição estabiliza.
- E2E `card-enlarge.spec.ts` (REQ-244, 1280×720): o critério era só "ao lado da carta"; com a largura nova a lateral não cabe e o popover fica acima da carta (permitido pelo REQ-244). O teste agora aceita ao lado ou acima/abaixo, e continua exigindo que o popover não cubra a carta. Registrado no REQ-259.

## Problemas

- O `boundingBox` lido durante a animação de entrada (escala 0,98) dava 1035 px em vez de 1056 px; os testes esperam a posição estabilizar.
- O "48rem" usa o `rem` da tela (14 a 20 px): a 800 px de janela o `rem` é 14 px (672 px) e ainda cabem duas colunas; o teste de uma coluna usa 640 px.
- E2E com `VITE_USE_MOCKS=true` no ambiente do comando (o `.env.development.local` do autor desliga o MSW).

## Commit sugerido

`style/t-256 horizontal card info popover with two columns`
