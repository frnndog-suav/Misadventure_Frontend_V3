# 263 — Ciclos de combate e fim do turno próprio no modificador temporário

**2026-12-06 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado dos devlogs [261](261-t-192-ataque-por-turnos-de-combate.md) e [262](262-t-192-escolha-do-modificador-por-turnos.md) ganhou a escolha da duração. No mesmo contexto (habilidade de arma direcionada, alvo próprio, em combate), cada efeito tem a lista **Duração do efeito N** com **Turnos de combate próprios** (`forOwnCombatTurns`), **Ciclos de combate** (`forCombatCycles`) e **Até o fim do turno de combate próprio** (`untilOwnCombatTurnEnd`). O campo de quantidade passa a se chamar **Ciclos de combate do efeito N** nos ciclos e some no fim do turno próprio. Ao trocar de duração, a quantidade anterior é mantida (2 quando não havia). O texto gerado, enquanto não for editado à mão, segue a duração: «Ataque +2 por 1 ciclo de combate.», «Ataque +2 por 3 ciclos de combate.» e «Ataque +2 até o fim do turno de combate próprio.».

**Decisões.**

- Evidência: devlog 174 do backend, commit `1876583`, registrada no 245. CONTRATO v1.67 sem alteração.
- Termos «turno de combate» e «ciclo de combate» conforme README 2.1.
- A legenda do fieldset virou **Modificador temporário em combate** e a ajuda descreve as três durações. O botão **Adicionar modificador por turnos de combate próprios** e o padrão de criação (Ataque +2 por 2 turnos) ficaram iguais, para não mexer no que os devlogs 261 e 262 validaram.
- Em `src/lab/editor/ruleControls.tsx`: `GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount` e `guidedBuffDuration` (com `switch` exaustivo); `guidedBuff` aceita as três durações e `guidedBuffText` recebe a duração. Os efeitos com outras durações continuam fora da autoria guiada.

**Testes.** Novo teste REQ-194 em `src/lab/editor/CardForm.test.tsx` («troca a duração do modificador para ciclos de combate e fim do turno próprio e reabre»): opções na ordem acima, troca para ciclos com quantidade 1 e para fim do turno sem quantidade, PUT com `forCombatCycles` (`cycles: 1`) e `untilOwnCombatTurnEnd`, reabertura e texto recalculado. Falhou primeiro pela falta da lista **Duração do efeito 1**. O e2e «cria modificador por turnos de combate próprios pelo teclado» de `tests/e2e/editor/card-rules.spec.ts` agora troca a duração pela seta e confere a reabertura.

**Checks.** `npm run typecheck`, ESLint dos três arquivos, `format:check`, guarda de `src/`: limpos. `vitest related` de `ruleControls.tsx`: 330 passaram. E2E `card-rules.spec.ts` com `VITE_USE_MOCKS=true`: 8 passaram. A primeira rodada falhou inteira porque o Vite da validação do 262 (apontando para a API real) ficou vivo e foi reaproveitado; encerrado o processo, todos passaram.

**Validação real.** Concluída em 2026-12-06 no Chromium com a API isolada (seção abaixo).

**Commit sugerido.** `feat/t-192 add combat cycles and own turn end durations to combat buff`

## Validação no Chromium com a API isolada

Em 2026-12-06, o `GET /health` de `http://localhost:3334` retornou 200 com contrato 1.66. A v1.67 só registra no histórico e não muda nada que este recorte use. O Vite rodou com `VITE_API_URL=http://localhost:3334` e `VITE_USE_MOCKS=false` passados na linha de comando, sem alterar arquivos `.env`, e com service workers bloqueados. O script do modal do 262 foi ampliado para escolher **Duração do efeito 1** e, quando há, preencher **Ciclos de combate do efeito 1**.

No modal da Fúria (`t192-defense-mxamiv37.furia`), com Ataque e **Bônus do efeito 1** 2:

- **Ciclos de combate** 2: PUT 200 com `duration` `{kind:'forCombatCycles', cycles:2}`, marca `buff` e texto «Ataque +2 por 2 ciclos de combate.». A reabertura em nova página (GET 200) mostrou Ataque, 2, Ciclos de combate e o campo de ciclos com 2, sem o campo de turnos.
- **Até o fim do turno de combate próprio**: PUT 200 com `duration` `{kind:'untilOwnCombatTurnEnd'}`, marca `buff` e texto «Ataque +2 até o fim do turno de combate próprio.». A reabertura (GET 200) mostrou essa duração sem campo de quantidade (nem ciclos nem turnos).

Cada combate usou um save solo novo de Guerreiro na Vila do Porto, com Pico inicial 1, a carta de combate como única do deck urbano e a arma equipada em Preparar. A tabela mostra `members[0].player` na resposta de cada ação.

| Save | Duração e sequência | Ataque efetivo e status |
| --- | --- | --- |
| `919d8b52-dca7-43a1-a161-a2219b7e2e8f` | Ciclos 2, `.furia-alvo`: Fúria, 1º e 2º `endCombatTurn` | 6 sem status → 8 com `buff` e `remaining` 2 → 8 com `remaining` 1 no ciclo 2 → 6 sem status no ciclo 3, com o combate aberto. |
| `8a58ef41-4d3a-4bf6-b750-21efb8f54a2d` | Fim do turno próprio, `.furia-alvo`: Fúria e `endCombatTurn` | 6 sem status → 8 com `buff` e `remaining` null → 6 sem status no ciclo 2, com o combate aberto. |
| `9a4fdfb2-a88a-4551-8380-eaeb801e4282` | Ciclos 2, `.furia-borda` (1 PV): Fúria e ataque básico | 8 com `remaining` 2 → combate fechado em `victory` (`enemiesDefeated`), Ataque 6 e sem status. |

O recorte está validado na API real. No fim, a Fúria voltou a Ataque +2 por 2 turnos de combate próprios pelo mesmo modal (PUT 200, reabertura com Ataque, 2, Turnos de combate próprios e 2), o estado dos devlogs 261 e 262. O deck urbano da Costa Velha voltou ao original, conferido por GET, e o Pico inicial voltou a 10. A API isolada continuou em execução; o Vite foi encerrado pelo PID e a porta 5173 ficou sem escuta. Nenhum código mudou.

**Commit sugerido da validação.** `docs/t-192 record combat durations real api validation`
