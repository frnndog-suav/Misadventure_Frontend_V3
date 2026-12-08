# 296 — T-209 — Novo jogo em etapas

- **Data** 2026-12-08 · **Spec** v1.98, REQ-212 a REQ-214 (e REQ-15, 29, 102, 131, 152, 215), D-90, D-105 · **Contrato** v1.77, FEAT-39 `acordado` (sem mudança) · **Status** aguardando revisão.

## Objetivo

Trocar a tela única "Novo jogo" por três etapas (Identidade, Classe, Build) sobre o fundo da D-89, usando os endpoints da FEAT-39 com o MSW.

## Decisões

D-105 (spec): ajudantes de IA na Identidade; bloqueio de avanço com erro; erro do envio leva à etapa certa; build parte do `starterDeck` e sempre vai no `POST /parties`; "Criar grupo" depende do `build-check`; builds salvas só da classe escolhida; REQ-29 "Deck pré-pronto" substituído pela build.

## Passos

1. Cliente: `classDefinitionSchema`, especializações e `avatarOptionSchema` ganham os campos da FEAT-39 (com padrão para conteúdo antigo); `CreatePartyRequest.build` e os motivos novos de `PARTY_INVALID`; novo `src/api/newGame.ts` (`useBuildCheck`, `useUploadAvatar`).
2. MSW: `src/mocks/newGameFixtures.ts`, handlers de `build-check` (cenário escolhido pelo pedido) e `POST /player/avatars`; fixtures de classe com descrição, flavor e afinidade.
3. UI: `NewGame.tsx` (etapas, bloqueios), `NewGameIdentity.tsx`, `NewGameClass.tsx`, `NewGameBuild.tsx`, `savedBuilds.ts` (`localStorage` `misadventures.newGame.builds`), `affinity.ts`, `src/ui/AttributeIcon.tsx`, `NewGame.css`.
4. Testes reescritos para o fluxo em etapas; e2e `new-game`, `solo-layout`, `images` ajustados.

## Arquivos

Criados: `src/api/newGame.ts` (+test), `src/mocks/newGameFixtures.ts`, `src/features/party/{NewGameIdentity,NewGameClass,NewGameBuild}.tsx`, `NewGame.css`, `savedBuilds.ts` (+test), `affinity.ts`, `src/ui/AttributeIcon.tsx` (+test).
Alterados: `src/api/{catalog,parties}.ts`, `src/mocks/{handlers,classFixtures,partyFixtures,editorFixtures}.ts`, `src/features/party/NewGame.tsx` (+test), `src/ui/kit.css`, `src/api/{parties,editorAssets}.test.tsx` (avatar com `origin` e `ownerId`), `tests/e2e/party/{new-game,solo-layout,images}.spec.ts`.

## Como verificar

- Rode a partir de `D:\...` (drive maiúsculo) e com mocks: `VITE_USE_MOCKS=true VITE_API_URL= npm run dev`.
- `npx vitest run src/api/newGame.test.tsx src/features/party src/ui/AttributeIcon.test.tsx`
- `npx playwright test tests/e2e/party/new-game.spec.ts tests/e2e/party/solo-layout.spec.ts tests/e2e/party/images.spec.ts`
- Em `/novo`: preencha nomes, Próximo, escolha a classe, Próximo; clique esquerdo/direito nos ícones; salve, carregue e apague uma build.

## Problemas

- Bug achado no e2e: "Próximo" virava "Criar grupo" no mesmo nó DOM e o clique também enviava o formulário (com a conferência em cache). Corrigido com `key` distinta; teste unitário "Próximo só avança a etapa".
- O MSW pode recarregar a página na primeira carga: os e2e esperam os dados antes de abrir o modal.
- `.env.development.local` do autor desliga os mocks; e2e exigem `VITE_USE_MOCKS=true`.
- `LabPage.test.tsx` REQ-56 estourou o tempo na suíte inteira (carga) e passa isolado.

## Checks

tsc, eslint, client-guard e prettier limpos; vitest: suíte inteira 1693 ok, 4 falhas (2 corrigidas por tipo de avatar, 1 intermitente do meu teste de upload, já estabilizada, 1 de carga isolada ok); e2e dos arquivos tocados e `tests/e2e/app`: ok.

## Backend

Nenhuma dependência nova; a validação contra o backend real fica na T-212 (FEAT-39/40).

## Commit sugerido

`feat/t-209 new game in steps`
