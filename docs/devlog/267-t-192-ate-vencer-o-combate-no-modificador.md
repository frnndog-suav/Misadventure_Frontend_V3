# 267 — «Até vencer o combate» no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado dos devlogs 261 a 266 ganhou a sétima opção de **Duração do efeito N**: **Até vencer o combate** (`untilCombatWon`), sem campo de quantidade. Enquanto o texto não for editado à mão, ele fica «Ataque +2 até vencer o combate.».

**Decisões.**

- Evidência: devlog 178 do backend (commit `7e1f709`, 111/111 em `random-event.test.ts`), registrado no devlog 245. A vitória remove o status; fuga, derrota e limite de ciclos o mantêm, e ele vale no combate seguinte. CONTRATO v1.67 e spec sem mudança: o REQ-194 já previa liberar as opções depois da evidência.
- A ajuda do modal deixou de dizer que todas as durações terminam com o combate: agora diz que **«Até vencer o combate» só termina na vitória** e continua depois de fuga, derrota ou limite de ciclos. A frase é descritiva; o desfecho vem do backend.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, a ajuda e o comentário de evidência).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`, o `it.each` do REQ-194 ganhou `untilCombatWon` (sem campo de quantidade, texto gerado, PUT com `{kind}`, reabertura, volta a ciclos com 2) e o teste de opções espera as sete. Os dois falharam primeiro porque a opção não existia. No e2e de teclado de `tests/e2e/editor/card-rules.spec.ts`, as setas descem até «Até vencer o combate» e a reabertura é conferida. Resultados: 145/145 no arquivo unitário e 8/8 em `card-rules.spec.ts` (com `VITE_USE_MOCKS=true` na linha de comando, como no devlog 266); tipos, lint, guarda e formatação limpos.

**Pendente.** Validação na API real (backend fora do ar em 2026-12-07): gravar pelo modal, reabrir, vencer um combate e fugir e depois vencer.

**Commit sugerido.** `feat/t-192 add until combat won duration to combat buff`
