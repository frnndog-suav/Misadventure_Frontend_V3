# 160 — Cliente HTTP e fixtures MSW da FEAT-24

- **Data** 2026-11-30 · **Horas** `null`
- **Status** T-121 concluída com MSW · **Spec frontend** v1.16 · **Contrato** v1.29
- **Retomada** devlog 159 · REQ-125 a REQ-127 · D-69

Os testes de `src/api/aiSimulation.test.tsx` foram escritos primeiro e falharam porque o módulo ainda não existia.

- `src/api/aiSimulation.ts` tipa e valida `AiSimulationRequest`, `AiSimulationReport` e `AiSimulationInvalidDetails` e oferece `useRunAiSimulation()`, sem retry e sem invalidar consultas. `AI_SIMULATION_INVALID` vira `AiSimulationInvalidError`.
- `src/api/labConfig.ts` ganha as quatro chaves com `.default()` em `values`, `defaults` e `limits`. `src/lab/LabPage.tsx` as deixa fora do mapa de rótulos até a T-122 (D-69 item 2).
- `src/mocks/aiSimulationFixtures.ts` e `src/mocks/handlers.ts` respondem os cenários do contrato pela tabela da D-69 item 3. `src/mocks/fixtures.ts` inclui os padrões, as faixas e o `outOfRange` do `PATCH`.

Verificação: 1.143 testes passaram em 40 arquivos relacionados. Typecheck, ESLint, Prettier, client-guard e `test:build` (REQ-05) também passaram. O Vite emitiu o aviso de sempre sobre o tamanho do bundle.

A tela segue na T-122 e a validação com MSW desligado, na T-123.

Commit sugerido: `feat/t-121 ai simulation client and msw`
