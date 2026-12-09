# 315 — T-225: modal de habilidade e tabelas

**Data:** 2026-12-09 · **Spec:** v2.16 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-231: modal de habilidade em quatro etapas, custo da habilidade no formulário e texto da opção escolhida. REQ-232: colunas das tabelas ajustadas ao conteúdo e "Ver" só de leitura.

## O que foi feito
- `src/lab/editor/GuidedList.tsx`: props `steps` e `view`; "Ver" usa `ReadOnlyFields`; resumo ao lado na última etapa.
- `src/lab/editor/ruleControls.tsx`: `AbilityControls` recebe `step` (Uso, Números e custo, Efeitos); campos com "?" (`HelpedInput`); custo da habilidade; "Limpar" e "Remover".
- `src/lab/editor/abilityOptionHelp.ts` (novo): nomes e textos das opções (README 16, 17).
- `src/lab/editor/CardForm.tsx`: etapas e `view` da habilidade; "Ver" de material e slot pelas colunas.
- `src/ui/ReadOnlyFields.tsx` (novo) e `src/ui/kit.css`: leitura, controles confortáveis e tabela compacta.
- Testes: `CardForm.test.tsx` (REQ-231/232; helpers `goToStep` e `setAt` nos testes de habilidade), `ReadOnlyFields.test.tsx`, e2e `card-form.spec.ts`, `card-rules.spec.ts` e `helpers.ts`.

## Decisões
D-121. "Limpar" = zera os custos do efeito; "Remover" = apaga o efeito (perguntado ao autor).

## Como verificar
`VITE_USE_MOCKS=true npm run dev` → `/lab/editor` → Nova carta (Montaria) → Habilidades → Adicionar: quatro etapas; em "Números e custo", "Tipo de custo da habilidade"; salvar a linha e usar "Ver".

## Problemas
- O teste REQ-194 "altera a cura de uma habilidade legada…" falha de forma intermitente no `openCard` (combobox "Coleção"), também sem as mudanças desta tarefa.
- `npm run typecheck` acusa `cardFormValues.ts(1599)`, já existente antes da tarefa (não tocado).
- O e2e precisa de `VITE_USE_MOCKS=true` (o `.env.development.local` desliga os mocks).

## Checks
format, lint, guarda, unitários de `src/lab/editor` e `src/ui`, e2e `tests/e2e/editor`.
