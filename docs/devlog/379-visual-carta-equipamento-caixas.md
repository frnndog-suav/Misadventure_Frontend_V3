# 379 — UX: caixas separadas e slots na carta de equipamento

Data: 2026-12-17

## Objetivo

Pedido do autor sobre a carta de equipamento, em todos os lugares onde ela aparece:

- efeitos, refino e encantamento em caixas separadas, uma para cada (antes: uma caixa "Refino e encantamento");
- a caixa de refino mostra os materiais por tentativa;
- termos em destaque no refino e no encantamento;
- o popover de informações explica como os slots funcionam.

## Decisões

- Face com moldura (`FramedCard` → `CardFrame`): `upgradeText` sai e entram `refinement` (nível máximo e materiais, com o nome resolvido por `CardName`) e `enchantmentText` (um slot por linha: "Slot 1: Elemento · a partir de Refino +3", com destaque em Elemento e Refino). Os efeitos do equipamento ganham uma caixa própria, "Efeitos".
- A ficha do popover (`EquipmentCard`) já tinha as seções Refino e Encantamento com os materiais. Agora ela também tem a seção "Efeitos", o destaque nos títulos e a explicação dos slots (só com `CardInfoContext`). O texto parafraseia o README 25.3, sem números.
- **Decidido pelo autor em 2026-12-17 (opção recomendada):** os materiais do encantamento não são do equipamento. Cada ferreiro de zona define os seus (README 25.3; `ZoneCard.blacksmith.enchantments[].materials`). A caixa de encantamento não lista materiais; o popover explica que eles dependem do ferreiro.

## Arquivos

- `src/ui/cards/cardFace.ts`, `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css`, `src/ui/cards/EquipmentCard.tsx`.
- Testes: `cardFace.test.ts`, `BlacksmithFields.test.tsx` (3 novos), `EquipmentViewer.test.tsx` (QueryClient no teste da carta ampliada).

## Verificação

Typecheck, lint, formatação e guarda limpos. Vitest: `src/ui` 437, `src/lab` + `src/features` + `App` 1085, todos passando. Rodar tudo em paralelo derruba arquivos por carga da máquina. Com `--maxWorkers` menor, passam.

## Commit sugerido

`style/separate equipment card boxes and slot explanation`
