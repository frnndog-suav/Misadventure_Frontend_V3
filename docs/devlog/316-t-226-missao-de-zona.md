# 316 — T-226: missão de zona

**Data:** 2026-12-09 · **Spec:** v2.17 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-233: "Resumo", "Etapas da missão" e "Recompensas" com "?"; etapas e recompensas em tabela com modal; texto do tipo escolhido e "?" em cada campo complementar. Auditoria dos "?" nas telas de criação.

## O que foi feito
- `src/lab/editor/questHelp.ts` (novo): textos da missão (README 21.1, 21.2, 3.4, Apêndice A).
- `src/lab/editor/CardForm.tsx`: `QuestFields` com `TableField` (Tipo, Texto, Destino); `TableField` exportado.
- `src/lab/editor/eventRuleControls.tsx`: `EventRuleList` com `quest` vira tabela (Tipo de passo, Detalhe); texto do tipo de passo e "?" nos campos da recompensa.
- `src/ui/overlays/Modal.tsx`: aberto de dentro de um `<dialog>` nativo aberto, monta dentro dele (sem isso o modal da etapa ficava por baixo do "Cadastrar missão").
- `src/lab/editor/cardFormValues.ts`: `[''] as const` na linha 1601; corrige o `npm run typecheck`, quebrado desde a T-224 (fora do escopo, mas bloqueava a definição de pronto).
- Testes: `CardForm.test.tsx` (REQ-233; REQ-70 e REQ-194 das recompensas passam pelo modal), `overlays.test.tsx`, e2e `card-form.spec.ts` e `card-form-review.spec.ts`.

## Decisões
D-122.

## Auditoria dos "?"
Sem "?" no título: "Inimigos", "Passos da vitória", "Passos da derrota" (evento de combate); "Requisito", "Cartas do prêmio máximo", "Inimigos do chefe final" (dimensão); cartas dos decks da zona. Ficam para uma tarefa própria (textos de regra a aprovar).

## Como verificar
`VITE_USE_MOCKS=true npm run dev` → `/lab/editor` → Coleção de Teste → Nova carta (Missão de zona) → "Etapas da missão" → Adicionar.

## Problemas
- E2E em paralelo: `assets.spec`, `avatars.spec` e `card-enlarge.spec` falham de forma intermitente (também sem esta tarefa); em série (`--workers=1`) passam.
- O teste "REQ-194: altera a cura de uma habilidade legada…" falha isolado (também no HEAD) e passa na suíte do arquivo.

## Checks
format, lint, guarda, typecheck, `test:build`; unitários de `src/lab/editor` e `src/ui` (645 ok); e2e `tests/e2e/editor` (92 ok + 3 intermitentes, ok em série).

## Commit sugerido
`feat/t-226 zone quest tables with help`
