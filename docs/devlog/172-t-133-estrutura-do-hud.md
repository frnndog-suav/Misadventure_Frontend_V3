# 172 — Estrutura do HUD e faixa de status

- **Data** 2026-12-01
- **Status** T-133 aguardando revisão · REQ-141, REQ-142
- **Documentos** spec v1.30: T-133 `[x]`, D-77 item 14. Contrato sem mudança (v1.33).

## Objetivo

A tela do grupo vira HUD: cabeçalho colado no topo e nas laterais (nome do grupo e "Dimensão: {nome}"), faixa de status do host logo abaixo, palco (mapa ou combate) ocupando o resto, mão com o deck e os contadores fixa na borda inferior. A página não rola.

## Decisões

- Gaveta provisória "Painéis provisórios" à esquerda do palco (escolha do autor, D-77 item 14): guarda, com os mesmos textos, o que só ganha lugar novo nas T-134 a T-139. Fica à esquerda porque o painel do inventário (REQ-130) abre à direita e cobria os botões das seções do membro.
- O cabeçalho fica fora do `<main>` (é o `banner` da página). "Dimensão:" saiu de "A vez".
- Palco: o mapa ocupa a altura que sobra (a câmera da T-132 cresce junto); os painéis abertos pelas ações da zona seguem ao lado do mapa; o editor de negociação fica no topo do palco, com largura para os lados lado a lado (REQ-134). Combate e painéis rolam dentro do palco até virarem modal.
- Faixa de status: cada item é um `img` focável com o `Tooltip` do REQ-137 (texto = nome do termo). Ícones são glifos de texto (◉ ♥ ▲ ✦) até o autor entregar as imagens.
- Testes antigos que fixavam a ordem no DOM ("vem antes de A vez", "Mapa depois de Cidade inicial") passaram a conferir o lugar novo do REQ-141 (palco ou gaveta). Nenhum critério foi removido.

## Problemas

- A porta 5173 estava ocupada por um `npm run dev` do autor com `.env.local` em `VITE_USE_MOCKS=false`; o Playwright reaproveitava esse servidor e tudo falhava com "Servidor indisponível". Os e2e rodaram num Vite separado na porta 5180 com `VITE_USE_MOCKS=true` (config temporária, apagada ao fim).

## Arquivos

- `src/features/party/PartySession.tsx` (HUD, `StatusStrip`, `PreparedMatch` com `combatStage`, `drawerStart`, `drawerEnd`), `src/index.css`.
- `src/features/party/PartySession.test.tsx`, `MarketPanel.test.tsx`.
- `tests/e2e/party/hud.spec.ts` (novo).
- `docs/SPEC-FRONTEND.md`.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- Vitest `src/features`: 442 passaram.
- e2e `party` e `app` (MSW): 94 passaram.
- `test:build`: laboratório fora do release.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-os-teimosos`, em 1280×720 e 2560×1440.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-133 hud structure and status strip`
