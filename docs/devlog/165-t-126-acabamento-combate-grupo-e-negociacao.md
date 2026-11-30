# 165 — Acabamento do recrutamento, do combate em grupo e da negociação

- **Data** 2026-11-30
- **Status** T-126 aguardando revisão · REQ-133, REQ-134 · D-75
- **Documentos** spec v1.22 (T-126 `[x]`, D-75, histórico). Contrato sem mudança (v1.33).

## Objetivo

Acabamento só de apresentação do recrutamento, do combate em grupo (REQ-133) e da negociação (REQ-134), sem mudar textos e comportamentos dos REQ-110 a REQ-124.

## Decisões

Ver D-75 na spec. Resumo:

- Inimigos continuam na lista "Participantes" (o e2e do chefe final compara os itens dela), marcados com `data-side="enemy"`: borda de perigo, negrito e ⚔. O combatente da vez recebe `aria-current` (▶ da D-74).
- Convite, recrutamento e desempate com a moldura `campaign-invite`.
- Lados da oferta lado a lado (`trade-sides`). Bens com carta são focáveis e abrem o detalhe do REQ-129; o modal vai para o `body` por portal (dentro do `label` ele entrava no nome do campo).
- `data-trade-outcome` no status e no passo da apresentação, com ✓/✕/⊘ por `::before` (fora do texto).
- Nenhuma lib nova.

## Arquivos

- `src/features/party/CombatPanel.tsx`, `CombatRecruitment.tsx`, `TradeOffer.tsx`, `PartySession.tsx`, `HelperPresentation.tsx`, `src/index.css`.
- Testes: `PartySession.test.tsx` (REQ-133), `TradeOffer.test.tsx` (REQ-134), `tests/e2e/party/trade-combat-finish.spec.ts` (1280×720 e 2560×1440, recusa preservando a oferta).

## Problemas

- Como na T-125, os e2e rodaram num servidor próprio (porta 5174, `VITE_USE_MOCKS=true`) com config temporária, removida depois.
- O `getByText` não acha texto dividido em elementos ("5 × " + bem); o teste novo usa `toHaveTextContent`.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- `npx vitest run`: 60 arquivos, 1314 testes.
- e2e `party` (MSW): 76 passaram (inclui os 5 novos).
- `npm run test:build`: REQ-05 ok.

## Como verificar

Com `VITE_USE_MOCKS=true`: `/grupo/fixture.trade-capacity` → Negociar, lados lado a lado, Shift+F10 num bem abre o detalhe, recusa mantém a revisão; `/grupo/fixture.group-combat-invite` → inimigos com ⚔ e borda vermelha.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-126 group combat highlights and side by side trade offer`
