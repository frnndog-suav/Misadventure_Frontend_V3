# 210 — T-166 — Ajudas em popover

- **Data** 2026-12-03 · **Spec** REQ-171 e D-82 · **Retomada** T-165 no registro 209

## Alterações

- `CollectionsSection.tsx` e `EditorPage.css` colocam os nove comandos da mesa e os controles de importação em popovers ancorados nos botões da barra. A escolha do arquivo fecha o painel antes de processar o JSON. O estado de substituição e os avisos do REQ-26 mantêm o comportamento anterior.
- `Popover.tsx` permite aos dois painéis preservar o foco devolvido ao botão quando o clique fora fecha o diálogo.
- `CollectionsSection.test.tsx`, `CollectionTools.test.tsx`, `collections-bar.spec.ts`, `collections.spec.ts` e `import-export-assets.spec.ts` cobrem a barra, os diálogos, o retorno do foco e os fluxos de importação pelo novo campo.

## Verificação

- Antes da implementação, os testes atualizados falharam pela ausência dos botões e diálogos esperados. Depois da correção, passaram 323 testes unitários do editor, da API do editor e dos componentes de sobreposição. A checagem de tipos e o lint dos arquivos TypeScript alterados passaram.
- A suíte completa do editor no Chromium com MSW teve 33 testes aprovados na primeira tentativa e três aprovados na repetição (REQ-21/22, REQ-24/164 e REQ-24). Os cenários dos popovers passaram na primeira tentativa da rodada final.
- No Chromium com MSW, abrir `/lab/editor` e clicar em “Ajuda da mesa”. Esperar os nove comandos e confirmar que Escape ou clique fora fecha o painel e devolve o foco ao botão.
- Caso de borda no Chromium com MSW. Abrir “Importar coleção” sem coleção escolhida e selecionar um JSON com conteúdo inválido. Esperar que o painel feche, o foco volte ao botão e “Problemas” apareça abaixo da barra.

## Pendências

- As ações de organização e os atalhos descritos na ajuda seguem nas tarefas T-167 e T-168.
