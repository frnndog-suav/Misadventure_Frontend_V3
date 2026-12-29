# 533 — Segunda revisão da partida (T-373 a T-379)

2026-12-28 · REQ-348 a REQ-359 · D-186 · SPEC-FRONTEND v2.193 · pasta `FIXES/`

## Objetivo

Entregar os pontos da revisão do autor que não dependem do backend: avisos, tapete da mão, resultado do combate, grafo da build, pagamento, inventário, telas cheias, zona e negociação.

## O que mudou

- **Avisos (T-373):** `src/ui/toast/`. Os avisos ficam no topo, em dois níveis. `PartySession` monta o aviso principal e os extras (mercado, ferreiro, entrega, vez de cada ajudante). O resumo dos ajudantes sai de `helperEvents.ts`, só com eventos recebidos.
- **Tapete (T-374):** `Playmat`, `handMoves` e `handFlights`. O voo das cartas compara o estado anterior com o recebido.
- **Combate e grafo (T-375):** carta do resultado no centro. Contadores grandes no grafo. `Tooltip` ganhou `nearPointer` e `avoid`.
- **Pagamento (T-376):** `src/ui/Carousel`.
- **Inventário (T-377):** `InventorySlots`, igual no modal, na ficha e no encontro. A paginação saiu.
- **Telas cheias (T-378):** `ZoneScreen` para Mercado (com abas), Ferreiro, Oficina, Cofre e Ajustar deck. "Voltar ao mapa" substitui "Cancelar".
- **Zona (T-379):** `ZoneChoice` (Recuperar e Vasculhar), `ZoneMembers` ("Nesta zona") e negociação em modal. `Popover` anima a saída e abre para o centro da janela.

## Decisões

- A mão some durante o resultado do combate, para a carta caber maior em 1280×720.
- O menu de cada membro abre dentro do popover da zona, sem uma segunda camada.
- No resultado de um evento, a mão não reage ao ponteiro: a carta ampliada cobria "Voltar ao mapa".
- Se a rede cair durante o envio, a tela cheia fecha para mostrar "Reenviar ação", e a lista montada se perde.
- Aberto para o centro, o popover pode cobrir a zona vizinha. Para ir até ela, feche-o antes.

## Problemas encontrados

- **As cartas não voavam:** as posições eram medidas antes de as cartas do catálogo chegarem. A medição passou a ocorrer a cada pintura.
- **Tela do cofre com 1801 px de altura:** `block-size: 100%` não tinha altura de referência no modal. Passou a `100dvh`.
- **Dica do grafo no lugar errado em clique rápido:** o foco chegava antes da atualização do ponteiro. Agora vale o `:hover` do elemento.

## Checks

Formatação, lint, tipos, guarda de `src/` e build de release: ok. Unitários: 2480 passaram, 1 pulado. E2e completo com MSW: 444 passaram e 1 falhou (REQ-156, lista de imagens do Editor, logo no início da rodada, em área sem mudança). Repetido 8 vezes isolado, passou em todas; a causa não foi investigada.

## Dependência do backend

FEAT-51 a FEAT-54 estão `proposto (FE)` (CONTRATO v1.172). T-380 a T-384 esperam o acordo. `FIXES/` fica até o último ponto. As imagens vão então para `docs/visual-references/`.

## Commit sugerido

`feat/rework match screens with toasts playmat and full screen zone actions`
