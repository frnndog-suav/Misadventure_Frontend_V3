# 164 — Acabamento da criação e das vezes da IA

- **Data** 2026-11-30
- **Status** T-125 aguardando revisão · REQ-131, REQ-132 · D-74
- **Documentos** spec v1.21 (T-125 `[x]`, D-74, histórico). Contrato sem mudança (v1.33).

## Objetivo

Acabamento só de apresentação em "Novo jogo" (REQ-131) e na sequência "Vezes dos ajudantes" (REQ-132), sem mudar os textos e comportamentos dos REQ-102 a REQ-109.

## Decisões

Ver D-74 na spec. Resumo:

- Limites de ajudantes como descrição do campo (cede lugar ao erro de campo). Motivo: o teste existente do REQ-102 exige que a descrição seja só o erro.
- `aria-current` no membro da vez em "Membros" e destaque CSS (cor, negrito, ▶ por `::before`) nos dois itens. O `::before` não entra no texto dos itens, então os testes que comparam o texto seguem iguais.
- A apresentação ganha "Passo i de n" e "Ações indisponíveis durante a apresentação.". Os botões de ação seguem ocultos (REQ-108). O contêiner do passo usa `key={index}` e a classe `campaign-reveal`, que só anima com `prefers-reduced-motion: no-preference`.
- Nenhuma lib nova.

## Arquivos

- `src/features/party/NewGame.tsx`, `PartySession.tsx`, `HelperPresentation.tsx`, `src/index.css`.
- Testes: `NewGame.test.tsx`, `PartySession.test.tsx`, `tests/e2e/party/new-game.spec.ts`, `tests/e2e/party/helper-presentation.spec.ts` (1280×720 e 2560×1440, movimento reduzido e normal, pular por teclado).

## Problemas

- O Vite do autor na 5173 roda com `.env.development.local` (`VITE_USE_MOCKS=false`). Os e2e rodaram em servidor próprio (porta 5174, `VITE_USE_MOCKS=true`) com config temporária, removida depois.
- Teste e2e da criação: no grupo de rádios sem seleção o foco entra no primeiro rádio, não necessariamente em "Guerreiro"; o teste confere "um rádio marcado".

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- `npx vitest run`: 60 arquivos, 1309 testes.
- e2e `party` + `app` (MSW): 82 passaram (inclui os 6 novos da T-125).
- `npm run test:build`: REQ-05 ok.

## Como verificar

Com `VITE_USE_MOCKS=true`: `/novo` mostra "De 0 a 5 ajudantes de IA."; `/grupo/fixture.party-helper-presentation` mostra "Passo 1 de N" e o aviso; depois de pular, "Membros" marca "Lia (host)" com ▶.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-125 helper limits hint, current member mark and presentation steps`
