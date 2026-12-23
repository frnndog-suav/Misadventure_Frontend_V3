# 464 — T-325: tolerância das prioridades validada contra o backend real

2026-12-23 · FEAT-45 · T-325 · REQ-106 · SPEC 2.135 · CONTRATO 1.140 · ROADMAP 1.105 · status: aguardando revisão

## Objetivo

Percorrer os quatro cenários da FEAT-45 pela tela, sem MSW, com a API na v1.139, e devolver o laboratório como estava.

## Decisões

- A seção FEAT-45 do contrato passa a `validado`, sem mudança de formato nem de cenários.
- O `playwright.config.ts` força o MSW, então a validação usou um script avulso, como na T-321. Nenhum teste nem código do projeto mudou.

## Passos

1. `GET /health` respondeu `contractVersion: 1.139`. Cópia de `GET /lab/config` guardada fora do repositório: as 132 chaves de `values` eram iguais a `defaults`.
2. `VITE_USE_MOCKS=false VITE_API_URL=http://localhost:3333 node node_modules/vite/bin/vite.js --port 5173 --strictPort` (o CORS do backend só aceita a porta 5173).
3. Chromium em `/lab/configuracoes?aba=comportamento`, sem service worker registrado. O script salvou pelo formulário e conferiu o corpo enviado, a resposta, o GET seguinte (corpo inteiro comparado com a cópia) e a tela.
4. No fim, `GET /lab/config` idêntico à cópia inicial.

## Resultados

| Cenário | Resultado |
|---|---|
| 1. Valor, padrão e limites | passou: 5, 5 e 0 a 50 no corpo HTTP; 5 na tela |
| 2. PATCH 0 e 50 | passou: 200, GET seguinte e tela recarregada com o valor; o resto da configuração não mudou |
| 3. PATCH 2.5, -1 e 51 | passou: `400 LAB_CONFIG_INVALID`, com `notInteger`, `outOfRange` e `outOfRange`; a tela mostra "Use um número inteiro." ou "Use um valor entre 0 e 50."; o GET continua em 50 |
| 4. Reset | passou: 200, `values` igual a `defaults`, 5 na tela |

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md` e `docs/devlog/`. Nenhum código.

## Como verificar

Com o app como no passo 2, em `/lab/configuracoes?aba=comportamento`: salvar 0 e 50, tentar 2.5, -1 e 51, e "Restaurar padrões". Atenção: o botão restaura todos os valores do laboratório.

## Problemas

- O cenário 1 pede instalação limpa. O banco não foi recriado; a configuração vigente era igual aos padrões.
- Fora dos quatro cenários, não verificado aqui: a campanha guardar o valor da criação, campanhas antigas usarem 0 e o empate por tolerância. São regras do backend.

## Checks

Guarda e formatação sem erro. `npx vitest related --run src/lab/LabTimeline.tsx` (a linha do tempo lê o índice do devlog): 121 testes em 3 arquivos, todos passaram. O `LabPage.test.tsx` sozinho leva mais de 6 minutos num processo só. Sem código alterado, o resto da suíte, os e2e com MSW e o build não foram repetidos.

## Backend

Aviso de backend dado: levar `CONTRATO.md` v1.140 e `ROADMAP.md` v1.105.

## Commit sugerido

`docs/t-325 ai priority tolerance validated against real backend`
