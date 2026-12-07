# 269 — Durações por habilidade no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

**Duração do efeito N** do efeito guiado dos devlogs 261 a 268 ganhou duas opções:

- **Até usar uma habilidade** (`untilAbilityUsed`), com o campo **Elemento da habilidade do efeito N**: «Qualquer habilidade» (grava `element: null`) ou um elemento do vocabulário do contrato. Textos: «Ataque +2 até usar uma habilidade.» e «Ataque +2 até usar uma habilidade de Fogo.»
- **Habilidades usadas** (`forAbilitiesUsed`), com o campo **Habilidades usadas do efeito N** (começa em 2 e grava `count`). Textos: «Ataque +2 durante as próximas 2 habilidades usadas.» e, com 1, «durante a próxima habilidade usada.»

**Decisões.**

- Evidência: devlog 180 do backend (commit `78a8459`, 12 testes no REQ-194 de `random-event.test.ts`, 133/133), registrada no devlog 245. O CONTRATO v1.67 e a spec não mudaram.
- O uso que cria o bônus não o consome, por isso o texto diz «próximas». A ajuda do modal diz que as duas durações continuam depois do fim do combate, até serem consumidas (decisão do autor, 2026-12-07; README §13.4, diferente da B.24).
- O seletor de elemento usa a opção «Qualquer habilidade» e os elementos de `elementSchema`, com os rótulos de `elementLabels`. Escolha do autor: não cria valor novo.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, caminho e rótulo da quantidade, seletor de elemento, ajuda e comentário de evidência).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`, o teste de opções espera as onze durações. Há dois testes novos. O de `forAbilitiesUsed` cobre o campo com 2, o texto no singular e no plural, o PUT com `count: 3`, a reabertura e a troca para ciclos. O de `untilAbilityUsed` cobre o elemento vazio e o texto, a frase da ajuda, a escolha de Fogo, o PUT com `element: 'fire'`, a reabertura com Fogo e a volta a «Qualquer habilidade». Os três falharam primeiro. No e2e de teclado de `tests/e2e/editor/card-rules.spec.ts`, as setas descem até «Habilidades usadas», e a reabertura é conferida. Resultados: 149/149 no arquivo unitário e 8/8 em `card-rules.spec.ts` (`VITE_USE_MOCKS=true`). Tipos, lint e guarda limpos.

**Validação real.** Concluída em 2026-12-07 (seção abaixo).

**Commit sugerido.** `feat/t-192 add ability use durations to combat buff`

## Validação no Chromium com a API real

Em 2026-12-07, `GET /health` de `http://localhost:3333` retornou 200 com contrato 1.66. O Vite rodou com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false` na linha de comando, com service workers bloqueados. Os scripts foram os do devlog 268, com dois acréscimos: o campo de elemento no modal e o passo «Golpe» (`useAbility` de `golpe`, a segunda habilidade da Fúria, sem elemento e com recarga 0, com `targetId` do inimigo).

**Modal.** Na Fúria (`t192-defense-mxamiv37.furia`), a lista mostrou as onze durações.

- «Habilidades usadas»: um campo de quantidade apareceu, e o texto foi «Ataque +2 durante as próximas 2 habilidades usadas.». O PUT retornou 200 com a carta publicada, `{kind:'forAbilitiesUsed', count:2}` e a marca `buff`. A reabertura em nova página (GET 200) mostrou Ataque, 2, a duração e o campo de quantidade.
- «Até usar uma habilidade»: nenhum campo de quantidade apareceu, e o elemento começou vazio («Qualquer habilidade»). O PUT retornou 200 com «Ataque +2 até usar uma habilidade.» e `{kind:'untilAbilityUsed', element:null}`. Com Fogo, o PUT retornou 200 com «… até usar uma habilidade de Fogo.» e `element:'fire'`, e a reabertura mostrou Fogo.

**Combates.** Cada combate usou um save solo novo de Guerreiro na Vila do Porto, com a mesma preparação do devlog 268: Pico inicial em 1, deck urbano da Costa Velha só com `.furia-borda` (1 PV), Fúria doada e equipada, limiar de fuga em 0. O Golpe mata o inimigo de 1 PV, então cada uso dele também fecha o combate com vitória. Os valores vêm de `members[0].player`.

| Save | Duração e sequência | Ataque efetivo e status |
| --- | --- | --- |
| `787020a8-16d6-429e-b956-1b54a32d260d` | `forAbilitiesUsed` 2: Fúria, Golpe (vitória), novo combate, Golpe | 6 → 8 com `remaining` 2 → Golpe: 8 com `remaining` 1, mesmo status, combate fechado → novo combate: 8 com `remaining` 1 → Golpe: 6, sem status. |
| `a2dfd90b-13d6-45a0-8b41-2c8a76edc51a` | `untilAbilityUsed` sem elemento: Fúria, `endCombatTurn`, Golpe | 6 → 8 com `remaining` null → 8 no ciclo 2 → Golpe: 6, sem status. |
| `b50d49a3-ea84-4725-9071-f41f53498803` | `untilAbilityUsed` Fogo: Fúria, Golpe sem elemento (vitória), novo combate | 8 com o status → Golpe: 8, status mantido, combate fechado → novo combate: 8 com o mesmo status. |
| `e85150e0-8688-4ff9-b986-2a494ee609ef` | `untilAbilityUsed` Fogo, com o Golpe de Fogo só durante o teste: Fúria, `endCombatTurn`, Golpe | 8 com o status → 8 no ciclo 2 → Golpe de Fogo: 6, sem status. |

Duas linhas mostram também que a vitória mantém as duas durações (decisão do autor, devlog 245). Num ensaio anterior (save `6fca834c-a5f1-47af-8546-8d34136fdb2b`), `forAbilitiesUsed` passou de 2 a 1 no Golpe e continuou fora do combate. Fuga, derrota e limite de ciclos não foram repetidos aqui. A prova desses casos são os testes do devlog 180 do backend.

O recorte está validado na API real. A Fúria voltou a «Ataque +2 até fazer um ataque.» pelo modal (PUT 200; reabertura com `untilAttackMade`), e o Golpe voltou a `element: null`. O `.furia-borda`, o deck urbano da Costa Velha, o Pico inicial (10) e o limiar de fuga (10) voltaram ao original, conferidos por GET. O Vite foi encerrado, a porta 5173 ficou sem escuta e a API continuou no ar.
