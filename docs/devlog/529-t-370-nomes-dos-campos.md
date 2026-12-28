# 529 — Nome em pt-BR para todo campo do Editor

2026-12-28 · T-370 · REQ-347 · D-185 · spec v2.187 · contrato v1.171 · aguardando revisão

## Objetivo

Os erros do Editor mostravam campos em inglês, como "Efeito 1 › Activation 1 › Info 1" (devlog 527). Agora todo campo dos esquemas de carta, habilidade e classe tem nome em pt-BR, e um campo novo sem nome faz o teste falhar.

## Decisões

Nomes e itens estão na D-185, sem mudança. Uma escolha de implementação: `fieldPaths.ts` exporta `hasFieldName` e `hasItemName`, em vez dos mapas, só para o teste saber se há nome. Comparar o rótulo com o texto legível não serviria, porque "Slot" é igual nos dois.

## Mudanças

- `src/lab/editor/fieldPaths.ts`: nomes e itens da D-185. Modificadores e atributos vêm do `termCatalog`.
- `src/lab/editor/fieldPaths.schemas.test.ts` (novo): percorre `cardSchema`, `libraryAbilitySchema` e `classDefinitionSchema` pela definição interna do Zod 4 (`_zod.def`). Um tipo de esquema sem percurso, ou uma lista sem nome de campo, lança erro em vez de ser ignorado.
- `src/lab/editor/AbilityEditorPage.test.tsx` (novo): a lista de erros da página de habilidade.
- `src/mocks/editorFixtures.ts` e `src/mocks/handlers.ts`: salvar a Carta de Dimensão com a dica "Dica recusada" devolve `rawPathsInvalidFixture`, com as mensagens do contrato (FEAT-50).
- `tests/e2e/editor/card-rules.spec.ts`: um teste com um erro em efeito e outro na dica.

## Como verificar

Com `VITE_USE_MOCKS=true`, `npm run dev` e abrir `/lab/editor?colecao=fixture`. Dois cliques em "Dimensão de Teste", escrever "Dica recusada" no campo "Dica 1" e clicar em "Salvar rascunho". O toast lista "Efeito 1 › Ativação 1 › Informação 1: Formato inválido." e "Conclusão › Requisito 1 › Dica: Use no máximo 200 caracteres.".

`npx vitest run src/lab/editor/fieldPaths src/lab/editor/AbilityEditorPage.test.tsx`

`VITE_USE_MOCKS=true npx playwright test tests/e2e/editor/card-rules.spec.ts -g REQ-347`

## Problemas encontrados, fora da tarefa

- `tests/e2e/party/combat-card.spec.ts:54` (REQ-338) falha às vezes: a linha de ícones aparece acima do fim do nome do inimigo. Falhou 1 de 12 com `src/` do último commit, portanto é anterior à T-370. Causa não investigada.
- `tests/e2e/party/table.spec.ts:390` (REQ-306, em 2560×1440) falhou de novo, como no devlog 528.
- `src/lab/editor/EditorPage.test.tsx:409` falhou uma vez na primeira rodada dos afetados. Passou isolado e na rodada seguinte.

## Checks

- Guarda, `format:check`, `lint`, `typecheck` e `test:build`: sem erros.
- Unitários afetados: 1822 passaram, em 60 arquivos.
- E2E, suíte inteira: 443 passaram na primeira rodada. Depois dos ajustes da revisão (`--fully-parallel --workers=5`), 441 passaram e 2 falharam, as do REQ-338 e do REQ-306 acima.

## Backend

Nenhuma dependência. Não foi repetido contra a API real.

Commit sugerido: `fix/t-370 name every editor field in portuguese`
