# 485 — T-340 — Prévia estável e decks da dimensão

**Data** 2026-12-26 · **Etapa** T-340 (REQ-313, REQ-236, REQ-49 e REQ-56) · SPEC 2.156 · **Status** aguardando revisão · **Horas** `null`

## Alterações

- CardPreview.tsx e CardPreview.css usam a altura disponível na posição fixa desde a abertura de qualquer carta. No topo, a parte inferior pode ficar abaixo da janela até a rolagem alcançar a prévia.
- CardForm.tsx e DeckTable.tsx/.css mostram os decks de recompensas e eventos por zona. O modal edita o formulário diretamente. Fechar preserva as alterações locais e salvar a dimensão as envia no formato existente.
- A paginação local oferece 5, 10 ou 20 linhas. Os nomes usam o catálogo das cartas visíveis. O ID permanece editável quando o nome não é encontrado. Coleções estendidas e Reprints mantêm seus controles.

## Verificação

- CardForm.test.tsx falhou inicialmente pela ausência do modal. Os 234 testes do arquivo passaram. Após ajustar a largura do modal, os 10 testes focados passaram novamente. TypeScript, ESLint dos componentes e testes e git diff --check passaram.
- Caso de borda coberto pelo teste de REQ-313. Subir a sexta carta com cinco linhas por página retorna à primeira página com o mesmo ID na quinta linha.
- Chromium com MSW na Dimensão de Teste em 1908×900 e 1280×720. A prévia manteve respectivamente 551×821 e 440×655 pixels antes e depois de rolar até os decks. As tabelas principais e a tabela do modal de recompensas couberam sem rolagem horizontal. O Vite de teste foi encerrado e a porta 5197 liberada.
