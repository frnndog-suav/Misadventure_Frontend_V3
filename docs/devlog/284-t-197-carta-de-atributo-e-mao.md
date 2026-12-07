# 284 — T-197 — Carta de atributo no Editor e mão

- **Data** 2026-12-07 · **Spec** v1.86, REQ-197, REQ-198, D-93 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Carta de atributo do Editor mostra só a arte ao ampliar, com "Visualizar arte" no menu da mesa e o tipo abaixo da arte; a carta ampliada da mão aparece inteira.

## Decisões

Em D-93. Pontos que mudaram testes antigos: a ampliação de atributo deixou de mostrar fundo, ícone e lista (REQ-168/REQ-182 → REQ-197) e a sub-linha passou de "Atributo · Básica" a "Atributo básico" (REQ-196 → REQ-197).

## Passos

1. Testes primeiro: `cardFace.test.ts` (3 tipos), `CardTable.test.tsx` (menu com dois itens, `onViewArt`, ampliação só com a arte), e2e `card-enlarge.spec.ts` (menu, foco, visualizador) e `party/table.spec.ts` (REQ-198 em 1280×720 e 2560×1440: carta dentro da tela, cantos não cobertos, título legível).
2. `attributeCardTypeLabels` em `labels.ts`, usado por `cardFace.ts`.
3. `CardEnlargement` sem o ramo de atributo; `CardTable` ganha `onViewArt` e o item "Visualizar arte"; `CardsSection` e `CollectionsSection` ligam ao mesmo estado da ampliação.
4. Mão: `.table-hand__card` mantém o tamanho, a carta abre em 16rem sem giro; `keepInScreen` em `PartySession.tsx` desloca na horizontal. `.table-hand h3` → `.table-hand > h3` (escondia o título das cartas).

## Arquivos

`src/ui/labels.ts`, `src/ui/cards/cardFace.ts`, `src/lab/editor/{CardEnlargement,CardTable,CardsSection,CollectionsSection}.tsx`, `src/features/party/PartySession.tsx`, `src/index.css`, testes citados.

## Como verificar

`VITE_USE_MOCKS=true npm run dev`: `/lab/editor?colecao=fixture` (botão direito numa carta de atributo da mesa → "Visualizar arte"; fixar a carta e botão direito no visualizador); `/grupo/party-os-teimosos` (passar o cursor em cada carta da mão).

## Problemas

- `.env.development.local` tem `VITE_USE_MOCKS=false`; os e2e rodaram num servidor temporário (porta 5199) com mocks ligados.
- Um script meu corrompeu `card-enlarge.spec.ts` (`$'` num replace); restaurado do git e os dois testes novos reescritos.

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-197 attribute art view and full hand card`
