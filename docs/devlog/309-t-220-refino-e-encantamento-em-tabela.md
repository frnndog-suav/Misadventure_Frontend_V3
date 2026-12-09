# 309 — T-220: refino e encantamento em tabela

**Data:** 2026-12-09 · **Spec:** v2.10 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-225 (parte 2): Materiais do refino e Slots do encantamento em tabela, com "Ver", "Editar" e "Remover"; frase de abertura do Refino e "?" nos campos.

## O que foi feito
- `src/lab/editor/CardForm.tsx`: `TableField` (`ListTable` + modais "Adicionar/Editar" com "Concluir"/"Cancelar" e "Ver" só de leitura); `MaterialsField` ganhou `table` (só o refino); Slots usam `TableField`; frase do Refino; "?" em "Nível máximo", "Materiais", "Material n" e "Quantidade n" (`HelpBadges`).
- Testes: `CardForm.test.tsx` (REQ-78 e REQ-204 adaptados à tabela e ao modal; novos REQ-225) e e2e `card-form.spec.ts`.

## Decisões
D-115.

## Problemas
- `REQ-194: altera a cura de uma habilidade legada de montaria…` falha por tempo (não acha o combobox "Coleção"), com e sem esta tarefa: oscila com a carga da máquina e não tem relação com Refino.
- Os e2e rodaram com `VITE_USE_MOCKS=true` no ambiente do processo.
- O "?" tem o mesmo prefixo do rótulo; os e2e usam `exact: true`.

## Checks
format, lint, typecheck, client-guard, `CardForm.test.tsx` (197 passam; REQ-194 oscila), e2e `card-form.spec.ts` (27 passam).

## Commit sugerido
`feat/t-220 refine and enchantment slots in table`
