# T-263 — Ícones de modificador e tabelas do editor

- Data: 2026-12-17
- Horas: null
- REQ-263, D-144 (spec 2.58 → 2.59)

## Objetivo

Na coluna lateral da carta de equipamento, mostrar os ícones de modificador sem o quadro, maiores e com o filtro do REQ-260. No editor de equipamento, deixar as tabelas "Materiais" e "Slots" na largura toda do grupo.

## Decisões

- "1,5× o tamanho atual" foi lido como o **glifo** visível: ele vai de 50% para 75% da caixa, e a caixa não muda.
  - Vantagem: a coluna e o alinhamento com os ícones de atributo continuam iguais.
  - Desvantagem: se a intenção era aumentar a caixa inteira (com o valor), é preciso subir o `clamp` de `.ma-modifier-icons .modifier-icon`.
- O véu escuro também sai, junto com o quadro. Sem o quadro, ele ficaria como uma mancha solta. O filtro do REQ-260 (`kit.css`) continua aplicado.
- Só a coluna lateral muda. O `ModifierIcon` do HUD e de outras telas continua igual.
- O e2e antigo "REQ-232: a tabela de materiais se ajusta ao conteúdo" afirmava o contrário do REQ-263. Ele foi substituído pelo e2e do REQ-263, porque a spec mudou.

## O que mudou

- `src/ui/CardFrame.css`: em `.ma-modifier-icons`, o quadro e o véu ficam escondidos e o glifo ocupa 75% da caixa.
- `src/lab/editor/EditorPage.css`: as tabelas `Materiais` e `Slots` entram na regra de largura mínima de 100%, junto com Habilidades e Efeitos.
- `tests/e2e/editor/card-form.spec.ts`: dois e2e novos do REQ-263, um para as tabelas e um para os ícones. Saiu o e2e antigo do REQ-232 para os materiais.

## Como verificar

- `VITE_USE_MOCKS=true npx playwright test tests/e2e/editor/card-form.spec.ts tests/e2e/editor/card-enlarge.spec.ts`: 48 passaram.
- Guarda, typecheck, lint, format:check e `test:build`: tudo verde.

## Problemas

- O `.env.local` tem `VITE_USE_MOCKS=false`, e com isso os e2e ficam sem as coleções. Para rodá-los, defina `VITE_USE_MOCKS=true` no ambiente.

## Backend

- Nenhuma dependência.

## Commit sugerido

`style/t-263 borderless modifier icons and full-width editor tables`
