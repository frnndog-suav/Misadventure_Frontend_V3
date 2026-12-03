# 211 — T-167 — Organizar a mesa

- **Data** 2026-12-03 · **Spec** REQ-172 e D-82 · **Retomada** T-166 no registro 210

## Alterações

- `CollectionsSection.tsx`, `CardsSection.tsx` e `api/editor.ts` permitem à barra e à mesa usar a mesma consulta de cartas. O popover não modal oferece os três arranjos e fecha ao aplicar um deles. O botão fica desabilitado enquanto não há cartas disponíveis na lista atual.
- `tableLayout.ts` calcula a grade e as pilhas a partir da área visível e dos campos recebidos. O zoom cai de 100% em passos de 10 pontos percentuais, com 25% como piso, e o deslocamento volta à origem. Quando há mais de uma grade possível no mesmo zoom, usa a maior quantidade de colunas que cabe na largura.
- `CardTable.tsx` e `EditorPage.css` mostram os rótulos das pilhas e substituem as posições das cartas organizadas no armazenamento da coleção. Cartas ocultas por filtro conservam suas posições. Os rótulos são descartados ao mover uma carta, mudar o filtro ou trocar de coleção.
- `tableLayout.test.ts`, `collections-bar.spec.ts` e `table-organize.spec.ts` cobrem geometria, zoom, ordem dos grupos, abertura e fechamento do painel, arrasto, filtros e persistência.

## Verificações executadas

- Os três testes unitários novos falharam inicialmente pela ausência do cálculo de organização. Após a implementação, passaram os sete testes de `tableLayout.ts`, incluídos nos 309 testes aprovados do editor e do cliente do editor.
- Os 37 e2e do editor passaram na primeira tentativa no Chromium com MSW. A checagem de tipos e o lint dos arquivos TypeScript alterados passaram.

## Roteiro de verificação

**🖥️ FRONTEND — VERIFIQUE NO CHROMIUM COM MSW**

1. Abra a aplicação frontend em `/lab/editor`. Confirme que “Organizar” está desabilitado até escolher “Coleção de Teste”.
2. Desloque a mesa e mova uma carta. Abra “Organizar” e escolha “Grade”. Confira que o painel fecha, a grade parte do canto e as cartas ficam na ordem da lista, sem sobreposição. O zoom deve ser o maior que permite caber na mesa, respeitando o piso de 25%.
3. Escolha “Pilhas por tipo” e depois “Pilhas por raridade”. Confira as pilhas em leque, cada uma com o rótulo e a contagem. “Sem raridade” deve aparecer por último. Arraste uma carta e confira que ela muda de lugar e os rótulos somem.
4. Aplique uma pilha novamente e recarregue a página. Confira que o arranjo e o zoom voltam. Os rótulos só reaparecem ao aplicar outra organização. Aplique uma pilha e troque o filtro ou a coleção para conferir que os rótulos somem.
5. Caso de borda. Na “Coleção de Teste”, filtre por “Missão de zona” em uma sessão MSW sem missões criadas. Confira a mensagem “Nenhuma carta neste filtro.” e o botão “Organizar” desabilitado.

## Pendências

- A T-168 trata o menu de ações rápidas e a ampliação pelo visualizador.
