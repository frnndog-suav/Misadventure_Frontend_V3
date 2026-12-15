# T-244 — Textos dos tooltips de recurso

- Data 2026-12-15
- REQ-249, D-130

## Objetivo

Pôr nos tooltips dos sete ícones de recurso os textos do autor nas quatro partes ("O que é", "O que faz", "Exemplo", "No jogo").

## Passos

1. Rascunhos dos textos, com base no README (5.3, 7.2, 9.1, 11.1, 12.2, 4.4, 22), aprovados pelo autor sem mudanças.
2. Testes primeiro: `ResourceIcon.test.tsx` (as quatro partes, na ordem, em cada recurso; e os textos do Ouro), `hud.spec.ts` e `resource-icons.spec.ts` (tooltip com as partes). Red confirmado com 8 falhas.
3. `resourceCatalog` com `help` obrigatório. Saem o fallback, o campo `description` e a prop `help` do `ResourceIcon`.
4. O `REQ-142` de `PartySession.test.tsx` esperava a descrição acessível "Vida" (estado de transição) e passou a esperar as quatro partes.

## Decisões

Veja a D-130.

## Como verificar

`VITE_USE_MOCKS=true npx playwright test tests/e2e/party/hud.spec.ts tests/e2e/party/resource-icons.spec.ts` (o `.env.development.local` do autor desliga os mocks; sem a variável, a página mostra "Servidor indisponível").

## Checks

Guarda, tipos, lint, formatação, 1024 unitários afetados, 21 e2e de `party` e `test:build` (laboratório fora do release).

## Backend

Sem dependência.

## Commit sugerido

`feat/t-244 resource tooltip texts`
