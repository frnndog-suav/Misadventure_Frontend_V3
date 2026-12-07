# 266 — «Até errar um ataque» e «Até receber dano» no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado dos devlogs 261 a 264 ganhou a quinta e a sexta opções de **Duração do efeito N**: **Até errar um ataque** (`untilAttackMissed`) e **Até receber dano** (`untilDamageTaken`). Nenhuma das duas tem campo de quantidade. Enquanto o texto não for editado à mão, ele fica «Ataque +2 até errar um ataque.» ou «Ataque +2 até receber dano.».

**Decisões.**

- Evidência: o retorno do backend em 2026-12-06 (T-161, REQ-225, commit 74796b3, devlog 176 do backend, 14/14 em `random-event.test.ts`). `combatStatusesAfterEnd` remove `untilAttackMade`, `untilAttackMissed` e `untilDamageTaken` na vitória, na derrota, na fuga e no limite de ciclos. Com o combate aberto, o erro remove `untilAttackMissed` e o golpe com dano remove `untilDamageTaken`. O golpe com dano 0 mantém o status. Isso fecha a pendência do devlog 265 (README B.24). O CONTRATO v1.67 não mudou, e a spec também não: o REQ-194 já previa liberar as opções depois da evidência.
- A ajuda do modal voltou a dizer «Sempre termina junto com o combate», já que agora as seis durações terminam com ele.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, a ajuda e o comentário de evidência).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`, um novo `it.each` do REQ-194 («grava a duração %s sem quantidade e reabre») cobre as duas durações: sem campo de quantidade, com o texto gerado, PUT com `{kind}`, reabertura e volta a ciclos com 2. O teste do 263 passou a esperar as seis opções. Os três falharam primeiro porque as opções não existiam. No e2e de teclado de `tests/e2e/editor/card-rules.spec.ts`, as setas descem até «Até receber dano», e a reabertura é conferida. Resultados: 144/144 no arquivo unitário e 8/8 em `card-rules.spec.ts`; tipos, lint e guarda limpos.

**Problema encontrado.** O `.env.development.local` do autor (ignorado pelo git) desliga o MSW, e o Playwright reaproveita essa configuração. Os e2e do editor falham assim, com ou sem as mudanças desta etapa. Eles passaram com `VITE_USE_MOCKS=true` na linha de comando. O arquivo não foi alterado.

**Commit sugerido.** `feat/t-192 add until attack missed and damage taken durations to combat buff`

## Validação no Chromium com a API real

Em 2026-12-07, `GET /health` de `http://localhost:3333` retornou 200 com contrato 1.66 (a v1.67 só registra histórico). O Vite rodou com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false` passados na linha de comando, com service workers bloqueados.

**Modal.** Na Fúria (`t192-defense-mxamiv37.furia`), a lista mostrou as seis durações. Em cada uma das duas novas, a lista não mostrou campo de quantidade. O PUT retornou 200, com a carta publicada, `modifierFlat` Ataque +2 e a marca `buff`. Os textos gravados foram «Ataque +2 até errar um ataque.» com `{kind:'untilAttackMissed'}` e «Ataque +2 até receber dano.» com `{kind:'untilDamageTaken'}`. Na reabertura em nova página (GET 200), apareceram Ataque, 2 e a duração gravada, sem quantidade.

**Combates.** Cada combate usou um save solo novo de Guerreiro na Vila do Porto. O Pico inicial estava em 1, e o deck urbano da Costa Velha tinha só a carta de combate. A Fúria veio por doação do laboratório e foi equipada em Preparar. Para provocar o erro e o dano, os modificadores do Alvo neutro (`.furia-alvo`, 30 PV) foram alterados só durante o teste e restaurados logo depois. A tabela mostra `members[0].player` e `combatDamageResolved` na resposta de cada ação.

| Save | Duração e alvo | Sequência e resultado |
| --- | --- | --- |
| `e9e02014-fb22-4d3d-9140-9f4a7da1f6b4` | erro; alvo com Evasão 90 | Fúria: Ataque 6 → 8, com `buff` `untilAttackMissed` e `remaining` null. Acerto (dano 8): Ataque 8, status mantido. Erro: Ataque 6, sem status, combate aberto no ciclo 3. |
| `733ced8c-76a9-46ea-844c-1d97f4b3b68f` | erro; alvo original | Três acertos mantêm o status (Ataque 8). O quarto acerto vence o combate (`victory`): Ataque 6, sem status. |
| `079afa95-2bfa-488b-8100-cac0f19c9ee7` | dano; alvo com Precisão 100 | Fúria: Ataque 8, com `untilDamageTaken`. Dois golpes inimigos acertam com dano 0 e PV 20: o status continua. |
| `96d40547-dffc-4e37-b7a5-545c77686c31` | dano; alvo com Precisão 100 e Ataque 12 | Fúria: Ataque 8. Golpe inimigo com dano 7 (PV 20 → 13): Ataque 6, sem status, combate aberto no ciclo 2. |
| `43486635-58b5-4578-9fc2-345a334d563a` | dano; `.furia-borda` (1 PV) | Fúria: Ataque 8, com o status. O ataque vence (`victory`): Ataque 6, sem status. |

Derrota, fuga e limite de ciclos não foram repetidos aqui. A prova desses casos é a dos 12 testes do REQ-225 no backend.

O recorte está validado na API real. A Fúria voltou a «Ataque +2 até fazer um ataque.» pelo modal (PUT 200; a reabertura mostrou `untilAttackMade`), o estado do devlog 264. O Alvo neutro, o deck urbano da Costa Velha e o Pico inicial (10) voltaram ao original, conferidos por GET depois de cada execução. O Vite foi encerrado, a porta 5173 ficou sem escuta e a API continuou no ar.
