# 222 — T-177 — Busca de arte e importação em lote

- **Data** 2026-12-03 · **FEAT-37** · **Spec** REQ-177 e REQ-180 · **Contrato** v1.51
- **Retomada** T-175 concluída no registro 221.
- **Horas da sessão** `null`.

## Implementação

- `src/api/editor.ts` consulta a biblioteca expandida com uma chave própria, lê apelidos legados como `null`, envia alterações de apelido e valida separadamente os recibos da prévia e da gravação. Gravações invalidam as consultas do Editor, inclusive listas de cartas e artes vinculadas.
- `CardForm.tsx` filtra as opções de Arte por apelido, qualquer nome vinculado, ID e URL, ignorando acentos e maiúsculas. O apelido tem preferência no rótulo, seguido do primeiro nome vinculado. Se a consulta expandida falhar, tenta a biblioteca simples. `AssetsSection.tsx` permite salvar ou limpar apelidos.
- `CollectionsSection.tsx`, `BatchImport.tsx` e `EditorPage.css` apresentam arquivo, ajuda de formato e limites, prévia e recibo da importação. No modo de cartas, o destino selecionado no Editor é capturado ao abrir o diálogo e enviado em `collectionId`. A confirmação envia o mesmo conteúdo da prévia, inclusive posições recusadas. O recibo mostra as decisões efetivas e seus caminhos de erro.
- `src/mocks/handlers.ts` e `src/mocks/editorFixtures.ts` cobrem a expansão de vínculos, PATCH do apelido e as rotas de lote. O MSW padrão segue a D-40, com respostas de cenário sem persistência entre pedidos. Os testes controlam a mudança entre prévia e gravação e simulam a releitura após editar um apelido.

## Roteiro

- No Chromium com MSW, abra o Editor, escolha Coleção de Teste e abra o formulário de carta. Busque `lamina` e depois `forca`. As duas buscas encontram a arte da Lâmina do Crepúsculo. Selecione-a e confira a imagem ampliada.
- Em Coleções, abra Importar lote. Um arquivo ilegível mostra erro de JSON e um envelope vazio aponta `formatVersion`. Um lote de cartas com o slug `blade-of-dusk` e outro livre na Coleção de Teste mostra uma recusa e um aceite na prévia. Ao confirmar, o recibo mostra a carta aceita como importada e a outra como recusada.
- Caso de borda automatizado. Um ID livre na prévia passa a estar ocupado antes da confirmação. O mesmo lote completo chega à gravação, o resultado mostra a nova recusa e a seleção da coleção é preservada.

## Resultados

- Os seis testes iniciais falharam pela ausência dos controles de importação em lote, busca e edição de apelido. Na rodada final, 283 testes passaram em sete arquivos do cliente e da interface do Editor, incluindo JSON ilegível, envelope inválido, conflitos parciais de cartas e coleções, mudança antes da gravação, 501 posições de cartas, reconsulta após gravação e edição e remoção do apelido.
- Os dois cenários Chromium de arte com MSW passaram. A instância de teste do Vite foi encerrada e a porta 5173 foi liberada. ESLint, Prettier e `git diff --check` passaram. `npm run test:build` confirmou a exclusão do laboratório no release e emitiu o aviso de chunk acima de 500 kB.

## Pendências

- A T-178 reúne os exemplos importáveis e valida a FEAT-37 contra a API real com MSW desligado, após a entrega do backend. Ali serão verificadas a persistência da biblioteca, a deduplicação de imagens e as referências entre posições sob falha de escrita.
