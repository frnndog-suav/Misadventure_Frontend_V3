# T-241 — Catálogo de ícones de recurso e `ResourceIcon`

- Data 2026-12-15
- REQ-249, D-126, D-127

## Objetivo

Preparar os ícones do autor (ouro, vida, Pico, Vigor, pontos de ação, movimento extra, baralho de atributos e setas de ganho e perda) e o componente que os mostra com tooltip, base da T-242 e da T-243.

## Passos

1. Originais copiados de `FIXES/` para `assets-src/resources/`, com os nomes do autor. As cópias do produto foram para `src/assets/resources/<id>.webp`, sem conversão. A pasta `FIXES/` foi apagada.
2. Testes primeiro em `src/ui/ResourceIcon.test.tsx`. Falharam porque o módulo não existia.
3. `src/ui/resourceIcons.ts`: catálogo fechado (`resourceIds`, `resourceCatalog`, `trendIcons`).
4. `src/ui/ResourceIcon.tsx` e os estilos `.resource-icon*` em `src/ui/kit.css`.
5. Tabela de ids na skill `/assets`.

## Decisões

Veja a D-127. Os nomes ficam fora do `termCatalog` porque lá a descrição é obrigatória. A vitrine do laboratório não foi recriada.

## Como verificar

`npx vitest run src/ui/ResourceIcon.test.tsx` (12 testes). Na tela, os ícones aparecem a partir da T-242.

## Checks

Guarda, tipos, lint, formatação, `test:build` (REQ-05 ok) e os testes relacionados (37 arquivos, 1048 testes) passaram. Na primeira rodada, um teste falhou de forma intermitente. Na segunda, sem nenhuma mudança, o conjunto passou inteiro.

## Backend

Sem dependência.

## Commit sugerido

`feat/t-241 resource icon catalog and component`
