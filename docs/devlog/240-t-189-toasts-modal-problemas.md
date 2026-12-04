# 240 — Toasts e modal de problemas do Laboratório

- **Data** 2026-12-04 · **T-189** · **FEAT-37** · **REQ-191** e **REQ-186**
- **Retomada** [Planejamento no devlog 237](237-planejamento-ajustes-laboratorio-editor.md)
- **Horas da sessão** `null`

O layout em `src/lab/LabLayout.tsx` recebe a falha final de cada consulta do Laboratório pelo cache e reaproveita os toasts de mutação. A publicação do aviso independe das renderizações. `src/lab/useLabToast.ts` leva os avisos de leitura local de arquivo e os resultados parciais do lote ao mesmo componente.

`CollectionsSection.tsx` e `BatchImport.tsx` exibem os caminhos e as mensagens em `ImportProblems.tsx` quando a importação devolve problemas. O modal reutiliza `src/ui/overlays/Modal.tsx` e recebe foco inicial em “Fechar”. Em lote, o formulário fica inativo até o fechamento. A coleção mantém a lista de problemas abaixo da barra após fechar o modal. Foram ajustados os estilos em `EditorPage.css` e `LabToasts.css`.

`CardsSection.tsx` centraliza “Nenhuma carta disponível” quando a consulta termina sem cartas. Após uma falha, “Tentar novamente” refaz a consulta. Uma falha de atualização mantém as cartas já recebidas. Os metadados de notificação em `src/api/editor.ts`, `src/api/aiSimulation.ts` e `src/api/labMutationMeta.ts` complementam as operações do Laboratório com o contrato HTTP vigente.

## Verificação

- Os três novos cenários do REQ-191 em `EditorPage.test.tsx` falharam antes da implementação pela ausência do aviso de consulta ou do modal. As regressões em `CollectionTools.test.tsx`, `CollectionsSection.test.tsx` e `LabHub.test.tsx` foram atualizadas para verificar a interface resultante.
- Na importação, validar que os dois caminhos retornados pela API constam na região rolável, Tab e Shift+Tab circulam no modal, e Esc ou “Fechar” devolvem o foco ao botão “Importar coleção” ou ao campo “Arquivo do lote”. O lote misto mantém as posições aceitas e recusadas, incluindo quando a confirmação altera o resultado da prévia.
- Na mesa, simular falha da lista e dispensar o toast. Abrir a ajuda sem nova consulta deve manter a notificação dispensada. Restabelecer a resposta e clicar em “Tentar novamente” deve trazer as cartas de volta. Uma falha posterior deve gerar um novo toast.
- Passaram 124 testes em sete suítes direcionadas, typecheck, ESLint, Prettier e `git diff --check`. A revisão integrada no navegador com MSW e API real está prevista na T-193.
