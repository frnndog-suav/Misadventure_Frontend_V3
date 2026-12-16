# T-248 — Ícones de inimigo no cabeçalho da carta de combate

- ID: T-248 (REQ-252, D-133)
- FEAT: nenhuma
- Data: 2026-12-15
- Status: concluída (aprovada pelo autor em 2026-12-16)
- Spec: v2.41 · Contrato: sem mudança

## Objetivo

Na carta `combatEvent`, cada inimigo ganha uma fileira de ícones: um por tipo, a vida, o comportamento e o elemento, quando houver. Cada ícone fica sobre uma base no estilo do medalhão de Pico e tem tooltip.

## Decisões

- **Do autor (2026-12-15):** as fileiras ficam dentro do cabeçalho, à direita do título. O cabeçalho cresce uma linha por inimigo e nunca cobre o corpo. A vida aparece como "Vida 58", sem dois-pontos, também com o nome do inimigo na frente ("Lobo Cinzento: Vida 6"). O texto do REQ-252 foi corrigido.
- Os emojis provisórios de `docs/ICONES-DE-COMBATE.md` ficam em `src/ui/enemyIcons.ts`, com `satisfies Record`. Assim, faltar um emoji vira erro de tipo.
- `cardFace` monta `enemyIcons`, com o rótulo já pronto e o valor só na vida. O `CardFrame` desenha as fileiras com o mesmo `Hint` dos outros ícones, que usa o rótulo como nome acessível e como tooltip.
- **Correção visual da T-247:** na grade de modificadores, o número sobre o ícone ficava repetido ao lado do valor da coluna. Ele foi ocultado só ali, por CSS. O nome acessível continua "Ataque: 2".

## Arquivos

- `src/ui/enemyIcons.ts` (novo)
- `src/ui/cards/cardFace.ts`, `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css` e `src/ui/cards/CombatEventFace.css`
- `src/ui/cards/CombatEnemyIcons.test.tsx` (novo)
- `tests/e2e/editor/combat-card.spec.ts` (novo teste)

## Checks

- Formatação, guarda de `src/`, tipos, lint e `test:build`: tudo verde.
- Unitários relacionados: 1155 passam. As 2 falhas de `src/lab/LabHub.test.tsx` (REQ-179) já existiam antes da T-247.
- E2e com `VITE_USE_MOCKS=true`: 21 passam (carta de combate, visualizador, ampliar carta e evento aleatório no grupo).

## Commit sugerido

`feat/t-248 enemy icons in combat card header`
