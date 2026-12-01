# 176 — Arte da carta pelo id

- **Data** 2026-12-01
- **Status** T-145 aguardando revisão · REQ-154
- **Documentos** spec v1.36: T-145 `[x]`, D-78 completada. Contrato sem mudança (v1.33). Feita antes da T-137 por pedido do autor.

## Objetivo

Mostrar a arte de cada carta a partir do id que já vem do backend (`{coleção}.{slug}` → `src/assets/cards/{coleção}/{slug}.webp`), com a moldura de arte pendente quando o arquivo não existe.

## Decisões (autor, 2026-12-01)

- Opção 1: arte pelo id, sem campo no contrato (D-78). Formato WebP 512×768 (2:3).
- Implementação: `import.meta.glob` (Vite) em `src/ui/cards/cardArt.ts`; a imagem fica no `CardFrame`, logo abaixo do nome, decorativa (`alt=""`). Largura máxima de 12rem para não esticar as cartas dos painéis; na mão ocupa a largura da carta.

## Arquivos

- `src/ui/cards/cardArt.ts` (novo) e `cardArt.test.ts` (novo): resolvedor id → URL.
- `src/ui/cards/parts.tsx`: `CardFrame` recebe `cardId` e mostra a arte ou a moldura; `CardFrame.test.tsx` (novo).
- `src/ui/cards/{Attribute,CombatEvent,Dimension,Equipment,Item,Mount,RandomEvent,Zone}Card.tsx`: passam `card.id`.
- `src/ui/cards/cards.css`: `.game-card-art` e `.game-card-art--pending`.
- `tests/e2e/party/table.spec.ts`: e2e do REQ-154 (mão e detalhe, duas resoluções).
- `.claude/skills/assets/SKILL.md`: §3, §4, §6 com a regra de nome e o formato.

## Problemas

- O e2e reaproveita o `npm run dev` da porta 5173, que no `.env.development.local` está com `VITE_USE_MOCKS=false` (backend real): os testes da área `party` falham com "Grupo não encontrado.". Rodados com `VITE_USE_MOCKS=true npx playwright test … --config playwright.t114.config.ts` (porta 5189).
- A primeira execução teve uma falha de partida a frio no REQ-128 (mapa ainda compilando); passou nas execuções seguintes, com e sem a mudança.

## Checks

- `npm run typecheck`, `npm run lint`, `npm run format:check`: ok.
- `npx vitest related --run src/ui/cards/parts.tsx src/ui/cards/cardArt.ts`: 28 arquivos, 781 testes ok.
- E2E `party/table.spec.ts` e `party/hud.spec.ts` (MSW): 14 ok.
- `npm run test:build`: ok (laboratório fora do release).
- Verificação com arte real: WebP temporário em `src/assets/cards/fixture/strength-basic.webp` → a "Força" da mão e o "Detalhe: Força" mostram a imagem; demais cartas com moldura. Arquivo apagado depois.

## Como verificar

Colocar um `.webp` em `src/assets/cards/base/<slug>.webp` (ex.: `strength-basic.webp`), abrir uma partida com o backend real e ver a carta na mão e no detalhe (botão direito).

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-145 card art by id`
