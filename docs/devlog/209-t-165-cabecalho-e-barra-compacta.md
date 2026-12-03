# 209 — T-165 — Cabeçalho e barra compacta

- **Data** 2026-12-03 · **Spec** REQ-170 e D-82

## Alterações

- `EditorPage.tsx` e `EditorPage.css` reúnem o link de volta, o título e as abas no cabeçalho. As páginas de formulário usam o cabeçalho anterior.
- `CollectionsSection.tsx` ordena as ações da coleção e inclui “Organizar” desabilitado até a T-167. Os controles de importação ficam na barra até a T-166.
- `CardsSection.tsx` retira o título visível e mantém os nomes acessíveis da região e da lista. `EditorSplit.tsx` e o CSS preenchem a altura restante, inclusive após a exibição de status e problemas.
- `EditorPage.test.tsx`, `CollectionsSection.test.tsx`, `collections-bar.spec.ts` e `collections.spec.ts` cobrem a estrutura e a navegação. Após criar uma coleção, o teste move o ponteiro para o cabeçalho para verificar o visualizador fora do estado de prévia por hover.

## Verificação

- Os dois casos unitários do REQ-170 falharam antes da implementação pelos elementos ausentes. A suíte unitária do editor passou com 253 testes. A checagem de tipos e o lint dos arquivos alterados passaram.
- A suíte e2e do editor passou com 36 testes em série no Chromium com MSW. A execução paralela apresentou falhas em cenários que passaram na rodada final.
- No Chromium com MSW e janela de 1280 × 720, abrir `/lab/editor?colecao=fixture`. Cabeçalho e barra ocupam uma linha cada, “Organizar” fica desabilitado, a mesa chega à base da janela sem rolagem da página e a largura ajustada do visualizador volta ao recarregar.
- Caso de borda no Chromium com MSW. Um JSON com erro de conteúdo exibe “Problemas” abaixo da barra. O espaço restante é distribuído entre a mesa e o visualizador.

## Pendências

- A ajuda em popover e as ações de organização seguem nas tarefas T-166 e T-167.
