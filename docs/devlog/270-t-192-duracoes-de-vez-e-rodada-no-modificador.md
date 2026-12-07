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

**Validação real.** Concluída em 2026-12-07 (seção abaixo).

**Commit sugerido.** `feat/t-192 add turn and round durations to combat buff`

## Validação no Chromium com a API real

Em 2026-12-07, `GET /health` de `http://localhost:3333` retornou 200 com contrato 1.66. O Vite rodou com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false` na linha de comando, com service workers bloqueados. Os scripts foram os do devlog 269, com o passo `endTurn` acrescentado ao de combate e os rótulos «Vezes» e «Rodadas» ao de modal.

**Modal.** Na Fúria (`t192-defense-mxamiv37.furia`), a lista mostrou as dezesseis durações. Para cada uma das cinco novas, o PUT retornou 200 com a carta publicada, o texto gerado e a marca `buff`, e a reabertura em nova página (GET 200) mostrou Ataque, 2 e a duração:

- «Ataque +2 por 2 vezes suas, contando esta.», `{kind:'forOwnTurns', turns:2}`, com o campo de quantidade.
- «Ataque +2 por 2 rodadas, contando esta.», `{kind:'forRounds', rounds:2}`, com o campo de quantidade.
- «Ataque +2 até o fim da sua vez.», «… até o início da sua próxima vez.» e «… até o fim da rodada.», sem campo de quantidade.

**Combates.** Cada linha usou um save solo novo de Guerreiro na Vila do Porto, com a preparação do devlog 268 (Pico inicial 1, deck urbano da Costa Velha só com `.furia-borda`, Fúria doada e equipada, limiar de fuga 0). Os valores vêm de `members[0].player`, e a rodada, de `turn.round`.

| Save | Duração e sequência | Ataque efetivo e status |
| --- | --- | --- |
| `18e226dd-ee49-4f7a-a4da-2155e5055481` | `forOwnTurns` 2: Fúria, `endCombatTurn`, ataque (vitória), `endTurn`, `endTurn` | 6 → 8 com `remaining` 2 → 8 no ciclo 2 → vitória: 8 com `remaining` 2, fora do combate → rodada 2: 8 com `remaining` 1 → rodada 3: 6, sem status. |
| `577edc6e-071a-41ad-a14c-36a63dc137cf` | `forRounds` 2: Fúria, ataque (vitória), `endTurn`, `endTurn` | 8 com `remaining` 2 → vitória: 8 com `remaining` 2 → rodada 2: 8 com `remaining` 1 → rodada 3: 6, sem status. |
| `06b3c292-a83c-4b58-821b-0a65dae9b251` | `untilEndOfTurn`: Fúria, ataque (vitória), `endTurn` | 8 com `remaining` null → vitória: 8, status mantido → rodada 2: 6, sem status. |
| `607b239d-f0a5-4680-8170-748cc282c5fd` | `untilStartOfNextTurn`: mesma sequência | 8 → vitória: 8, status mantido → rodada 2: 6, sem status. |
| `4a41fec4-871a-465d-b723-746a05a73d7a` | `untilEndOfRound`: mesma sequência | 8 → vitória: 8, status mantido → rodada 2: 6, sem status. |

Como previsto pelo devlog 181 do backend, as três últimas saem no mesmo `endTurn` solo, e esta validação não as diferencia. A diferença entre elas está provada em grupo pelo REQ-103 do backend, com status semeados. Fuga, derrota e limite de ciclos não foram repetidos aqui. A prova desses casos são os testes do devlog 181 do backend.

O recorte está validado na API real. A Fúria voltou a «Ataque +2 até fazer um ataque.» pelo modal (PUT 200; reabertura com `untilAttackMade`). O `.furia-borda`, o deck urbano da Costa Velha, o Pico inicial (10) e o limiar de fuga (10) voltaram ao original, conferidos por GET. O Vite foi encerrado, a porta 5173 ficou sem escuta e a API continuou no ar.
