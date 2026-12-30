# 585 — T-391, T-406, T-407, T-408 e T-419: evento aleatório, Técnica e aviso de vez

**Data:** 2026-12-29 · **Spec:** 2.237 (D-202)

## O que mudou

- **Evento (T-406).** Faixa de três etapas no topo, uma linha por requisito, "Desistir" e "Fugir" no rodapé com o custo dentro do botão. No resultado, a carta à esquerda e, à direita, o desfecho, "Reposição" e "Variação de Pico" com ajuda. Os recibos das cartas pagas saíram. `EscapeBanner` mostra "Fuga!" no evento e no combate.
- **Dissolução (T-391).** `PaymentDissolve` desenha, com as posições medidas antes da resposta, as cartas pagas que se desfazem. Elas deixam de voar para o descarte.
- **Consulta (T-407).** As miniaturas dos desfechos e dos materiais respondem ao clique e ao botão direito, sem acionar a carta de origem.
- **Técnica (T-408).** `TechniqueBar` acima da mão; o resumo ficou só informativo.
- **Aviso de vez (T-419).** Retrato e texto entram juntos em 340 ms, com sombra.

## Problemas

- O nome da carta do evento era cortado: agora quebra em linhas.
- "Voltar ao mapa" ficou perto demais da mão com o arranjo novo e ganhou respiro embaixo.

## Como verificar

`tests/e2e/party/` (`random-event`, `host-summary`, `turn-overlay`), `PartySession.test.tsx`, `HostSummary.test.tsx` e `RandomEventFace.test.tsx`. Medido em 1280×720 e 1920×1080: encontro e resultado sem rolagem e nenhuma carta voando ao pagar.

## Dependência do backend

Nenhuma.
