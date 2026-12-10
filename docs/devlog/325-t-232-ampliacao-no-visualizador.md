# 325 — T-232: ampliação no visualizador

**Data:** 2026-12-10 · **Spec:** v2.21 · **Requisito:** REQ-238 · **Horas:** `null`

Retomada do registro 324. A ampliação pelo visualizador ou pela ação **Ampliar visualização** da grade abre a carta completa na área da mesa. **Visualizar arte** abre a mesma sobreposição no modo de arte. O botão **Mostrar somente a arte** sinaliza o modo ativo e permite alternar no canto inferior direito. Esc fecha a sobreposição, inclusive com o alternador focado, e devolve o foco à carta de origem.

Arquivos da etapa: `CardEnlargement.tsx`, `CardTable.tsx`, `CardsSection.tsx`, `CollectionsSection.tsx`, `EditorPage.css`, `CardTable.test.tsx`, `CollectionsSection.test.tsx`, `card-enlarge.spec.ts`, checklist da spec e índice do devlog.

As duas regressões de integração falharam antes da implementação pela ausência da ação e do alternador. Passaram 40 testes em três arquivos do Editor e seis cenários no Chromium com MSW. A primeira execução no Chromium teve um timeout ao carregar a grade e encontrou uma expectativa desatualizada para o subtítulo do atributo. A execução seguinte passou com a expectativa alinhada ao frame atual. Typecheck, ESLint, Prettier do código e `git diff --check` passaram.

Na revisão visual da T-237, abrir **Ampliar visualização** pelo menu de uma carta e conferir se a carta inteira cabe na área da mesa, com o alternador no canto inferior direito. Ativar o modo de arte e pressionar Esc com o alternador focado. A sobreposição deve fechar e o foco deve voltar à carta da grade. Como caso de borda, abrir **Visualizar arte** em uma carta sem imagem e conferir a arte substituta e o retorno à carta completa pelo alternador.
