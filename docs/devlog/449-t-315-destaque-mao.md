# 449 — T-315 — Destaque nas cartas da mão

2026-12-22 · REQ-297 · D-163 · aguardando revisão

## Objetivo

Dar às cartas da mão o mesmo contorno ", tem ação" e mini menu do REQ-296 quando o backend lista um efeito delas em `activatableEffects` com `source: 'hand'` (aditivo FEAT-11, CONTRATO v1.130, `acordado`).

## Decisões

- Sem campo nem intenção nova: o contrato só acrescentou `'hand'` a `ActivatableEffect.source`; o botão "Ativar efeito {n}" envia o `prepare`/`activate` existente.
- A "carta" é o grupo focável da carta em leque (`DetailCard`). Com destaque, o clique e Enter/Espaço abrem o mini menu no lugar do detalhe; o botão direito (REQ-129) não muda.
- `DetailCard` ganhou a prop opcional `interaction` (`anchorRef`, `label`, `open`, `onKeyDown`). A âncora é uma ref-callback porque o lint (`react-hooks/immutability`) não aceita mutar a ref recebida por prop.
- As cópias da mesma carta na mão recebem todas o destaque (o contrato manda uma entrada por par `cardId`/`effectIndex`; qual cópia sai é decisão do backend).
- Painel "Ativar efeitos" mostra a origem "Mão".
- MSW: carta `fixture.strength-enhanced` ("Força Aprimorada", efeito com `spendVigor`) e o grupo `party-mao-ativavel`; o `activate` dela devolve o estado pronto com a cópia fora da mão e o descarte +1.

## Arquivos

- `src/api/effects.ts`, `src/ui/cards/DetailCard.tsx`, `src/features/party/PartySession.tsx`, `src/features/party/EffectsPanel.tsx`.
- `src/mocks/catalogFixtures.ts`, `src/mocks/effectFixtures.ts`, `src/mocks/handlers.ts`.
- Testes: `src/api/effects.test.ts` (1), `src/features/party/PartySession.test.tsx` (3, `REQ-297`), `tests/e2e/party/interaction.spec.ts` (1).

## Como verificar

- Unitários (de `D:\`): `npx vitest run src/api/effects.test.ts src/features/party/PartySession.test.tsx -t "REQ-297"`.
- E2E: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/interaction.spec.ts`.
- Na tela: `/grupo/party-mao-ativavel`.

## Problemas

- Primeira versão mutava `interaction.anchor.current` dentro do `DetailCard`; o lint recusou e virou ref-callback.
- E2E `tests/e2e/party`: 137 ok; `amplify` e `solo-layout` (2) instáveis sob carga, como na 448.

## Checks

typecheck, lint, format, guarda de `src/` ok; `test:build` ok; e2e `party` 137 ok.

## Backend

Depende do backend: o aditivo está `acordado` e o BE está `a fazer`. Falta validar contra o backend real (`/retorno-backend`).

Commit sugerido: `feat/t-315 hand card activatable effects highlight`
