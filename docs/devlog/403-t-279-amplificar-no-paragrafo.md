# T-279 — Amplificar no parágrafo da habilidade

2026-12-18 · horas: 0.60 · REQ-269, REQ-272, D-150 · concluída · spec 2.79 → 2.80 · contrato sem alteração

## Objetivo

O autor achou picada a leitura das habilidades com Amplificar (print da Coroa de Ossos do Abismo): o texto do Amplificar ficava num parágrafo à parte. Pela D-150, o texto da habilidade e o `amplify.text` formam um parágrafo só, e "amplificar" em minúscula também é termo, para frases como "Ao amplificar, descartando…".

## Decisões

- **A redação é do conteúdo.** O `amplify.text` é texto livre, escrito no campo "Texto do Amplificar" do editor (REQ-271). Por isso o contrato não mudou: a FEAT-42 continua `validado`. O frontend só junta os dois textos, sem montar nem alterar a frase.
- **Junção:** os dois textos ficam separados por um espaço. Na face, o trecho do Amplificar é um `span.ma-ability-amplify` dentro do `p.ma-ability-text`. No popover, é um `span.card-info-ability__amplify` dentro do `p.card-info-ability__text`. Cada trecho mantém a própria marcação de tom (REQ-272).
- **Termo:** `forms: ['amplificar']` no termo `amplify` (D-131).

## Passos e comandos

1. Testes red: REQ-269 em `CardFrame.test.tsx` (parágrafo único e forma minúscula) e `AbilityInfoAmplify.test.tsx` (popover); e2e `editor/amplify-face.spec.ts`.
2. Implementação em `CardFrame.tsx`, `cards/parts.tsx` e `terms.ts`. O CSS dos parágrafos separados saiu de `CardFrame.css` e `cards.css`.
3. `TermText.test.tsx` mudou porque fixava o comportamento antigo ("minúscula não"), que a D-150 aprovada substituiu.

```
npx vitest related --run src/ui/CardFrame.tsx src/ui/cards/parts.tsx src/ui/terms.ts
VITE_USE_MOCKS=true npx playwright test tests/e2e/editor/amplify-face.spec.ts tests/e2e/editor/card-rules.spec.ts tests/e2e/party/amplify.spec.ts
```

## Arquivos

- `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css`, `src/ui/cards/parts.tsx`, `src/ui/cards/cards.css`, `src/ui/terms.ts`
- Testes: `src/ui/CardFrame.test.tsx`, `src/ui/cards/AbilityInfoAmplify.test.tsx`, `src/ui/TermText.test.tsx`, `tests/e2e/editor/amplify-face.spec.ts`

## Como verificar

Abra `/lab/editor/colecoes/fixture/cartas/fixture.rune-axe` com MSW. Na caixa da habilidade, o texto e "Amplificar (até 3×): …" aparecem no mesmo parágrafo. Escreva "Ao amplificar, …" no "Texto do Amplificar": "amplificar" fica destacado e mostra o tooltip.

## Problemas

O e2e falhou com "Carta não encontrada" porque o Playwright reaproveitou um servidor de dev sem mocks na porta 5173, e o Vite não abre um segundo servidor do projeto (devlog 341). Com a porta livre, o e2e rodou com MSW.

## Checks

- `vitest related`: 49 arquivos, 1324 testes; a única falha era o teste antigo de `TermText`, já alinhado (81/81 nos arquivos do REQ-269 depois do ajuste).
- e2e (editor e party, Amplificar): 18 passando.
- typecheck, lint, client-guard, format:check e build: verdes.

## Backend

Nenhuma dependência. As cartas existentes mudam de redação pelo editor, se o autor quiser.

## Commit sugerido

`feat/t-279 amplify text in the ability paragraph`
