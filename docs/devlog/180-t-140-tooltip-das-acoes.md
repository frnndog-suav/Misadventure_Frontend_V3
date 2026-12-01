# 180 — Tooltip das ações

- **Data** 2026-12-01
- **Status** T-140 aguardando revisão · REQ-150
- **Documentos** spec v1.40: T-140 `[x]`, D-77 item 21. Contrato sem mudança (v1.33).

## Objetivo

Mostrar, ao passar o mouse ou focar uma ação da partida, um tooltip (REQ-137) com a descrição da ação em uma frase, tirada do catálogo de termos (D-20).

## Decisões

- Textos e escopo aprovados pelo autor em 2026-12-01: ações do popover da zona (Iniciar evento, Recuperar e as três opções, Ajustar deck, Vasculhar, Usar cofre, Ir ao Ferreiro, Oficina do Artífice, Ir ao Mercado, Salvar ponto de respawn, Concluir dimensão, Negociar) e "Encerrar a vez". Botões internos dos painéis ficam de fora.
- Textos sem números (custos e valores são do backend), em `actionCatalog` de `src/ui/terms.ts`.
- `ActionButton` em `PartySession.tsx` envolve o botão no `Tooltip`.
- `Tooltip`: com o tooltip aberto, Esc fecha só ele (`stopPropagation`); sem isso, o Esc numa ação fechava também o popover da zona.

## Arquivos

- `src/ui/terms.ts`, `src/ui/overlays/Tooltip.tsx`, `src/features/party/PartySession.tsx`.
- Testes: `PartySession.test.tsx`, `TradeOffer.test.tsx`, `overlays.test.tsx`; e2e `tests/e2e/party/party-session.spec.ts`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-os-teimosos` → clicar na zona atual → passar o mouse em "Recuperar".

## Problemas

- O `.env.development.local` do autor tem `VITE_USE_MOCKS=false`; os e2e só passam com `VITE_USE_MOCKS=true` no ambiente (ex.: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party`). O arquivo não foi alterado.

## Checks

typecheck, lint, guarda, format:check, 780 unitários relacionados, 90 e2e de `party`, `test:build`: verdes.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-140 action tooltips`
