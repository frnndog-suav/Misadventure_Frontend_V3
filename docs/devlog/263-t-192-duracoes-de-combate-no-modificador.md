# 263 — Ciclos de combate e fim do turno próprio no modificador temporário

**2026-12-06 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado dos devlogs [261](261-t-192-ataque-por-turnos-de-combate.md) e [262](262-t-192-escolha-do-modificador-por-turnos.md) ganhou a escolha da duração. No mesmo contexto (habilidade de arma direcionada, alvo próprio, em combate), cada efeito tem a lista **Duração do efeito N** com **Turnos de combate próprios** (`forOwnCombatTurns`), **Ciclos de combate** (`forCombatCycles`) e **Até o fim do turno de combate próprio** (`untilOwnCombatTurnEnd`). O campo de quantidade passa a se chamar **Ciclos de combate do efeito N** nos ciclos e some no fim do turno próprio. Ao trocar de duração, a quantidade anterior é mantida (2 quando não havia). O texto gerado, enquanto não for editado à mão, segue a duração: «Ataque +2 por 1 ciclo de combate.», «Ataque +2 por 3 ciclos de combate.» e «Ataque +2 até o fim do turno de combate próprio.».

**Decisões.**

- Evidência: devlog 174 do backend, commit `1876583`, registrada no 245. CONTRATO v1.67 sem alteração.
- Termos «turno de combate» e «ciclo de combate» conforme README 2.1.
- A legenda do fieldset virou **Modificador temporário em combate** e a ajuda descreve as três durações. O botão **Adicionar modificador por turnos de combate próprios** e o padrão de criação (Ataque +2 por 2 turnos) ficaram iguais, para não mexer no que os devlogs 261 e 262 validaram.
- Em `src/lab/editor/ruleControls.tsx`: `GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount` e `guidedBuffDuration` (com `switch` exaustivo); `guidedBuff` aceita as três durações e `guidedBuffText` recebe a duração. Os efeitos com outras durações continuam fora da autoria guiada.

**Testes.** Novo teste REQ-194 em `src/lab/editor/CardForm.test.tsx` («troca a duração do modificador para ciclos de combate e fim do turno próprio e reabre»): opções na ordem acima, troca para ciclos com quantidade 1 e para fim do turno sem quantidade, PUT com `forCombatCycles` (`cycles: 1`) e `untilOwnCombatTurnEnd`, reabertura e texto recalculado. Falhou primeiro pela falta da lista **Duração do efeito 1**. O e2e «cria modificador por turnos de combate próprios pelo teclado» de `tests/e2e/editor/card-rules.spec.ts` agora troca a duração pela seta e confere a reabertura.

**Checks.** `npm run typecheck`, ESLint dos três arquivos, `format:check`, guarda de `src/`: limpos. `vitest related` de `ruleControls.tsx`: 330 passaram. E2E `card-rules.spec.ts` com `VITE_USE_MOCKS=true`: 8 passaram. A primeira rodada falhou inteira porque o Vite da validação do 262 (apontando para a API real) ficou vivo e foi reaproveitado; encerrado o processo, todos passaram.

**Validação real.** Pendente: gravar a Fúria pelo modal com cada duração e conferir em combate solo na API isolada.

**Commit sugerido.** `feat/t-192 add combat cycles and own turn end durations to combat buff`
