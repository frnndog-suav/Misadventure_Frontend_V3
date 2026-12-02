# 189 — T-147 Arte e avatar pela URL (FEAT-35)

- **Data** 2026-12-01 · **Horas** `null`
- **Status** concluída · **Spec frontend** v1.48 · **Contrato** v1.41 · **Roadmap** v1.32
- **Retomada** devlog 188 · REQ-155 · D-79

## Objetivo

A carta e o avatar passam a usar a `imageUrl` recebida do backend, com substituto quando ela é `null` ou não carrega; saem os resolvedores locais da D-78 e do REQ-152.

## Decisões

- **`src/ui/RemoteImage.tsx`** (novo): `<img alt="">` pela URL como veio; `null` ou `onError` → o `fallback` de quem chama. A falha é lembrada por URL (uma URL nova tenta de novo).
- **`CardFrame`** recebe `imageUrl` no lugar de `cardId`; os 8 tipos de carta passam `card.imageUrl`. Substituto: a moldura pendente (D-22).
- **Avatar do membro**: `Party` só traz `avatarId`; a imagem vem da galeria `GET /catalog/avatars` (`useAvatars`, mesmo cache do "Novo jogo"). Componente `MemberAvatar` em `PartySession.tsx`; cabeçalho cai no glifo da classe, ficha não mostra imagem. Galeria do "Novo jogo": sem imagem, só o nome.
- **Fixtures sem mudança** (seguem cópias do contrato, com `imageUrl: null`). Diferente do que o devlog 188 previa, os SVGs de teste não entraram nas fixtures: os e2e injetam `imageUrl` (SVG de teste em data URI) nas respostas por `addInitScript` (`tests/e2e/images.ts`), como o `party-session.spec` já fazia. Vantagem: o MSW continua igual ao contrato e os testes que dependem de `null` não mudam. Desvantagem: com `npm run dev` + MSW, nenhuma carta aparece com arte (para ver, só o backend real ou o e2e).
- Removidos `src/ui/cards/cardArt.ts`, `src/ui/avatarArt.ts` e testes; não havia arquivos em `src/assets/`.

## Passos e comandos

```
npm run format && npm run typecheck && npm run lint
node .claude/hooks/client-guard.mjs --all
npx vitest run src/ui/cards src/features/party src/lab     # 807 testes
npx playwright test tests/e2e/party/images.spec.ts tests/e2e/lab/lab.spec.ts tests/e2e/party/table.spec.ts tests/e2e/party/new-game.spec.ts tests/e2e/party/hud.spec.ts   # 56
npm run test:build
```

Problema: o `.env.development.local` do autor tem `VITE_USE_MOCKS=false` e um `npm run dev` estava no ar na 5173 (reaproveitado pelo Playwright), então os e2e rodaram sem MSW e falharam. Rodei com uma config temporária na porta 5174 (`VITE_USE_MOCKS=true`, `vite --bypass-lock`), apagada depois. Na 1ª rodada, o 1º teste de cada worker estourou o tempo com o Vite frio; na 2ª, 56/56.

## Arquivos

`src/ui/RemoteImage.tsx` (novo), `src/ui/cards/parts.tsx`, `src/ui/cards/{Attribute,CombatEvent,Dimension,Equipment,Item,Mount,RandomEvent,Zone}Card.tsx`, `src/features/party/NewGame.tsx`, `src/features/party/PartySession.tsx`, `src/ui/cards/CardFrame.test.tsx`, `src/features/party/PartySession.test.tsx`, `tests/e2e/images.ts` (novo), `tests/e2e/party/images.spec.ts` (novo), `tests/e2e/lab/lab.spec.ts`, `.claude/skills/assets/SKILL.md`, `docs/SPEC-FRONTEND.md`. Removidos: `src/ui/cards/cardArt{,.test}.ts`, `src/ui/avatarArt{,.test}.ts`.

## Como verificar

Os testes acima; no produto, com o backend real e uma carta ligada a uma imagem (T-152).

## Backend

Contrato `acordado` (v1.41), sem mudança: nenhum Aviso de backend. Validação real na T-152.

## Commit sugerido

`feat/t-147 card and avatar art from image url`
