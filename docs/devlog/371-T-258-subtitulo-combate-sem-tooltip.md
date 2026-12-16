# T-258 — Subtítulo do evento de combate sem tooltip

- Data: 2026-12-16
- Horas: null
- REQ-261, D-141 (spec 2.52)

## O que mudou

- **`CardFrame.tsx`:** com `cardType === 'combatEvent'`, o subtítulo (inimigo · categoria) sai sem `Tooltip` e sem `tabIndex` (não há mais o que mostrar no foco). Nas demais cartas segue com o tooltip da categoria. O ícone de tipo no cabeçalho mantém a ajuda. O `Marquee` do subtítulo virou um nó único (`subtitleText`) usado pelos dois ramos.

## Testes

- Unitários `CardFrame.test.tsx` (dois REQ-261): combate sem tooltip nem foco, com o ícone de tipo ainda com ajuda; equipamento com o tooltip da categoria.
- E2E `editor/combat-card.spec.ts` (REQ-261): prévia de "Lobos Uivantes", hover no subtítulo sem tooltip, hover no ícone com a ajuda.

## Problemas

- `editor/combat-card.spec.ts` "REQ-254: carrossel de inimigos… Vigor alinhado" falha de vez em quando (2px em `x`) quando o arquivo inteiro roda em paralelo. Reproduzido no commit `2a48864`, sem a T-258 (1 falha em 4 repetições); isolado passa 6/6 com e sem a T-258. Instabilidade anterior, fora do escopo; não foi alterada.
- E2E com `VITE_USE_MOCKS=true` no ambiente do comando.

## Checks

format, lint, guarda, typecheck, `test:build`, unitários de `src/ui`, `src/features` e `src/lab` (1461) e e2e de `editor` e `party` (244 verdes; 1 falha intermitente acima).

## Commit sugerido

`fix/t-258 remove category tooltip from combat event subtitle`
