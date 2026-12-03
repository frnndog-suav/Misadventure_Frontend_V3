# 220 — T-174 — Modais de efeitos e habilidades

- **Data** 2026-12-03 · **FEAT-37** · **Spec** REQ-178 · **Contrato** v1.51
- **Retomada** T-173 concluída no registro 219.

## Implementação

- `CardForm.tsx`, `GuidedList.tsx`, `ruleControls.tsx` e `EditorPage.css` exibem listas com edição, remoção e ordenação. Os modais separam descrição de configuração e mantêm as alterações em rascunho até aplicar. O botão Cancelar e Esc descartam o rascunho. O fluxo também atende habilidades de inimigos e listas de encantamentos.
- Cada seção explica o formato e mostra um exemplo. O arquivo deve conter uma lista JSON. Os schemas vigentes validam cada entrada antes da confirmação. A confirmação acrescenta os itens na ordem do arquivo. Um erro de leitura, sintaxe ou estrutura preserva a lista inteira.
- `cardFormValues.ts` reaproveita as conversões existentes. O editor usa o schema de efeitos de zona quando o item exige polaridade e o de habilidades para itens descritivos ou executáveis. Os controles preservam a configuração avançada já carregada quando o autor edita outros campos. O backend continua validando as regras ao salvar.

## Verificação

- Os dois cenários REQ-178 de `card-rules.spec.ts` falharam com a versão anterior do formulário por ausência do modal.
- `CardForm.test.tsx` e `card-form.spec.ts` foram adaptados para verificar os novos controles, o corpo enviado ao salvar e os erros de campo recebidos do backend pelo MSW.
- O Vitest aprovou 380 testes em 14 arquivos do Editor e dos clientes de API relacionados. A rodada final focada no formulário e em suas conversões aprovou 107 testes em dois arquivos. Os cenários de mercado e estábulo emitiram avisos de MSW para `GET /catalog/cards/`.
- No Chromium com MSW, criar e editar um item, cancelar com Esc, mover um item e remover outro deve produzir a ordem esperada. O caso de borda tenta importar um JSON malformado e um arquivo com o primeiro item válido e o segundo recusado. A lista deve permanecer intacta em ambos. Um arquivo aceito só altera a lista após confirmar.
- A verificação de salvamento compara o corpo do POST com a lista ordenada, incluindo uma habilidade canalizada importada. O handler de criação do MSW devolve uma carta de fixture genérica para esse POST.
- A rodada final aprovou os 43 cenários do Editor no Chromium com MSW, em um worker e sem tentativas extras. As falhas de imagens, busca, classes e filtros da primeira rodada passaram na repetição e na suíte final.
- TypeScript, ESLint e Prettier nos arquivos de código afetados e `git diff --check` passaram. A instância Vite dos testes foi encerrada e a porta 5173 ficou livre.

## Pendências

- A validação da FEAT-37 contra a API real segue na T-178.
