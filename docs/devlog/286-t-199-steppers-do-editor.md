# 286 — T-199 — Steppers do Editor

- **Data** 2026-12-07 · **Spec** v1.88, REQ-201, D-95 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Os fluxos em etapas do Editor (habilidade e efeito) usam o modal padrão `StepperModal`: largo, indicador de etapas, seções com título, rodapé com Voltar, Avançar e Concluir, descrição em área fixa e "?" nos campos.

## Decisões

Em D-95 (diálogo fora do formulário, "Fechar" no lugar de "Cancelar", `nextDisabled`, "?" por contexto, lacuna dos campos internos da configuração executável, foco inicial).

## Passos

1. Testes primeiro: bloco "REQ-201: steppers do Editor" em `CardForm.test.tsx` (6 testes, vermelhos pelo motivo certo) e e2e em `card-form.spec.ts`.
2. `StepperModal`: `nextDisabled`, contexto `InStepper` (`src/ui/stepperContext.ts`), foco por etapa; `Modal`: `initialFocus`.
3. `GuidedList` troca o diálogo próprio pelo `StepperModal`; `StepperHelp` (`src/lab/editor/StepperHelp.tsx`) em `TextField`, `SelectField` e `Choices`; ajudas novas em `CardForm.tsx` e `ruleControls.tsx`.
4. CSS: ajuda como descrição oculta e textarea de 12rem sem alça em `kit.css`; regras do diálogo antigo saem de `EditorPage.css`.
5. Testes antigos: "Aplicar" → "Concluir", "Cancelar" → "Fechar", `exact: true` nos e2e com rótulo repetido pelo "Ajuda: …".

## Arquivos

`src/ui/{StepperModal.tsx,stepperContext.ts,kit.css,overlays/Modal.tsx}`, `src/lab/editor/{GuidedList,StepperHelp,CardForm,ruleControls}.tsx`, `EditorPage.css`, `CardForm.test.tsx`, `tests/e2e/editor/{card-form,card-form-review,card-rules}.spec.ts`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/lab/editor?colecao=fixture` → "Nova carta" Montaria → "Habilidades" → "Adicionar".

## Problemas

- Os e2e de `filters`, `assets` e `card-enlarge` falharam uma vez na suíte inteira em paralelo e passam isolados (também sem as mudanças): instabilidade de carga, não da tarefa.

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-199 editor steppers`
