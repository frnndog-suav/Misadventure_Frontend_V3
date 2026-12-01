# 169 — Detalhe da carta em tela inteira

- **Data** 2026-11-30
- **Status** T-130 aguardando revisão · REQ-138 (alinha o REQ-129)
- **Documentos** spec v1.27: T-130 `[x]`. Contrato sem mudança (v1.33).

## Objetivo

O detalhe da carta passa a ser o modal do REQ-137: no `body`, cobre a tela inteira, carta ampliada e "Fechar".

## Decisões

- Só o `modal` de `useCardDetail` mudou; quem usa o gancho (mão/`DetailCard`, zonas do mapa, bens da negociação) não mudou.
- O título do modal é "Detalhe: {nome}", o mesmo nome acessível de antes (testes do REQ-129 intactos).
- `close()` continua devolvendo o foco à carta explicitamente (no clique direito o elemento ativo pode não ser a carta).
- O CSS `.detail-card-modal` saiu do `src/index.css`; a ampliação da carta (`font-size: 1.15rem`) ficou em `.detail-card-zoom`, um invólucro dentro do `Modal`. `.settings-dialog` ficou como estava.

## Arquivos

- `src/ui/cards/cardDetail.tsx`, `src/ui/cards/DetailCard.test.tsx` (REQ-138).
- `src/index.css`.
- `tests/e2e/party/table.spec.ts` (REQ-138).
- `docs/SPEC-FRONTEND.md`.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- Vitest relacionados a `cardDetail.tsx`: 9 arquivos, 423 passaram.
- e2e `party` (`VITE_USE_MOCKS=true`): 78 passaram.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-os-teimosos` → clique direito numa carta da mão ou numa zona do mapa.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-130 full screen card detail modal`
