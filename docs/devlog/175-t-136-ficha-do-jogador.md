# 175 — Ficha do jogador

- **Data** 2026-12-01
- **Status** T-136 aguardando revisão · REQ-145 (e o clique na esteira do REQ-144)
- **Documentos** spec v1.33: T-136 `[x]`, D-77 item 17. Contrato sem mudança (v1.33).

## Objetivo

O avatar do jogador da vez, no canto superior esquerdo do cabeçalho, é o botão "Ficha de {nome}"; ele e os nomes da esteira do relógio abrem o modal "{nome}" (REQ-137) com a seção do membro, que sai da gaveta provisória.

## Decisões (autor, 2026-12-01)

- Todas as seções saem da gaveta, inclusive a do host com os controles do Preparar, a build, a pasta, as missões e o inventário; até a T-137 elas ficam dentro da ficha do host.
- O painel lateral do inventário (REQ-130) e o botão "Inventário" da gaveta saem; o inventário fica no lugar dentro da ficha. A opção de lado em "Configurações" fica sem efeito até a T-137.
- Avatar: glifo de texto com a inicial do nome da classe primária, até chegarem os ícones.
- A lista "Membros" (REQ-16, REQ-131) continua na gaveta: o REQ-145 não lhe dá outro lugar.

## Arquivos

- `src/features/party/PartySession.tsx`: `sheetMemberId` na sessão; avatar no `header`; nomes da esteira viram botões; `PreparedMatch` mostra a ficha num `Modal` no lugar das seções; o painel lateral (`inventory`, `useInventorySide`) sai do `MemberState`.
- `src/index.css`: `.hud-avatar` e os botões da esteira; CSS órfão removido (`.table-toolbar`, `.inventory-drawer`).
- Testes unitários: 3 testes novos (REQ-145); 3 testes do painel lateral (REQ-130) removidos; `PartySession`, `MarketPanel` e `TradeOffer` abrem a ficha antes de ler a seção (helpers `openInventory` e `openSheet`).
- e2e: `hud.spec.ts` (REQ-145 novo); `party-session`, `effects`, `mount`, `solo-layout` abrem a ficha; o teste do painel lateral em `table.spec.ts` foi removido; `trade-combat-finish` fecha o popover da zona antes de usar o editor.

## Problemas

- Em 2560×1440, com a gaveta mais estreita, o popover da zona passou a cobrir o editor de negociação aberto por "Negociar" (o popover continua aberto, D-77 item 12). O e2e fecha o popover; o comportamento fica para a revisão do autor.
- Se o botão focado some dentro da ficha (ex.: "Guardar"), o Esc não chega ao modal até o foco voltar a ele; o botão "Fechar" funciona.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- Vitest: 1353 passaram (suíte toda).
- e2e `party` (MSW, `VITE_USE_MOCKS=true`): 83 passaram.
- `test:build`: laboratório fora do release.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/fixture.party-with-3-helpers-recovery` → botão "G" no canto superior esquerdo.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-136 player sheet`
