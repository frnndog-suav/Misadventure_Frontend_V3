# T-250 — Carrossel de inimigos e ícone de Vigor na carta de combate

- ID: T-250 (REQ-254, D-135)
- FEAT: nenhuma
- Data: 2026-12-16
- Status: aguardando revisão
- Spec: v2.45 · Contrato: sem mudança

## Objetivo

Na carta de evento de combate com 2 ou mais inimigos, mostrar um inimigo por vez, com setas sobre as laterais da moldura e volta infinita. Alinhar o ícone de Vigor da grade aos ícones dos modificadores.

## Decisões

- O `FramedCard` guarda a posição (estado local, nada vai ao backend). Ele passa ao `CardFrame` só a fileira de ícones do inimigo visível e a nova prop `enemyCarousel`, que desenha as setas. Ao `CombatEventFace`, passa o índice e a direção.
- As setas "Inimigo anterior" e "Próximo inimigo" são botões nativos com tooltip. Ficam no meio da altura da carta, sobre as faixas laterais da moldura. A altura do bloco do inimigo muda e o corpo rola, então prendê-las ao bloco faria as setas pularem.
- O bloco desliza 24px na direção da seta em 160ms (`@react-spring/web`). Com movimento reduzido, a troca é imediata. A animação não bloqueia os cliques.
- O bloco visível tem o nome acessível "Inimigo {n} de {total}: {nome}". Com 1 inimigo, nada muda (REQ-252).
- **Vigor:** a imagem do `ResourceIcon` tem 2.5rem por padrão e saía do encaixe de 1.4em da grade. Agora, na grade, ela ocupa o encaixe, com o mesmo tamanho e a mesma coluna dos modificadores.
- Testes do REQ-252 que esperavam os dois inimigos na tela ao mesmo tempo foram alinhados ao REQ-254. São 3 em `CombatEventFace.test.tsx` e 1 em `CombatEnemyIcons.test.tsx`.
- O projeto não tem `@testing-library/user-event`, e não instalei. Por isso o teclado fica coberto no e2e.
- O e2e usa o formulário do Editor para acrescentar um 2º inimigo aos "Lobos Uivantes". Os fixtures do MSW são cópias do backend e não têm carta com vários inimigos.

## Arquivos

- `src/ui/cards/FramedCard.tsx`, `src/ui/cards/CombatEventFace.tsx`, `src/ui/cards/CombatEventFace.css`
- `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css`
- `src/ui/cards/CombatEnemyCarousel.test.tsx` (novo), `src/ui/cards/CombatEventFace.test.tsx`, `src/ui/cards/CombatEnemyIcons.test.tsx`
- `tests/e2e/editor/combat-card.spec.ts`

## Checks

- Formatação, guarda de `src/`, tipos e lint: verdes.
- Unitários relacionados: 1087 de 1087.
- E2e com `VITE_USE_MOCKS=true`, porque o `.env.local` do autor desliga os mocks: 4 de 4 no Editor e 3 de 3 no grupo (carta de combate).

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-250 enemy carousel in combat card`
