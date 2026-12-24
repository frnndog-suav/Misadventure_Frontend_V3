# 478 — T-335 — Pasta TCG como pasta de cartas

**Data:** 2026-12-24 · **Etapa:** T-335 (REQ-310; D-173) · SPEC 2.148 · **Status:** aguardando revisão

## Objetivo

Ponto 13 da pasta `FIXES/`: a "Pasta TCG" era uma lista comprida, com uma carta grande por linha.

## O que mudou

- `src/features/party/CardBinder.tsx` (novo): duas páginas de 3×3 bolsos, uma cópia por bolso, divisórias, "Página anterior" e "Próxima página", canto dobrado, setas do teclado, controle junto da carta escolhida. A virada usa `@react-spring/web` e para com movimento reduzido.
- `PartySession.tsx`: `HostBinder` monta as divisórias e o Levar/Trazer do REQ-85; o modal abre com o foco na divisória. `MemberFolder` ficou só com a lista da ficha do ajudante e perdeu os controles, que não eram mais alcançáveis.
- `index.css`: bloco `.card-binder`. A carta do bolso é a mesma moldura do detalhe, reduzida com `zoom`.

## Decisões

- **D-173 (respostas do autor):** divisórias como abas com paginação própria; botões visíveis mais o canto.
- Divisórias são botões de alternância (`aria-pressed`), não `tab`: as setas ficam com as páginas.
- Bolsos da Pasta até a capacidade; a Build completa o par de páginas.
- "Página anterior"/"Próxima página" usam `aria-disabled`: com `disabled`, o foco cairia na página e Esc não fecharia o modal.
- O canto é `aria-hidden` e fora do Tab: repetiria os botões.

## Problemas

- A arte das cartas cobria o canto e roubava o clique (achado pelo e2e): `isolation: isolate` no bolso e `z-index` no canto.
- `var(--space-5)` não existe e zerava a margem das páginas (achado na captura de tela).
- Em 2560×1440 a fonte raiz é maior que 16px: o bolso é calculado em rem e o título da carta em px.
- O canto é um triângulo: no e2e, o clique vai dentro dele, não no centro da caixa.
- Continua: depois de "Levar"/"Trazer" o botão fica desabilitado e o foco cai na página (mesma limitação do devlog 477).

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev`, depois `/grupo/party-montaria` e o botão "Pasta TCG".

```
npx vitest related --run src/features/party/CardBinder.tsx src/features/party/PartySession.tsx
npx playwright test tests/e2e/party
```

## Checks

- Guarda, tipos, lint, formatação e `npm run test:build`: passaram.
- Unitários ligados aos arquivos: 609 de 609.
- E2E da área `party`: 174 de 174.

## Backend

Nenhuma dependência. Contrato sem mudança. Validado só com MSW.

## Commit sugerido

`feat/t-335 tcg folder as card binder`
