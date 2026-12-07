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

**Validação real.** Concluída em 2026-12-07 (seção abaixo).

**Commit sugerido.** `feat/t-192 add zone and party durations to combat buff`

## Validação no Chromium com a API real

Em 2026-12-07, `GET /health` de `http://localhost:3333` retornou 200 com contrato 1.66 (a v1.67 só registra a validação). O Vite rodou com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false` na linha de comando, com service workers bloqueados. Os scripts foram os do devlog 270, com três acréscimos: o passo `move` (primeiro destino de `moveTargets`), a opção de Movimentar antes do evento e todos os decks de evento da Costa Velha apontando para o combate de teste, para que a zona vizinha também abra combate.

**Modal.** Na Fúria (`t192-defense-mxamiv37.furia`), a lista mostrou as dezenove durações, com as três novas no fim. Para cada uma, o PUT retornou 200 com a carta publicada, a marca `buff` e o texto gerado («Ataque +2 até sair desta zona.», «Ataque +2 até ser removido.», «Ataque +2 até o fim da partida.»). A reabertura em nova página (GET 200) mostrou Ataque, 2 e a duração, sem campo de quantidade.

**Combates.** Cada linha usou um save solo novo de Guerreiro na Vila do Porto (`base.harbor-town`), com a preparação do devlog 268. Nas três primeiras, o combate foi contra `.furia-borda` (1 PV). Nos nocautes, o combate foi contra `.furia-alvo` (30 PV), com Ataque 500 e Precisão 1000 temporários. Os valores vêm de `members[0].player`.

| Save | Duração e sequência | Ataque efetivo e status |
| --- | --- | --- |
| `c7aa148a-abab-4274-a8f0-845fdb6d5728` | `untilPartyEnd`: Fúria, ataque (vitória), `endTurn`, `move` para `base.crown-city` | 8 → vitória: 8 → rodada 2: 8 → depois do Movimentar: 8, status mantido. |
| `78acd428-9a27-49e4-af52-544cb3f07501` | `infinite`: mesma sequência, `move` para `base.ashen-caldera` | 8 → 8 → 8 → 8, status mantido. |
| `bdba5c18-a93c-484f-8041-6281b644e284` | `untilLeaveZone`: mesma sequência, `move` para `base.aurelian-abbey` | 8 → vitória: 8 → rodada 2: 8 → depois do Movimentar: 6, sem status. |
| `caac3f5d-c992-431b-af9e-06b31ba816b7` | `untilLeaveZone`: `move` para `base.dune-sea`, Fúria, `endCombatTurn` (nocaute) | 8 → nocaute com respawn em `base.harbor-town` (`lastKnockout` preenchido): 6, sem status. |
| `2aaef785-db36-4adb-ada6-b8f245ff33db` | `untilLeaveZone`, controle: Fúria na Vila do Porto, `endCombatTurn` (nocaute) | 8 → respawn na mesma zona: 8, status mantido. |
| `23999a15-0f35-409b-9ee0-b3fd2188373d` | `infinite`: `move` para `base.crown-city`, Fúria, nocaute | 8 → respawn em `base.harbor-town`: 8, status mantido. |
| `3916ee38-bcd0-4709-a83d-adeaa16aa4a6` | `untilPartyEnd`: mesma sequência | 8 → respawn em `base.harbor-town`: 8, status mantido. |

Os destinos do Movimentar variam porque cada save sorteia o próprio mapa. O fim de `untilPartyEnd` na conclusão da dimensão não foi exercitado aqui; está provado pelos testes do devlog 182 do backend. A remoção de `infinite` por um efeito também não foi exercitada.

O recorte está validado na API real. A Fúria voltou a «Ataque +2 até fazer um ataque.» pelo modal (PUT 200; reabertura com `untilAttackMade`). O `.furia-alvo` (modificadores 0), os decks da Costa Velha, o Pico inicial (10) e o limiar de fuga (10) voltaram ao original, conferidos por GET. O Vite foi encerrado, a porta 5173 ficou sem escuta e a API continuou no ar.
