# 161 — Seção "Métricas da IA" no laboratório

- **Data** 2026-11-30 · **Horas** `null`
- **Status** T-122 concluída com MSW · **Spec frontend** v1.17 · **Contrato** v1.29
- **Retomada** devlog 160 · REQ-125 a REQ-127 · D-70

Testes escritos primeiro: `src/lab/AiSimulationSection.test.tsx` (falhou sem o módulo), o caso REQ-125 em `src/lab/LabPage.test.tsx` e o e2e REQ-125 a REQ-127 em `tests/e2e/lab/lab.spec.ts`.

- `src/lab/LabPage.tsx`: as quatro chaves ganham rótulo e aparecem depois de "Prioridades dos ajudantes" (fim do estado da D-69 item 2). O campo numérico virou a função `renderField`, usada nas duas posições.
- `src/lab/AiSimulationSection.tsx`: formulário (Dimensão, Ajudantes de IA, Execuções, Semente, Simular), status "Simulando…" e erros, relatório com pedido, resumo, metas e tabela. O relatório fica em estado local: nenhum erro o apaga e ele some ao sair do `/lab`.

Decisões na D-70 (rótulos, textos dos motivos, campos vazios desabilitam "Simular", números em pt-BR).

Problema: o `.env.development.local` do autor (da T-120) desliga o MSW, e o e2e falhava inteiro com "Servidor indisponível". O arquivo ficou como está; o e2e roda com `VITE_USE_MOCKS=true npx playwright test tests/e2e/lab`.

Verificação: 6 testes novos da seção e 41 do `LabPage` passaram; e2e do lab 21/21; typecheck, ESLint, Prettier, client-guard e `test:build` (REQ-05) passaram.

Commit sugerido: `feat/t-122 ai metrics lab section`
