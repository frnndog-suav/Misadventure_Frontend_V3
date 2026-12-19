# T-280 — Desvantagem elemental com destaque

2026-12-19 · REQ-268, D-151 · concluída · spec 2.81 → 2.82 · contrato sem alteração

## Objetivo

No print do autor (Astrolábio da Duna Fixa, habilidade "Norte imóvel"), o texto "Você ignora a desvantagem elemental…" não explicava o conceito. Pela D-151, "desvantagem elemental" vira termo do catálogo, com destaque e tooltip.

## Decisões

- **Um termo no catálogo cobre todos os lugares.** `splitTerms`/`TermText` destacam qualquer texto da face, do popover, dos efeitos e do combate pelo catálogo `src/ui/terms.ts`; não há outro ponto a mudar.
- **Termo:** `elementalDisadvantage`, nome "Desvantagem elemental", forma "desvantagem elemental" (D-131). Só a expressão completa: "desvantagem" sozinha não ganha destaque.
- **Tooltip** (README 16.1), proposto e a confirmar pelo autor (D-20): "O elemento do ataque é fraco contra o elemento do alvo, e o dano fica menos efetivo." Sem o −25%, porque o valor é regra configurável no backend (laboratório, `elementDisadvantagePenaltyPercent`).
- **Fora:** "vantagem elemental" (não pedido).
- **Fixture:** o texto da habilidade do `fixture.rune-axe` ganhou "e ignora a desvantagem elemental", para o e2e. Nenhum outro teste dependia do texto antigo.

## Passos e comandos

1. Testes red: `TermText.test.tsx` (REQ-268, `splitTerms`) e e2e `tests/e2e/editor/elemental-disadvantage-term.spec.ts`.
2. Implementação: entrada em `src/ui/terms.ts`; `Term.test.tsx` passou a listar o id novo.

```
npx vitest related --run src/mocks/catalogFixtures.ts src/ui/terms.ts
npx playwright test -c <config com MSW na porta 5199> editor/elemental-disadvantage-term editor/amplify-face editor/card-form
```

## Arquivos

- `src/ui/terms.ts`, `src/mocks/catalogFixtures.ts`
- Testes: `src/ui/TermText.test.tsx`, `src/ui/Term.test.tsx`, `tests/e2e/editor/elemental-disadvantage-term.spec.ts`
- Docs: `docs/SPEC-FRONTEND.md` (REQ-268, D-151, T-280, 2.82), `docs/PROMPT-GERACAO-DE-CARTAS.md` (como escrever o termo)

## Como verificar

Com MSW, abra `/lab/editor/colecoes/fixture/cartas/fixture.rune-axe`: "desvantagem elemental" aparece destacado no texto da habilidade e mostra o tooltip ao passar o mouse. Com o backend real, o mesmo vale no Astrolábio da Duna Fixa.

## Problemas

O servidor de dev do autor (sem mocks) ocupava a porta 5173 e o Playwright o reaproveita. Os e2e rodaram com uma config temporária (fora do repositório) que sobe o Vite com MSW na porta 5199 (`--bypass-lock`). Sob carga, `amplify-face` e `EditorPage.test.tsx` falharam uma vez e passaram ao repetir (3× seguidas no e2e).

## Checks

- `vitest related`: 80 arquivos, 1915 testes; as 2 falhas foram o `Term.test.tsx` (lista de ids, alinhada) e o `EditorPage.test.tsx` (instável, passou ao repetir).
- e2e do editor: 64 passando (com a repetição do `amplify-face`).
- typecheck, lint, client-guard e prettier: verdes.

## Backend

Nenhuma dependência: o texto da habilidade já é livre e o backend já o escreve com "desvantagem elemental".

## Commit sugerido

`feat/t-280 elemental disadvantage term with tooltip`
