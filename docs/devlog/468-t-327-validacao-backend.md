# 468 — T-327: critérios extras dos inimigos validados contra o backend real

2026-12-23 · FEAT-46 · T-327 · REQ-60 · SPEC 2.138 · CONTRATO 1.144 · ROADMAP 1.110 · status: aguardando revisão

## Objetivo

Percorrer os oito cenários da FEAT-46 sem MSW, com a API na v1.143, e devolver o laboratório e o conteúdo como estavam.

## Decisões

- A seção FEAT-46 do contrato passa a `validado`, sem mudança de formato nem de cenários.
- Script avulso do Playwright, fora do repositório, como na T-325: o `playwright.config.ts` força o MSW. Nenhum teste nem código do projeto mudou.
- Cenário 4 por HTTP: a tela só envia os quatro perfis.
- A carta `combatEvent` foi criada por HTTP em rascunho, a partir de `base.crypt-skeletons` (só leitura), sem `combatRules`. A coleção, os salvamentos e a exportação dos cenários 7 e 8 foram feitos no Editor.

## Passos

1. `GET /health` respondeu `contractVersion: 1.143`. `values` igual a `defaults`; cópias da configuração e da lista de coleções guardadas fora do repositório.
2. App com `VITE_USE_MOCKS=false VITE_API_URL=http://localhost:3333 node node_modules/vite/bin/vite.js --port 5173 --strictPort` (o CORS só aceita a porta 5173).
3. Chromium em `/lab/configuracoes?aba=comportamento` (cenários 1 a 6) e em `/lab/editor/colecoes/t327-criterios` (7 e 8), sem service worker registrado. O script conferiu o corpo enviado, a resposta, o GET seguinte e a tela.
4. No fim: `DELETE /lab/content/collections/t327-criterios` 204 e GET seguinte 404; `POST /lab/config/reset` 200; configuração e lista de coleções idênticas às cópias iniciais.

## Resultados

| Cenário | Resultado |
|---|---|
| 1. Valores, padrões e limites | passou no corpo HTTP e nos quatro campos "Alvo: …" |
| 2. Salvar as listas de alvo | passou: 200, GET e tela recarregada na mesma ordem; só essa chave mudou |
| 3. Lista vazia, repetida e desconhecida | passou: `400 LAB_CONFIG_INVALID`, `outOfRange` em `enemyTargetPriorities.aggressive`; o texto fica no campo e o GET não muda |
| 4. Perfil `boss` | passou por HTTP: `unknownKey` em `enemyTargetPriorities.boss`; o GET não muda |
| 5. `finisher` e `area` | passou: 200, GET e tela recarregada |
| 6. Reset | passou: resposta, GET e tela nos padrões das duas chaves |
| 7. Carta com `targetPriority` | passou: rascunho salvo; leitura, Editor reaberto e exportação com as listas na mesma ordem |
| 8. Recusas na carta | passou: `400 CONTENT_INVALID` com o `path` e a mensagem do contrato nos três casos; a mensagem aparece em "Regras de combate", o texto fica e a carta salva não muda |

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md` e `docs/devlog/`. Nenhum código.

## Como verificar

Com o app como no passo 2, em `/lab/configuracoes?aba=comportamento`: em "Alvo: Agressivo", salvar `knockoutChance, healer, lowestDefense`; tentar vazio, `healer, healer` e `nope`; "Restaurar padrões" (restaura todos os valores do laboratório).

## Problemas

- O cenário 1 pede instalação limpa. O banco não foi recriado; a configuração vigente era igual aos padrões.
- Não verificado aqui: a escolha do alvo e da habilidade em combate e a campanha guardar as listas da criação. São regras do backend, cobertas pelos testes de lá.

## Checks

Guarda e formatação sem erro. Testes ligados a `src/lab/LabTimeline.tsx` (a linha do tempo lê o índice do devlog): 124 em 3 arquivos, todos passaram. O `LabPage.test.tsx` (65) rodou em quatro processos paralelos, com filtros `-t` complementares e conferência de que cada teste rodou uma vez: cerca de 2 minutos, contra mais de 6 num processo só. Sem código alterado, o resto da suíte, os e2e com MSW e o build não foram repetidos.

## Backend

Aviso de backend dado: levar `CONTRATO.md` v1.144 e `ROADMAP.md` v1.110.

## Commit sugerido

`docs/t-327 enemy criteria validated against real backend`
