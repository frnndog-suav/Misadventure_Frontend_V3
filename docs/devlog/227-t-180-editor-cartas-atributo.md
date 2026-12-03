# 227 — T-180 — Editor e contrato das cartas de atributo

- **Data** 2026-12-03
- **Horas da sessão** `null`
- **Status** concluída com MSW
- **Referências** FEAT-38, REQ-182, REQ-183 e D-83 da SPEC-FRONTEND v1.72, CONTRATO v1.56 §3.38 e devlog 226.

O Editor envia `attributeArt` nas gravações de cartas de atributo. Uma básica começa como Padrão e aceita um atributo. Ao converter uma carta com vários atributos para básica, o formulário conserva o primeiro. A opção Padrão limpa o vínculo e usa o fundo e o ícone locais. Básicas exclusivas, sinérgicas e aprimoradas usam a biblioteca e o upload existentes. A prévia reutiliza a face e a ampliação da T-179. Uma exclusiva com URL ausente ou quebrada mostra o “?” e mantém a classificação.

- `src/api/catalog.ts` aceita a classificação nas respostas do catálogo, do Editor e na exportação pelo schema compartilhado. Cartas legadas sem a classificação ainda podem ser abertas.
- `src/lab/editor/CardForm.tsx`, `CardPage.tsx` e `cardFormValues.ts` integram a escolha do tipo, a classificação, o vínculo e a prévia. `src/ui/cards/AttributeCard.tsx` usa a mesma regra de classificação do Editor.
- `src/lab/editor/CardForm.test.tsx` cobre o contrato com handlers MSW no teste. `cardFormValues.test.ts` verifica a ida e volta das cartas legadas pelo formulário.

**Roteiro com MSW.** Crie uma básica de Força, selecione Exclusiva, vincule uma imagem e salve. A prévia mostra o título “Atributo Básico” e a imagem escolhida. Edite o rascunho, retire o vínculo e salve. A classificação continua Exclusiva e a prévia mostra o “?”. Ao confirmar a publicação, a resposta `400 CONTENT_INVALID` mostra “Vincule uma imagem para publicar esta carta de atributo exclusiva.” no campo Arte e a carta continua em rascunho. Como caso de borda, faça falhar o carregamento da imagem na prévia de uma exclusiva vinculada. A face mostra o “?” e mantém o título.

**Validações.** Os 900 testes em 36 arquivos do Editor, componentes de cartas, clientes de API e fluxos da partida passaram. O typecheck, o build de produção, o ESLint nos arquivos TypeScript alterados e o `git diff --check` passaram. O build emitiu o aviso de tamanho do bundle JavaScript.

**Backend.** A validação com a API real fica na T-182, depois da entrega do backend e dos dados de teste. A integração da build segue na T-181.

**Commit sugerido** `feat/t-180 feat-38 attribute cards in editor`
