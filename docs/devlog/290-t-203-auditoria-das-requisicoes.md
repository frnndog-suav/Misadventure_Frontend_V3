# 290 — T-203 — Auditoria das requisições e "Voltar ao início"

- **Data** 2026-12-07 · **Spec** v1.92, REQ-211, REQ-216, D-99 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Pedir cada dado uma vez por necessidade real (REQ-216) e dar ao laboratório um retorno à tela inicial (REQ-211).

## Auditoria (REQ-216)

| Achado | Antes | Depois |
| --- | --- | --- |
| Foco da janela | Padrão do TanStack: toda consulta ativa refazia o GET | `refetchOnWindowFocus: false` no cliente |
| Remontar | `staleTime: 0`: cada remontagem refazia o GET (catálogo, editor, configuração) | `staleTime: Infinity`; só a invalidação de uma mutação pede de novo |
| Dados que mudam no servidor | — | `staleTime: 0` em `health`, `parties`, `parties/:id`, `partyCreationOptions` |
| Catálogo depois do Editor | Só o refetch ao remontar escondia o cache velho | Mutações do Editor invalidam `['catalog']` |
| Doação | Invalidava e pedia de novo grupo e lista | Grava o `Party` devolvido; marca os grupos sem pedir |
| Avatares (`catalog` e `editor`) | Duas chaves | Mantidas: endpoints diferentes, telas que não coexistem |
| Ações da partida | A resposta da ação já vira o estado da tela (D-55) | Sem mudança |
| Configuração do laboratório | Já gravava a resposta no cache | Sem mudança |

## Decisões

D-99.

## Arquivos

`src/api/queryClient.ts` (+ teste novo), `health.ts`, `parties.ts`, `editor.ts`, `labGrant.ts`; `src/lab/LabLayout.tsx`, `LabHub.css`, `LabLayout.test.tsx`; `tests/e2e/lab/lab.spec.ts`.

## Como verificar

`npx vitest run src/api/queryClient.test.tsx src/lab/LabLayout.test.tsx src/lab/GrantSection.test.tsx`; no dev, `/lab` → link "Voltar ao início".

## Problemas

30 e2e de `tests/e2e/lab/lab.spec.ts` e `tests/e2e/app` já falhavam antes da tarefa; a lista é idêntica com e sem a mudança (comparada por título).

## Checks

Unitários de `src/api` e `src/lab` verdes (1015), typecheck e lint verdes. E2e novo REQ-211 verde.

## Commit sugerido

`feat/t-203 request audit and lab home link`
