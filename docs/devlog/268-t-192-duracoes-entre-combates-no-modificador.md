# 268 — Durações entre combates no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

**Duração do efeito N** do efeito guiado dos devlogs 261 a 267 ganhou duas opções:

- **Até o fim do combate** (`untilNextCombatEnd`), sem campo de quantidade. Texto: «Ataque +2 até o fim do combate.»
- **Combates (contando este)** (`forCombats`), com o campo **Combates do efeito N** (começa em 2 e grava `count`). Textos: «Ataque +2 por 2 combates, contando este.» e, com 1, «por 1 combate, contando este.»

**Decisões.**

- Evidência: devlog 179 do backend (commit `8b50450`, 10 testes no REQ-194 de `random-event.test.ts`, 121/121), registrada no devlog 245. CONTRATO v1.67 e spec não mudaram, porque o REQ-194 já previa liberar as opções quando houvesse evidência.
- Contagem (decisão do autor, 2026-12-07): o combate em que o efeito é aplicado conta. Por isso o rótulo e o texto dizem «contando este», e `untilNextCombatEnd` aplicado em combate termina no fim desse mesmo combate. Por isso o rótulo é «Até o fim do combate», não «do próximo combate».
- A ajuda do modal descreve as duas durações. A frase é descritiva, e o desfecho vem do backend.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, caminho e rótulo da quantidade, ajuda e comentário de evidência).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`, o teste de opções espera as nove durações. O `it.each` das durações sem quantidade ganhou `untilNextCombatEnd`. Um teste novo cobre `forCombats`: campo com 2, texto no singular e no plural, PUT com `{kind:'forCombats', count:3}`, reabertura com 3 e troca para ciclos com 3. Os três falharam primeiro porque as opções não existiam. No e2e de teclado de `tests/e2e/editor/card-rules.spec.ts`, as setas descem até «Combates (contando este)», e a reabertura é conferida. Resultados: 147/147 no arquivo unitário e 8/8 em `card-rules.spec.ts` (`VITE_USE_MOCKS=true` na linha de comando). Tipos, lint, guarda e formatação limpos.

## Validação no Chromium com a API real

Em 2026-12-07, `GET /health` de `http://localhost:3333` retornou 200 com contrato 1.66. O Vite rodou com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false` na linha de comando, com service workers bloqueados. Foram usados os scripts do devlog 267, com a lista de campos de quantidade ampliada para «Combates».

**Modal.** Na Fúria (`t192-defense-mxamiv37.furia`), a lista mostrou as nove durações.

- «Combates (contando este)»: um campo de quantidade apareceu. O PUT retornou 200 com a carta publicada, o texto «Ataque +2 por 2 combates, contando este.», `{kind:'forCombats', count:2}` e a marca `buff`. A reabertura em nova página (GET 200) mostrou Ataque, 2, `forCombats` e o campo de quantidade.
- «Até o fim do combate»: nenhum campo de quantidade apareceu. O PUT retornou 200 com «Ataque +2 até o fim do combate.» e `{kind:'untilNextCombatEnd'}`. A reabertura mostrou a duração sem quantidade.

**Combates.** Cada combate usou um save solo novo de Guerreiro na Vila do Porto. O Pico inicial estava em 1. O deck urbano da Costa Velha tinha só `.furia-borda` (1 PV), e a Fúria foi doada e equipada em Preparar. O limiar de fuga ficou em 0 só durante o teste. Os valores vêm de `members[0].player`.

| Save | Duração e sequência | Ataque efetivo e status |
| --- | --- | --- |
| `cd14c34f-6231-4c38-8dff-6812d2c50e11` | `forCombats` 2: Fúria, vitória, novo combate, `endCombatTurn`, vitória | 6 → 8 com `remaining` 2 → vitória: 8 com `remaining` 1, fora do combate → novo combate: 8 com `remaining` 1, mantido no ciclo 2 → vitória: 6, sem status. |
| `c3932f64-09c7-40c2-945b-ff98c4b2b425` | `forCombats` 2: Fúria, fuga, novo combate, vitória | 8 com `remaining` 2 → fuga: 8 com `remaining` 1, fora do combate → novo combate: 7 com `remaining` 1 → vitória: 6, sem status. |
| `da65720d-2199-4794-9adf-8f5a6a3bf538` | `untilNextCombatEnd`: Fúria, `endCombatTurn`, vitória | 6 → 8 com `remaining` null → 8 no ciclo 2 → vitória: 6, sem status. |
| `86b5aa0e-d593-411f-a9c9-af4963ee5f8b` | `untilNextCombatEnd`: Fúria, fuga, novo combate | 8 com o status → fuga: 6, sem status → novo combate: 5, sem status. |

Os valores 7 e 5 depois da fuga vêm do Pico, que caiu de 1 a 0 (multiplicador do README 7.4, limites do devlog 173 do backend). A tela mostra o valor pronto. A derrota e o limite de ciclos não foram repetidos aqui. A prova desses casos são os testes do devlog 179 do backend.

O recorte está validado na API real. A Fúria voltou a «Ataque +2 até fazer um ataque.» pelo modal (PUT 200; reabertura com `untilAttackMade`). O `.furia-borda`, o deck urbano da Costa Velha, o Pico inicial (10) e o limiar de fuga (10) voltaram ao original, conferidos por GET. O Vite foi encerrado, a porta 5173 ficou sem escuta e a API continuou no ar.

**Commit sugerido.** `feat/t-192 add between combats durations to combat buff`
