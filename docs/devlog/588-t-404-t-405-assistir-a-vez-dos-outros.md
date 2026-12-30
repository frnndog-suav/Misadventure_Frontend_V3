# 588 — T-404 e T-405: assistir à vez dos outros pelo mapa

**Data:** 2026-12-29 · **Spec:** 2.240 (D-205)

## O que mudou

- `turnWatch.ts` transforma `domainEvents` em passos visíveis e monta a partida como quem assiste a vê: estado de antes, moedas no ponto da sequência, sem ações nem encontro. `useTurnWatch` avança os passos (1,5 s; metade no dobro).
- A tela da partida deixa de ser trocada por uma página. `HelperPresentation` e `helperEvents` saíram.
- `MapCamera` ganhou `followZoneId`; `PartyMap`, `watchedId`, com a moeda que desliza de uma zona à outra em 480 ms.
- `FoundCard`: a carta achada em Vasculhar aparece na mesa por 2,8 s, sem prender a entrada.
- O elenco confirmado, que só aparecia na página antiga, segue visível na tela do convite.

## Onde cada resultado da própria vez aparece hoje

| Resultado | Lugar além do aviso |
| --- | --- |
| Equipar, guardar, transferir | Equipamentos e inventário na lateral |
| Abrir booster | Modal "Booster aberto" |
| Vasculhar com carta | `FoundCard` (o aviso saiu) |
| Vasculhar sem carta, carta deixada ou devolvida | só o aviso |
| Mercado, ferreiro e oficina | ouro e inventário; o detalhe só no aviso |
| Cofre e Ajustar deck | só o aviso, com a tela fechada |
| Recuperar, ponto de respawn | recursos no cabeçalho; o ponto, só no aviso |
| Efeito, habilidade e Técnica | só o aviso |

Os avisos sem outro lugar continuam, até o autor decidir.

## Problemas

- O StrictMode repetia o efeito da câmera e a deslocava duas vezes na abertura.

## Como verificar

`turnWatch.test.ts`, `PartySession.test.tsx` e `TradeOffer.test.tsx`; `helper-presentation.spec.ts` e `turn-overlay.spec.ts`. Grupo de exemplo: `fixture.party-helper-presentation`.

## Dependência do backend

FEAT-58 no contrato v1.185, `acordado`. Falta validar contra o backend real.
