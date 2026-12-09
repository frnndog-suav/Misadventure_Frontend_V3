# 311 — Revisão do guia de geração de cartas

- **Data** 2026-12-09 · **Referência** REQ-181 da FEAT-37 · **Retomada** devlogs 224 e 231.
- **Horas da sessão** `null`.

Revisão de `docs/PROMPT-GERACAO-DE-CARTAS.md` a pedido do autor: conferir contra o README e o contrato v1.82, reorganizar para leitura por IA e acrescentar instruções de arte e de ordem de criação.

## Correções

- Contrato citado passou de v1.58 para v1.82. Entraram `restrictPayment` (aditivo de restrições de pagamento), a duração da habilidade Contínua (só `forOwnCombatTurns`/`forCombatCycles`, `null` nas outras formas), a recusa de `whileSourceActive` em efeitos de habilidade, a recusa de `untilEventEnd`/`untilEventPhaseEnd` em desfechos de combate, os campos de apresentação de classe e `coverAssetId` da coleção.
- Exemplo de zona Urbana usava o local "Vila" (Habitada, README 3.3): virou "Cidade das Lanternas"/"Cidade", com a missão e a Dimensão ajustadas.
- Exemplo de ferramenta "Lanterna" vasculhava zona Rural: virou "Foice" (Florestal/Rural, README 12.6) com preço de estoque 20 (README 24.1).
- Fichas de Item, Missão e Dimensão ganharam os campos que o JSON exige (estoque, ferramenta, receita, booster, etapas, decks por tipo de zona, prêmio). Montaria perdeu "Slots extras", que é benefício fixo do jogo (README 26).
- Missão: a carta concluída sai do jogo na partida (README 21.2), no lugar de "não se repete por jogador".

## Acréscimos

- §2 ordem recomendada de criação (itens e equipamentos → eventos aleatórios, começando pela Urbana → combate → missões → zonas → montarias → Dimensão) e ficha de tema.
- §3.4 checklist de aceitação da imagem, lista de palavras proibidas no prompt e limites de upload (2 MB, PNG/JPEG/WebP).
- §4 vocabulário com a chave JSON ao lado do termo pt-BR; §5.3 escalas de referência (estoque, tesouros, montarias, Pico por fonte).
- Validação do mapa com Urbana completa, decks por tipo de zona e Vasculhar coerente.

## Verificação

- Os dois blocos JSON passam em `JSON.parse`; `npx prettier --check` passou.
- Sem nova validação pela API: os exemplos mudaram só em textos e na ferramenta (campos e formatos iguais aos validados no devlog 223).
- Sem dependência de backend: o guia é só do frontend e não altera o contrato.
