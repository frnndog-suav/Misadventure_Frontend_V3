# 224 — Revisão do prompt de geração de cartas

- **Data** 2026-12-03 · **Referência** REQ-181 da FEAT-37 · **Retomada** devlog 223.
- **Horas da sessão** `null`.

A revisão de `docs/PROMPT-GERACAO-DE-CARTAS.md` detalhou a relação entre mapa, decks, efeitos, combate e conclusão. Corrigiu a regra de aparição dos chefes de evento, as origens de montarias e a disponibilidade de estábulos. O guia agora separa lotes comuns, mapas e dimensões completas e repete o mesmo formato de ficha em cada carta.

## Verificação

- Conferência das regras relevantes com o manual e da exportação com REQ-181 e o contrato da FEAT-37. Os dois exemplos JSON continuam iguais aos do devlog 223 e passaram por leitura com `JSON.parse`. Foi conferido que o exemplo Markdown inclui o bloco PSX completo.
- Cenário de conferência do guia: um pedido de três eventos Pantanosos e dois equipamentos com limite de imagens deve retornar cinco fichas na ordem pedida, com tabela e prompt completo em cada uma. Cada imagem indisponível ocupa a primeira posição da ficha com `Imagem pendente`.
- Caso de borda: se um mapa parcial não vier acompanhado de sua Carta de Dimensão, a validação informa a pendência das referências externas e ainda confere a composição das zonas recebidas.

Sem execução de partidas, geração de imagens ou nova validação pela API nesta revisão documental.
