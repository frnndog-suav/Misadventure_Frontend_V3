# T-253 — Ícones compostos com selo no canto da carta de combate

- ID: T-253 (REQ-256, D-138)
- FEAT: nenhuma
- Data: 2026-12-16
- Status: aguardando revisão
- Spec: v2.48 · Contrato: sem mudança

## Objetivo

Os emojis de dois símbolos passavam da largura do encaixe e empurravam os vizinhos. O segundo símbolo virou selo no canto inferior direito de um encaixe quadrado fixo.

## Decisões

- `enemyIcons.ts`: cada glifo é `{ main, seal? }` (dados explícitos, sem separar emojis por código). Compostos: construto, aberração, suporte, caçador, tóxico, dracônico.
- `CardFrame.tsx`: `.ma-enemy-icon__main` e, quando houver, `.ma-enemy-icon__seal`; nome acessível e tooltip não mudaram.
- `CardFrame.css`: glifo com `aspect-ratio: 1`; fileira com `flex-wrap` e alinhada à direita; bloco de ícones encolhe (máx. 70%); título com `min-inline-size`.
- A diferença grade × prévia da D-138 não é defeito: a grade usa o modo compacto, sem ícones (REQ-252).
- Teste de CSS por `?raw` (o projeto não tem tipos do Node).

## Arquivos

- `src/ui/enemyIcons.ts`, `src/ui/cards/cardFace.ts`, `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css`
- `src/ui/cards/CombatEnemyIcons.test.tsx`, `tests/e2e/editor/combat-card.spec.ts`, `tests/e2e/party/combat-card.spec.ts`

## Problemas

- O e2e "REQ-252: carta de combate no layout" (diferença de 2px entre Ataque e Defesa) é instável: falhou 1 de 6 sem as mudanças e 3 de 6 com elas.
- Para rodar o e2e foi preciso um servidor com `VITE_USE_MOCKS=true` em outra porta, pois o :5173 do autor usa `.env.development.local` com mocks desligados.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-253 composite enemy icons with corner seal`
