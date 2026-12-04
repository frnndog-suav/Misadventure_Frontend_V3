# 241 — Formulário, arte e miniaturas

- **Data** 2026-12-04 · **T-190** · **FEAT-37** · **REQ-192**
- **Retomada** [Planejamento no devlog 237](237-planejamento-ajustes-laboratorio-editor.md) e [T-189 no devlog 240](240-t-189-toasts-modal-problemas.md)
- **Horas da sessão** `null`

`CardPage.tsx` coloca “Voltar à coleção” no cabeçalho da página e reutiliza a confirmação de descarte. `CardForm.tsx` e `EditorPage.css` distribuem os campos e o painel Arte em duas colunas iguais a partir de 60 rem. Em janelas mais estreitas, o painel aparece abaixo dos campos. A arte ocupa o espaço disponível sem corte. Clique, botão direito e teclado mantêm o acesso à ampliação do REQ-187. O painel sem imagem exibe a mensagem centralizada sobre fundo escuro.

O painel Arte reúne a classificação aplicável, o seletor e o envio de imagem. O seletor usa a mesma interação de `CollectionPicker.tsx`, extraída em `EditorPicker.tsx`. A busca aceita apelido, qualquer nome de carta vinculada, ID e URL. O atributo básico de arte padrão continua sem seleção nem envio de arte vinculada.

`CardTable.tsx` e `EditorPage.css` exibem a arte centralizada, título em faixa com desfoque e moldura arredondada de 4 px. Cartas sem imagem mantêm o título e o fundo. O visualizador lateral continua com os detalhes completos. `tableLayout.ts` remove o fator de escala da face antiga da miniatura. O espaço ocupado pelas cartas e as coordenadas persistidas mantêm o mesmo formato.

## Verificação

- Ao criar ou editar no Chromium em 1280×720 e 2560×1440, conferir colunas iguais e arte inteira. Em 390×720, conferir o painel abaixo dos campos e a ausência de rolagem horizontal. No caso sem arte, conferir a mensagem e escolher uma imagem pelo próprio campo Arte. Em um atributo básico de arte padrão, os controles de seleção e upload ficam ocultos.
- Alterar o identificador de uma carta nova ou um campo de uma carta existente. Ao voltar pelo cabeçalho, “Continuar editando” preserva os dados e “Descartar” reabre a coleção original. Na arte de uma carta existente, Shift+F10 abre a ampliação e Esc devolve o foco ao controle.
- Na mesa, conferir as miniaturas com e sem imagem e arrastar uma carta. Reabrir a coleção preserva a posição, inclusive depois de mover a vista ou alterar o zoom. O visualizador lateral apresenta os detalhes da carta fixada.
- A cobertura do REQ-192 está em `card-form-review.spec.ts`, `card-table.spec.ts` e `CardTable.test.tsx`. `CardForm.test.tsx` e `card-form.spec.ts` exercitam o seletor pesquisável, o envio e a ampliação. O cenário de organização em `table-organize.spec.ts` usa a mensagem de lista vazia definida na T-189.
- Passaram 244 testes em sete suítes do Vitest e 47 cenários em sete arquivos do Playwright com Chromium e MSW. Typecheck, ESLint, Prettier e `git diff --check` passaram. A instância do Vite usada na verificação foi encerrada e a porta 5173 foi liberada.
- A revisão integrada no navegador com API real segue na T-193.
