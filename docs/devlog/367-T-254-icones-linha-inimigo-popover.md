# T-254 — Ícones na linha do inimigo, margem da rolagem e popover da carta

- Data: 2026-12-16
- Horas: null
- REQ-257, D-139 (spec 2.50)

## O que mudou

- **Ícones do inimigo:** saem do cabeçalho (`CardFrame.tsx`) e ficam na linha do nome do inimigo, à direita (`EnemyIconList` em `CombatEventFace.tsx`). A vida vem primeiro (`cardFace.ts`). A fileira não quebra; se faltar espaço, quem quebra é o nome. No carrossel, a fileira acompanha o inimigo visível.
- **Margem da rolagem:** o corpo do evento (`.ma-event-body`) ganhou o mesmo afastamento de 3% embaixo que já tinha em cima. Antes, a janela de texto ia até a faixa da moldura e, com rolagem, o último bloco parecia colado nela (medido: 6 px embaixo contra 9,4 px em cima).
- **Glossário:** entram `creature`, `enemyCategory`, `element`, `usesPerTurn`, `abilityTarget` e `behavior`, com textos propostos pelo agente e aprovados pelo autor. Como o `TermText` destaca nomes com inicial maiúscula, "Criatura", "Categoria", "Elemento", "Alvo" e "Comportamento" passam a ser destacados também em textos corridos.
- **Popover de informações:** rótulos do inimigo e "Limiar de fuga" usam `Term`. Cada habilidade vira uma ficha (tabela termo | valor) com os termos do glossário; os textos próprios com exemplos foram substituídos pelos do glossário (Classes permitidas, Cargas necessárias e Efeitos mantêm a ajuda própria, porque não são termos do glossário). O popover entra com deslocamento e esmaecimento (`--duration-screen`, sem animação com movimento reduzido), tem sombra em camadas, realce de borda e cabeçalho fixo; blocos e fichas ganharam moldura.

## Testes

- Unitários: `CombatEnemyIcons.test.tsx` (ordem com vida primeiro; fileira na linha do nome, fora do cabeçalho), `CombatEventCard.test.tsx` (termos destacados), `DetailCard.test.tsx` (ficha da habilidade), `Term.test.tsx` (catálogo).
- E2E `tests/e2e/editor/combat-card.spec.ts`: dois testes REQ-257 (ícones na linha do nome; margem com rolagem). O teste antigo do REQ-252 que conferia os ícones no cabeçalho foi substituído. Três testes mediam posições durante a animação de entrada ou do carrossel e falharam depois que os ícones passaram para o corpo animado; agora esperam o layout parar.

## Problemas

- O e2e reaproveita o servidor da porta 5173; com `VITE_USE_MOCKS=false` em `.env.development.local`, a "Coleção de Teste" não existe e os testes do Editor falham. Rodados com um servidor MSW separado na porta 5199 (config temporária fora do repositório).
- `EditorPage.test.tsx` ("REQ-19 e REQ-164: com sucesso…") falha às vezes com a suíte inteira e passa sozinho; não é desta tarefa.

## Commit sugerido

`style/t-254 enemy icons on name line, scroll margin and card info popover`
