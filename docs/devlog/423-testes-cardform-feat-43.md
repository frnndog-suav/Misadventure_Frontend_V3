# 423 — Correção de dois testes do CardForm após a FEAT-43

2026-12-21 · FIX · REQ-232, REQ-204, REQ-275 · spec v2.87 · status: aguardando revisão · horas: null

## Objetivo

Fazer passar os dois testes de `src/lab/editor/CardForm.test.tsx` que já falhavam antes da T-290 (devlog 422).

## Causa e correção

- **REQ-232 ("Ver" abre modal de leitura).** O teste criava uma habilidade dentro da montaria e abria o modal "Ver habilidade". O REQ-275 (T-288) trocou isso por referências à lista global, e o "Ver" virou um popover com os dados da habilidade. O e2e de `card-form.spec.ts` já cobre esse fluxo. O teste do REQ-232 errava ao usar o fluxo antigo. Ele passa a usar a lista de **efeitos** da montaria, que ainda é editada na própria carta e abre o modal "Ver efeito" (campo "Texto" com o valor logo abaixo, sem controles).
- **REQ-204 ("?" do encantamento com exemplo).** Na T-286 (commit 4f41d1a), a ajuda de "Tipo N" do slot foi reescrita e perdeu o exemplo e o impacto, que o REQ-204 exige. Aqui o código estava errado. A ajuda volta a ter as duas partes: "Define qual oferta do Ferreiro cabe aqui, como um bônus de elemento. Exemplo: Elemento."

## Arquivos

- `src/lab/editor/CardForm.tsx` (texto da ajuda de "Tipo N")
- `src/lab/editor/CardForm.test.tsx` (teste do REQ-232 reapontado para efeitos)

## Checks

- `npx vitest run src/lab/editor/CardForm.test.tsx`: 229 de 229 passaram.
- ESLint e Prettier dos dois arquivos passaram sem erros.

## Backend

Nenhuma dependência.

## Commit sugerido

`fix/cardform tests after feat-43 ability references`
