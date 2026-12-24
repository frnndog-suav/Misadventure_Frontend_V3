# 476 — T-333 — Fluidez da mão

**Data:** 2026-12-24 · **Etapa:** T-333 (REQ-308; D-171) · SPEC 2.146 · **Status:** aguardando revisão

## Objetivo

Ponto 4 da pasta `FIXES/`: a mão estava apertada e a ampliação das cartas era abrupta.

## O que mudou

- `src/index.css`: a vaga da carta passou de 5rem para 6rem e encolhe em mãos grandes; o leque abre no máximo 24°; a margem lateral do leque passou de 3rem para 7rem. A ampliação usa `ease-out` em 375 ms. A carta ampliada sobe 4rem a mais.
- `tests/e2e/party/table.spec.ts`: dois testes do REQ-308 em 1280×720 e 2560×1440.

## Decisões

- **Carta ampliada mais alta:** antes, os 16rem dela cobriam as vagas vizinhas até quase a borda da tela, e o ponteiro pulava cartas. O custo é um vão embaixo da carta aberta, na própria vaga.
- **Empilhamento:** a vaga sobe na hora e desce em degraus que começam um nível abaixo (`steps(7, jump-start)`). Antes, o `z-index` era interpolado nos dois sentidos e a carta que voltava ficava na frente durante meia transição.
- **Ponteiro acima do foco:** depois de um clique a carta mantém o foco e continua aberta; a do ponteiro passa na frente.
- **Só CSS:** a transição já revertia do ponto em que estava; não foi preciso `@react-spring/web`.

## Problemas

O giro das cartas das pontas passava 24px da janela com 30 cartas; a margem lateral maior resolveu.

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev`, depois `/grupo/party-os-teimosos`.

```
npx playwright test tests/e2e/party/table.spec.ts tests/e2e/party/interaction.spec.ts
```

## Checks

Guarda, tipos, lint, formatação e `npm run test:build` passaram. E2E da mesa e da interação: 25 de 25. Nenhum unitário ligado a `src/index.css`.

## Backend

Nenhuma dependência. Contrato sem mudança. Validado só com MSW.

## Commit sugerido

`feat/t-333 smoother hand fan and card zoom`
