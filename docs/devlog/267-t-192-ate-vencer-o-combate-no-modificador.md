# 267 — «Até vencer o combate» no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado dos devlogs 261 a 266 ganhou a sétima opção de **Duração do efeito N**: **Até vencer o combate** (`untilCombatWon`), sem campo de quantidade. Enquanto o texto não for editado à mão, ele fica «Ataque +2 até vencer o combate.».

**Decisões.**

- Evidência: devlog 178 do backend (commit `7e1f709`, 111/111 em `random-event.test.ts`), registrado no devlog 245. A vitória remove o status; fuga, derrota e limite de ciclos o mantêm, e ele vale no combate seguinte. CONTRATO v1.67 e spec sem mudança: o REQ-194 já previa liberar as opções depois da evidência.
- A ajuda do modal deixou de dizer que todas as durações terminam com o combate: agora diz que **«Até vencer o combate» só termina na vitória** e continua depois de fuga, derrota ou limite de ciclos. A frase é descritiva; o desfecho vem do backend.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, a ajuda e o comentário de evidência).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`, o `it.each` do REQ-194 ganhou `untilCombatWon` (sem campo de quantidade, texto gerado, PUT com `{kind}`, reabertura, volta a ciclos com 2) e o teste de opções espera as sete. Os dois falharam primeiro porque a opção não existia. No e2e de teclado de `tests/e2e/editor/card-rules.spec.ts`, as setas descem até «Até vencer o combate» e a reabertura é conferida. Resultados: 145/145 no arquivo unitário e 8/8 em `card-rules.spec.ts` (com `VITE_USE_MOCKS=true` na linha de comando, como no devlog 266); tipos, lint, guarda e formatação limpos.

**Validação real.** Concluída em 2026-12-07 (seção abaixo).

**Commit sugerido.** `feat/t-192 add until combat won duration to combat buff`

## Validação no Chromium com a API real

Em 2026-12-07, `GET /health` de `http://localhost:3333` retornou 200 com contrato 1.66. O Vite rodou com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false` na linha de comando, com service workers bloqueados.

**Modal.** Na Fúria (`t192-defense-mxamiv37.furia`), a lista mostrou as sete durações. Com «Até vencer o combate», nenhum campo de quantidade apareceu. O PUT retornou 200 com a carta publicada, o texto «Ataque +2 até vencer o combate.», `{kind:'untilCombatWon'}` e a marca `buff`. A reabertura em nova página (GET 200) mostrou Ataque, 2 e a duração gravada, sem campo de quantidade.

**Combates.** Cada um usou um save solo novo de Guerreiro na Vila do Porto. O Pico inicial estava em 1, o deck urbano da Costa Velha tinha só `.furia-borda` (1 PV) e a Fúria foi doada e equipada em Preparar. Na fuga, o limiar de fuga do laboratório ficou em 0 só durante o teste. Os valores vêm de `members[0].player` na resposta de cada ação.

| Save | Sequência | Ataque efetivo e status |
| --- | --- | --- |
| `ab94e50b-7df4-4f73-a136-316f2eb7deda` | Fúria, `endCombatTurn`, ataque | 6 → 8 com `buff`, `untilCombatWon` e `remaining` null → 8 no ciclo 2 (status mantido) → vitória: 6, sem status. |
| `4e13eb13-ea49-43b6-8aca-372b592f9c63` | Fúria, `escapeCombat`, novo evento, `endCombatTurn`, ataque | 8 com o status → fuga: combate fechado, 8 e status mantido fora do combate → novo combate: 7 com o status → ciclo 2: 7 → vitória: 6, sem status. |

No novo combate, o 7 vem do Pico. A fuga levou o Pico de 1 a 0, e o `modifierBreakdown.attack` passou a ter «Base da classe» 6, «Arma Fúria T192» +2 e «Percentuais» ×0,9 ((6 + 2) × 0,9 = 7). O bônus continuou aplicado. É o limite de cálculo já registrado no devlog 173 do backend, e a tela mostra o valor pronto. Num ensaio anterior (save `a42d5b81-269c-452a-9e53-64927634eb0c`), a mesma sequência deu o mesmo resultado.

Derrota e limite de ciclos não foram repetidos aqui. A prova desses casos é a dos testes do devlog 178 do backend.

O recorte está validado na API real. A Fúria voltou a «Ataque +2 até fazer um ataque.» pelo modal (PUT 200; reabertura com `untilAttackMade`). O `.furia-borda`, o deck urbano da Costa Velha, o Pico inicial (10) e o limiar de fuga (10) voltaram ao original, conferidos por GET. O Vite foi encerrado, a porta 5173 ficou sem escuta e a API continuou no ar.

**Commit sugerido da validação.** `docs/t-192 record until combat won real api validation`
