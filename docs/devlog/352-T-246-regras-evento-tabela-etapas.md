# T-246 — Regras executáveis dos eventos em tabela com etapas

- Data 2026-12-15
- REQ-251, D-132

## Objetivo

Trocar o `ListField` de "Requisitos executáveis", "Passos da coisa boa" e "Passos da coisa ruim" (evento aleatório) e de "Passos da vitória" e "Passos da derrota" (evento de combate) pelo padrão de Habilidades e Efeitos: tabela, "Ver", "Editar", "Remover", arraste, "Importar JSON", "Como importar" e modal em duas etapas com resumo.

## Passos

1. Spec 2.37 (REQ-251, D-132, T-246) aprovada pelo autor.
2. Testes primeiro em `CardForm.test.tsx`: bloco `REQ-251` novo (tabelas, etapas, Avançar desabilitado, resumo, Detalhe, Voltar, Ver, Remover, importação) e reescrita dos testes antigos que usavam os campos soltos e "Subir" (REQ-190, REQ-246, REQ-194 de evento aleatório e de combate). Red: 13 falhas.
3. `eventRuleControls.tsx`: `EventRuleList` passa a usar `GuidedList`; `UnionControl` ganha `part`; `detailEntries`/`RuleSummary` formatam o Detalhe e o resumo. A lista de recompensas da missão (`TableField`) ficou como estava.
4. E2E em `card-rules.spec.ts`: evento aleatório completo (requisito, passo, Remover) e evento de combate (modal de passo).

## Decisões

Veja a D-132.

## Como verificar

`npx vitest run src/lab/editor`. E2E: o `.env.development.local` do autor desliga os mocks e o `playwright.config.ts` reaproveita o servidor da porta 5173; para rodar com o MSW use um servidor próprio com `VITE_USE_MOCKS=true` (neste registro, porta 5174, com uma config temporária fora do repositório).

## Checks

Guarda, tipos, lint, formatação, 433 unitários do editor e 110 e2e de `tests/e2e/editor`.

## Problemas

O e2e padrão falhou em "chooseCollection" porque a porta 5173 estava com o dev server do autor, sem MSW; não é regressão.

## Backend

Sem dependência: contrato e MSW inalterados.

## Commit sugerido

`feat/t-246 event rules in table with stepper`
