# 287 — T-200 — Modal de efeito e importação

- **Data** 2026-12-07 · **Spec** v1.89, REQ-202, REQ-203, D-96 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

O modal de efeito mostra configuração e resumo lado a lado e explica a opção escolhida em cada seletor; a importação de JSON ganha o botão "Como importar" com um modal de ajuda.

## Decisões

Em D-96 (resumo só com rótulos, textos de ajuda no frontend, seletores internos das ativações sem explicação, ajuda também nas habilidades, `basicParts` movido).

## Passos

1. Testes primeiro: blocos "REQ-202" e "REQ-203" em `CardForm.test.tsx` (4 testes, vermelhos pelo motivo certo) e dois e2e em `card-rules.spec.ts`.
2. `effectOptionHelp.ts`: explicações por tipo de gatilho, custo, ativação, duração, marcação e polaridade; `basicParts` e `partKindLabel`.
3. `Choices` (ruleControls) e `SelectField` (CardForm) recebem `explanations` e renderizam `OptionExplanation`.
4. `GuidedList`: prop `aside` (coluna à direita na última etapa) e botão "Como importar" com modal no lugar do `<details>`; `EffectSummary` em `CardForm.tsx`; `.guided-split` em `kit.css`.

## Arquivos

`src/lab/editor/{effectOptionHelp.ts,GuidedList.tsx,CardForm.tsx,ruleControls.tsx,CardForm.test.tsx}`, `src/ui/kit.css`, `tests/e2e/editor/card-rules.spec.ts`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/lab/editor?colecao=fixture` → "Nova carta" Item → "Efeitos" → "Adicionar" → texto → "Avançar"; ou "Como importar" na lista.

## Problemas

- `.env.development.local` desliga os mocks (`VITE_USE_MOCKS=false`, backend em 3333), então o e2e precisa de `VITE_USE_MOCKS=true` na linha de comando; sem isso todos falham em "Coleção de Teste", com ou sem esta tarefa.
- A primeira execução do Vitest de `CardForm.test.tsx` falhou uma vez com "failed to find the current suite" e passou ao repetir.

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-200 effect modal and import help`
