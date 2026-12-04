# 232 — T-184 — Notificações, arte e retorno à coleção

- **Data** 2026-12-04 · **Spec** v1.75, REQ-186 e REQ-187 · **Contrato de referência** v1.58.
- **Retomada** Devlog 231, com os critérios aprovados no planejamento 230.
- **Horas da sessão** `null`.

## Entrega

- `LabLayout.tsx`, `LabToasts.css` e `labMutationMeta.ts` posicionam as notificações no canto superior direito e exibem o detalhe de erro ou alerta quando há texto adicional distinto. `editor.ts`, `labConfig.ts` e `labGrant.ts` preservam os dados recebidos da API ao validar o envelope para que as mensagens de campo e os detalhes gerais continuem disponíveis.
- `CardForm.tsx` e `EditorPage.css` exibem a arte selecionada e oferecem ampliação sem corte por botão direito, Shift+F10 ou tecla de menu. Esc, clique ou botão direito na sobreposição fecham a imagem e devolvem o foco. Os controles de salvar e publicar oferecem ajuda por foco e hover.
- `CardPage.tsx` retorna à lista com a coleção de origem selecionada após salvar ou publicar uma carta nova. A publicação direta usa as rotas vigentes de criação e publicação. Se a segunda operação falhar, o formulário preserva os valores e mantém o identificador do rascunho para a próxima tentativa. Uma correção após a falha é salva nesse rascunho antes de publicar novamente.

## Verificação

- Antes da implementação, nove testes dos REQ-186 e REQ-187 falharam nos cenários esperados. Duas verificações adicionais de Configuração e Doação reproduziram a perda do detalhe nos erros tipados antes da correção.
- 362 testes entre as suítes do Laboratório, Editor e APIs afetadas. 35 cenários no Chromium com MSW em `card-form.spec.ts`, `card-rules.spec.ts` e `editor-visual.spec.ts`. Os seletores dos testes visuais foram alinhados ao duplo clique na mesa e à ordem de foco que inclui os botões de ajuda. A instância do Vite usada no teste foi encerrada e a porta 5173 foi liberada.
- TypeScript, ESLint e Prettier nos arquivos pertinentes e `git diff --check`. A API real não foi consultada nesta etapa.

## Cenário de conferência

No Chromium, abra uma coleção no Editor com MSW. Escolha uma arte no formulário e confirme que há uma única imagem. Amplie por botão direito e por Shift+F10. A imagem deve aparecer inteira e o foco deve voltar ao botão ao fechar. Em seguida, crie uma carta e confira o retorno à mesma coleção com o toast no canto superior direito.

No caso de borda coberto com MSW, a criação do rascunho passa e a publicação falha. O formulário continua aberto com os valores e o erro associado ao campo. Após corrigir os dados, a nova tentativa atualiza o rascunho existente, publica e retorna à coleção.
