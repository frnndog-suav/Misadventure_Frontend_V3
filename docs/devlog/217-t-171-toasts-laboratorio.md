# 217 — T-171 — Toasts das operações do laboratório

- **Data** 2026-12-03 · **FEAT-37** · **Spec** v1.70, REQ-175 · **Contrato** v1.51

## Implementação

- `src/lab/labRoute.tsx` monta `LabLayout.tsx` acima da página inicial e do editor. O layout observa os resultados finais das mutações marcadas e conserva a pilha ao trocar de página ou aba do laboratório.
- `src/api/labMutationMeta.ts`, `editor.ts`, `labConfig.ts` e `labGrant.ts` identificam os resultados de gravação, incluindo publicação, duplicação, importação, upload, redefinição de parâmetros e doações. A validação de dimensão acionada pelo autor usa a variante alerta quando aponta problemas. As consultas de rotina seguem com seus estados locais.
- `src/lab/LabToasts.css` aplica sombra, faixa lateral por variante e barra de tempo. Cada notificação dura seis segundos e seu botão fecha somente aquele item. Os formulários preservam as mensagens de campo e as áreas de status existentes.

## Verificação

- `LabLayout.test.tsx` verifica a expiração independente. `LabPage.test.tsx` verifica o resultado da redefinição de parâmetros na rota real. `EditorPage.test.tsx` verifica a navegação, a pilha, o fechamento individual, os erros junto aos campos e o alerta de validação.
- Os quatro cenários do REQ-175 passaram em `npm.cmd test -- src/lab -t REQ-175`. Antes da implementação, o teste de integração do Editor falhou pela ausência da pilha de notificações.
- A primeira execução ampla de `npm.cmd test -- src/lab src/api/editor.test.tsx src/api/editorAssets.test.tsx src/api/labConfig.test.tsx src/App.test.tsx` passou em 508 testes de 21 arquivos. Após incluir os últimos cenários, a repetição de REQ-161, REQ-163 e REQ-175 em `LabPage.test.tsx` passou em 15 testes.
- `npm.cmd test -- src/lab src/api/editor.test.tsx src/api/editorAssets.test.tsx src/api/labConfig.test.tsx src/App.test.tsx --exclude '**/LabPage.test.tsx'` passou em 445 testes de 20 arquivos. O MSW registrou requisições sem handler para `GET /catalog/cards/` em cenários preexistentes do formulário de carta.
- `npm.cmd run typecheck`, `npm.cmd run lint`, Prettier nos arquivos de código alterados e `git diff --check` passaram. `npm.cmd run test:build` confirmou a exclusão do laboratório do build de produção. O Vite emitiu aviso de tamanho de chunk.
- Validação visual confirmada pelo autor em 2026-12-03. No Editor de conteúdo, o cenário verificou o erro junto ao campo, a pilha após o retorno à lista, a sombra, as faixas de cor, as barras de tempo, o fechamento individual e a expiração do toast restante.
- Backend sem dependência nova para esta tarefa.

## Commit sugerido

`feat/t-171 add lab operation toasts`
