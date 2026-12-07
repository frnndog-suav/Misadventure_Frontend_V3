# 270 — Durações de vez e de rodada no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

**Duração do efeito N** do efeito guiado dos devlogs 261 a 269 ganhou cinco opções:

- **Até o fim da sua vez** (`untilEndOfTurn`): «Ataque +2 até o fim da sua vez.»
- **Até o início da sua próxima vez** (`untilStartOfNextTurn`): «Ataque +2 até o início da sua próxima vez.»
- **Vezes suas (contando esta)** (`forOwnTurns`), com o campo **Vezes do efeito N** (começa em 2 e grava `turns`): «Ataque +2 por 2 vezes suas, contando esta.» e, com 1, «por 1 vez sua, contando esta.»
- **Até o fim da rodada** (`untilEndOfRound`): «Ataque +2 até o fim da rodada.»
- **Rodadas (contando esta)** (`forRounds`), com o campo **Rodadas do efeito N** (começa em 2 e grava `rounds`): «Ataque +2 por 2 rodadas, contando esta.» e, com 1, «por 1 rodada, contando esta.»

**Decisões.**

- Evidência: devlog 181 do backend (commit `524b159`, 25 testes no REQ-194 de `random-event.test.ts`, 158/158), registrada no devlog 245. O CONTRATO v1.67 e a spec não mudaram.
- A vez e a rodada do uso contam (decisão do autor, 2026-12-07), por isso os rótulos e os textos dizem «contando esta». Os rótulos usam «vez» e «rodada», os termos do README §13.4.
- A ajuda do modal diz que as durações de vez e de rodada continuam depois do combate, que as contagens incluem a vez e a rodada do uso e que a derrota em combate solo as remove (devlog 181 do backend, ponto 5).
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, caminho e rótulo da quantidade, ajuda e comentário de evidência).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`, o teste de opções espera as dezesseis durações. O `it.each` das durações sem quantidade ganhou as três novas. Dois testes novos, no molde do de `forCombats`, cobrem `forOwnTurns` e `forRounds`: campo com 2, texto no singular e no plural, PUT com `turns: 3` ou `rounds: 3`, reabertura e troca para ciclos com 3. Os seis falharam primeiro. No e2e de teclado de `tests/e2e/editor/card-rules.spec.ts`, as setas descem até «Rodadas (contando esta)», e a reabertura é conferida. Resultados: 154/154 no arquivo unitário e 8/8 em `card-rules.spec.ts` (`VITE_USE_MOCKS=true`). Tipos, lint e guarda limpos.

**Pendente.** Validação na API real: criar a carta com cada duração e conferir o status depois do combate e após um e dois `endTurn`. Em solo, as três durações sem quantidade saem no mesmo `endTurn` (devlog 181 do backend, ponto 3).

**Commit sugerido.** `feat/t-192 add turn and round durations to combat buff`
