# 198 — Grupos, busca e ajuda dos valores

- **Data:** 2026-12-02 · **Spec:** 1.56 → 1.57 (REQ-162, D-80) · **Contrato:** sem mudança (v1.44)

## Objetivo
Na aba "Valores do jogo", organizar os campos em 11 grupos com título, acrescentar o campo "Buscar valor" e um botão "?" (nome "Sobre {rótulo}") com tooltip em cada valor de configuração, nos três quadros e nas quatro prioridades de inimigo da aba "Comportamento".

## Decisões
- Tabela em `src/lab/configHelp.ts`: `valueGroups` (grupos e ordem da D-80, `as const satisfies`), `fieldHelp: Record<NumericKey, string>` e `behaviorHelp`. Uma chave nova sem texto ou sem grupo não compila (`everyKeyHasGroup`); `configHelp.test.ts` confere que cada chave está em um grupo só.
- Grupos são `fieldset` com `legend` (papel `group`). Grupo sem campo visível some; campo sem valor/limite vindo do backend não aparece.
- Busca: `normalize("NFD")` + remoção de diacríticos, só pelo rótulo. Campos ocultos desmontam, mas o texto digitado fica no estado (`edits`) e segue no "Salvar".
- O "?" fica fora do `<label>` (o `labels[0].textContent` e o nome do campo não mudam) e, nos quadros, depois da `legend` (o nome do `group` não muda).
- Testes de ordem do REQ-27, 39, 43, 47 e 71 passam a conferir a ordem dos grupos (a D-80 já previa).
- O prazo de teste do `LabPage.test.tsx` sobe de 15 s para 40 s: os botões dobram os nós da página e o REQ-56 passou de 6,5 s para 17 s no jsdom. Só o prazo muda.
- Textos de ajuda redigidos a partir do README (Apêndice A e seções 3.4, 4 a 8, 12, 15 a 21, 24 a 26, II.7); revisados e aprovados pelo autor em 2026-12-02 (ver "Revisão dos textos").

## Arquivos
`src/lab/configHelp.ts`, `src/lab/configHelp.test.ts`, `src/lab/LabPage.tsx`, `src/lab/LabPage.css`, `src/lab/LabPage.test.tsx`, `tests/e2e/lab/lab.spec.ts`, `docs/SPEC-FRONTEND.md`.

## Verificação
- typecheck, ESLint, client-guard e Prettier limpos; unitários de `src/lab/`: 338 passaram.
- e2e `lab` com `VITE_USE_MOCKS=true`: 29 passaram.

## Pendências
- Nenhuma. (Revisão dos textos e acabamento visual concluídos.)

## Commit sugerido
`feat/lab value groups search and help`

## Revisão dos textos (2026-12-02)
Conferidos contra o README (Apêndice A, 7.4, 8.2, 15, 17.4, 19.6, 24 a 26) e aprovados pelo autor. Trocados 12 textos: `initialPeak` (Pico fortalece vida máxima e modificadores), as quatro travas (mínimo que habilita a classe/especialização), `maxCopiesPerCard` (só sinérgicas/aprimoradas), `combatEscapeThreshold` ("passar deste valor"), `exhaustionPenaltyPercent`, `projectileAccuracyBonusPercent` (forma Projétil), `channelInterruptDamagePercent` (golpe único, vida ao começar), `singlesDecayMax`, `scarcityStepPercent` (comprada ou decaída). Mantidos: "campanhas novas" em `aiPlayerPriorities` (CONTRATO, LabConfig) e "resultado mínimo" no ferreiro (README 25: "X ou mais").
Verificação: `vitest related` (66 passaram), typecheck, ESLint, client-guard, e2e `lab` com MSW (47 passaram).
