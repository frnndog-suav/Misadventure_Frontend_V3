# 272 — Durações de zona e de partida no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

**Duração do efeito N** do efeito guiado dos devlogs 261 a 270 ganhou três opções, todas sem quantidade, no fim da lista (agora com dezenove):

- **Até sair desta zona** (`untilLeaveZone`): «Ataque +2 até sair desta zona.»
- **Infinita** (`infinite`): «Ataque +2 até ser removido.»
- **Até o fim da partida** (`untilPartyEnd`): «Ataque +2 até o fim da partida.»

**Decisões.**

- Evidência: devlogs 182 e 183 do backend, registrados nos devlogs 245 e 271 (README B.25). O CONTRATO v1.67 e a spec não mudaram.
- `whileInThisZone` fica de fora: o backend a recusa em efeito de habilidade de combate (não está em `COMBAT_DURATIONS`).
- A ajuda do modal ganhou: Movimentar ou renascer em outra zona encerra «Até sair desta zona»; a conclusão da dimensão encerra «Até o fim da partida»; «Infinita» só sai por um efeito que a remova. As frases anteriores ficaram.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount` e `guidedBuffDuration` com `null` e `{ kind }`, `guidedBuffText`, ajuda e comentário de evidência «devlogs 172 a 183», «dezenove durações»).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`, o teste de opções espera as dezenove durações, e o `it.each` das durações sem quantidade ganhou as três novas. Os quatro falharam primeiro (lista com 16 e campo de quantidade presente). No e2e de teclado de `tests/e2e/editor/card-rules.spec.ts`, as setas descem até `untilPartyEnd`, e a reabertura confere esse valor. Resultados: 157/157 no arquivo unitário e 8/8 em `card-rules.spec.ts` (`VITE_USE_MOCKS=true`). Tipos, lint, guarda e formatação limpos.

**Validação real.** Pendente: precisa do backend no ar. Plano: modal com as três durações (PUT 200, reabertura); combate com o passo de Movimentar para a zona vizinha da Vila do Porto; nocaute com respawn em outra zona para `untilLeaveZone`; para `infinite` e `untilPartyEnd`, mostrar que o status continua depois do combate, do `endTurn` e do Movimentar. O fim de `untilPartyEnd` fica provado pelos testes do devlog 182 do backend.

**Commit sugerido.** `feat/t-192 add zone and party durations to combat buff`
