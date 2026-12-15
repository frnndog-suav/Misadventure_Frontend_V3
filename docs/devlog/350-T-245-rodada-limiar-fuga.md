# T-245 — Rodada e Limiar de fuga com destaque

- Data 2026-12-15
- REQ-250, D-131

## Objetivo

Destacar "Rodada" (e as formas Rodadas, rodada, rodadas) e "Limiar de fuga" com tooltip, inclusive na linha do limiar da carta de evento aleatório.

## Passos

1. Testes primeiro: `TermText.test.tsx` (formas de `round`, palavra inteira, `escapeThreshold`, tooltip do README 2.1) e `RandomEventFace.test.tsx` (termo destacado com tooltip; "Sem fuga" sem destaque). Red confirmado com 4 falhas.
2. `TermEntry` ganha `forms` opcional; `termCatalog` ganha `round` e `escapeThreshold`; `splitTerms` reconhece o nome e as formas.
3. `RandomEventFace` passa a linha do limiar por `TermText`.
4. Testes ajustados à nova marcação: a ordem dos blocos do REQ-245 localiza "Limiar de fuga" (a linha inteira é conferida no teste do REQ-250); a lista de ids do catálogo (`Term.test.tsx`) ganha as duas entradas.
5. E2E em `card-form.spec.ts`: preencher o limiar da "Carroça na estrada" e conferir o termo e o tooltip na prévia. A fixture não foi alterada (outros testes conferem o limiar `null` dela).

## Decisões

Veja a D-131.

## Como verificar

`VITE_USE_MOCKS=true npx playwright test tests/e2e/editor/card-form.spec.ts -g "REQ-250"` (o `.env.development.local` do autor desliga os mocks).

## Checks

Guarda, tipos, lint, formatação, 1180 unitários afetados (REQ-19 do `EditorPage` falhou uma vez sob carga e passou isolado), 42 e2e (`card-viewer`, `card-form`, `random-event`) e `test:build`.

## Backend

Sem dependência (glossário já na CONTRATO v1.91).

## Commit sugerido

`feat/t-245 round and escape threshold terms`
