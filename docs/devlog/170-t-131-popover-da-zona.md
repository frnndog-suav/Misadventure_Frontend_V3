# 170 — Popover da zona com as ações

- **Data** 2026-11-30
- **Status** T-131 aguardando revisão · REQ-139 (alinha os REQ-34, REQ-35 e REQ-37)
- **Documentos** spec v1.28: T-131 `[x]`, D-77 item 12. Contrato sem mudança (v1.33).

## Objetivo

Clicar numa zona do mapa abre um popover (REQ-137) ancorado nela com a carta, "Travessias com" e as ações. A seção "Zona escolhida" sai da tela.

## Decisões

- `PartyMap` guarda a zona clicada como âncora e abre o `Popover` com título "{title}". Fechar (Esc, "Fechar", clique fora) não desmarca a zona.
- Na zona do host, o popover mostra `HereActions` (novo, em `PartySession.tsx`): os botões que ficavam em "A vez" (Recuperar, Ajustar deck, Vasculhar, Usar cofre, Ferreiro/Oficina, Ir ao Mercado, Salvar ponto de respawn, Concluir dimensão, Negociar) e "Iniciar evento" (saiu do `RandomEventPanel`). Mesmos textos, pedidos e estados.
- Nas outras zonas, só "Movimentar para {title}" (e as variantes "passando por") ou "Sem pontos de ação para Movimentar."; as ações da zona aparecem na lista da própria carta, sem botões.
- "Recuperar" é um botão (`aria-expanded`) que mostra o grupo com as três opções.
- "Encerrar a vez" continua em "A vez" até a T-135 (relógio). Painéis de missões e controles do evento em curso não mudaram.
- Ações que abrem painel (Ajustar deck, Usar cofre, Mercado, Ferreiro, Oficina) fecham o popover (`hereActions` recebe `close`); o painel fica ao lado do mapa. Motivo: a carta da zona no popover também tem regiões "Mercado"/"Ferreiro" e o popover cobria o painel. Ações enviadas direto mantêm o popover (D-77 item 12).
- `Popover` (REQ-137), achados no navegador real: reposiciona com `ResizeObserver` quando o conteúdo cresce (a carta chega depois e o popover saía da janela); sem espaço acima nem abaixo, fica no lado com mais espaço com `maxBlockSize` e rolagem (`place.ts`, testes novos em `place.test.ts`); `:focus-visible` dos controles dentro de modal/popover (o estilo era só de `.campaign`); a devolução do foco usa `preventScroll` (rolar no meio de um clique fora fazia o clique se perder).
- Testes: helper `openHere()` (unitários e e2e) clica a zona com `aria-current="location"`; depois de abrir um painel, os testes reabrem o popover para conferir o botão desabilitado. No teste de compor a negociação, o popover é fechado depois de "Negociar".

## Problemas

- O `Modal` do detalhe da carta (T-130) devolve o foco ao elemento ativo de quando abriu, depois do `close()` focar a carta. No teste da Negociação (REQ-134) o elemento ativo passou a ser a zona (o popover devolve o foco a ela); o teste agora foca o item antes do clique direito, como o navegador faz. Não mexi no `Modal`.
- O e2e precisa de `VITE_USE_MOCKS=true`; sem ele todos os testes de `party` falham com "Servidor indisponível".

## Arquivos

- `src/features/party/PartyMap.tsx`, `PartySession.tsx`, `RandomEventPanel.tsx`.
- `src/ui/overlays/Popover.tsx`, `place.ts`, `place.test.ts` (novo), `overlays.css`.
- `src/features/party/PartySession.test.tsx` (REQ-139 e os testes das ações), `MarketPanel.test.tsx`, `BlacksmithPanel.test.tsx`, `TradeOffer.test.tsx`.
- `tests/e2e/party/party-session.spec.ts`, `mount.spec.ts`, `random-event.spec.ts`, `trade-combat-finish.spec.ts`, `solo-layout.spec.ts`.
- `docs/SPEC-FRONTEND.md`.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- Vitest `src/features/party` + `src/ui`: 532 passaram.
- e2e `party`, `app` e `lab` (`VITE_USE_MOCKS=true`): 115 passaram.
- `test:build`: laboratório fora do release.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-os-teimosos` → clique em "Porto Cinzento" no mapa.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-131 zone popover with actions`
