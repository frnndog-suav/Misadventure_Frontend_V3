# 432 — T-298 — Cliente: pontos fortes e fracos da classe

- **Data:** 2026-12-21
- **Tarefa:** T-298 (aditivo FEAT-39, CONTRATO v1.122 `acordado`; REQ-285; D-157)
- **Estado:** concluída

## Objetivo

Levar `strengths` e `weaknesses` ao esquema da classe (`[]` para conteúdo antigo), ao corpo do `PUT` do Editor (`ClassInput`) e às fixtures do MSW.

## Decisões

- O esquema aceita qualquer lista de textos e não confere os limites (0–6 itens, 1–160 caracteres). Assim é com os outros textos da classe (`description` não tem limite no esquema). Vantagem: uma classe fora do limite não derruba a lista inteira de classes. Desvantagem: um backend fora do contrato passa sem aviso. Os limites são do backend (`CONTENT_INVALID`).
- `ClassInput` é o `z.input` do esquema: os dois campos ficam opcionais sem código novo, como diz o contrato (ausente = `[]`).
- No `PUT`, só o tipo está pronto. O formulário do Editor (`toClassInput`) ainda não envia os campos. Isso fica para a T-300. Até lá, salvar uma classe pelo Editor manda o corpo sem eles, e o backend grava `[]`. Hoje não há perda: o backend ainda não implementou o aditivo.

## Arquivos

- `src/api/catalog.ts`: `strengths` e `weaknesses` em `classDefinitionSchema`, com padrão `[]`.
- `src/mocks/classFixtures.ts`: `warrior` com os textos do cenário do contrato, `rogue` com `[]`.
- `src/mocks/editorFixtures.ts`: rascunho do `mage` com `[]`.
- `src/api/newGame.test.tsx`: 4 testes `REQ-285`.

## Como verificar

`npx vitest run src/api/newGame.test.tsx`: os 4 testes `REQ-285` passam. Na tela ainda não aparece nada: a T-299 mostra os textos no Novo jogo.

## Checks

Typecheck, lint, guarda de `src/`, Prettier e `test:build` passaram. Nos testes afetados (80 arquivos), 2 falharam por tempo sob carga (`editor.test.tsx` REQ-20 e `EditorPage.test.tsx` REQ-19). Rodados sozinhos, os dois arquivos passaram (109/109).

## Revisão

O spec-reviewer aprovou, sem bloqueantes. Ele pediu para deixar claro que o `PUT` ganhou só o tipo, e para registrar os limites na D-157. As duas coisas foram feitas.

## Backend

O aditivo está `acordado`. A validação contra o backend real é a T-302.

## Commit sugerido

`feat/t-298 class strengths and weaknesses in client`
