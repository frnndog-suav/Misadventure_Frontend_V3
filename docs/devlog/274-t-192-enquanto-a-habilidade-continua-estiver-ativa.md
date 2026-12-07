# 274 — «Enquanto esta habilidade contínua estiver ativa» no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

**Duração do efeito N** do efeito guiado dos devlogs 261 a 272 ganhou uma opção condicional, `whileAbilityActive`, depois de «Habilidades usadas». Texto gerado: «Ataque +2 enquanto a habilidade contínua estiver ativa.»

**Decisões (autor, 2026-12-07, devlog 245).**

- Só o modal filtra: a opção aparece quando a habilidade em edição (Direcionada, própria, em combate, de equipamento) **não** é a Contínua e **outra** habilidade da mesma carta tem a forma Contínua. Sem Contínua na carta, a lista segue com as dezenove durações.
- A opção grava `cardId` = id da própria carta (`context.cardId`, ou `coleção.slug` numa carta nova). Não há campo novo.
- Se o efeito já tem `whileAbilityActive` (carta reaberta), a opção continua na lista mesmo que a Contínua tenha sido removida, para não perder o valor.
- `whileSourceActive` segue fora do modal (o backend a recusa, devlog 273). O backend não muda; sem mudança de contrato nem de spec.
- A ajuda do modal ganhou a frase: vale enquanto a Contínua estiver ativa e termina com o combate.

**Código.** `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration` com `cardId`, `guidedBuffText`, filtro das opções, prop `abilityActiveCardId` em `AbilityControls` e `GuidedBuffFields`) e `src/lab/editor/CardForm.tsx` (`AbilityFields` calcula se há outra Contínua pelo índice do caminho; `EquipmentFields` recebe `cardId`).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`: grava com `cardId` da carta, preserva a Contínua e reabre; e não oferece sem Contínua. O primeiro falhou antes (opção ausente). E2E de teclado em `tests/e2e/editor/card-rules.spec.ts` (cria Contínua e Direcionada, desce até a opção, reabre). Resultados: 159/159 em `CardForm.test.tsx`; 9/9 em `card-rules.spec.ts` (`VITE_USE_MOCKS=true`). Tipos, lint, guarda e formatação limpos.

**Limite conhecido.** Numa carta nova, trocar o identificador depois de escolher a opção deixa o `cardId` com o identificador antigo até reescolher a duração.

**Validação real.** Concluída em 2026-12-07 (seção abaixo).

**Commit sugerido.** `feat/t-192 add while ability active duration to combat buff`

## Validação no Chromium com a API real

Em 2026-12-07, `GET /health` de `http://localhost:3333` retornou 200 com contrato 1.71 (docker compose, `LAB_ENABLED=true`, imagem com o commit `a6af35d` do backend). O Vite rodou com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false` na linha de comando, com service workers bloqueados. Os scripts foram os do devlog 272, com os passos `postura` (usar a Contínua) e `furia` explícitos.

**Achado: a Contínua não se cria só pelo editor.** O modal não tem campo de duração para a habilidade Contínua e grava `duration: null`. A API recusa: PUT 400 `CONTENT_INVALID`, `abilities.2.duration` «O campo é incompatível com a habilidade.». Nada foi gravado. Por isso a Contínua «Postura» (alvo próprio, combate, `{kind:'forOwnCombatTurns', turns:2}`) entrou por PUT direto na API (200), como no teste unitário, que também parte de uma Contínua pronta. O editor apenas a preserva. A lacuna fica fora deste recorte.

**Modal.** Na Fúria (`t192-defense-mxamiv37.furia`):

- Sem a Contínua, a lista não oferece `whileAbilityActive`.
- Com a Contínua, a lista tem vinte durações, e a opção é «Enquanto esta habilidade contínua estiver ativa». O texto gerado foi «Ataque +2 enquanto a habilidade contínua estiver ativa.».
- O PUT do «Salvar rascunho» retornou 200 com a carta publicada, `{kind:'whileAbilityActive', cardId:'t192-defense-mxamiv37.furia'}` e a marca `buff`. A Contínua foi preservada sem mudança.
- A reabertura em nova página (GET 200) mostrou Ataque, 2 e `whileAbilityActive`.

**Combates.** Cada linha usou um save solo novo de Guerreiro na Vila do Porto, com a preparação do devlog 268 (Pico inicial 1, decks da Costa Velha só com `.furia-borda`, Fúria doada e equipada, limiar de fuga 0). Os valores vêm de `members[0].player`.

| Save | Sequência | Ataque efetivo e status |
| --- | --- | --- |
| `aae0c1cd-73e5-445e-817f-b777b8be2107` | Contínua, Fúria, `endCombatTurn` ×4 | 6 → Contínua: 6 → Fúria: 8, status `whileAbilityActive` com `remaining` null → ciclo 2: 8, status mantido → ciclo 3 (fim da Contínua de 2 turnos): 6, sem status → ciclos 4 e 5: 6. |
| `70d7868c-14c5-465b-824c-852fe0eee024` | sem Contínua: Fúria, `endCombatTurn` ×2 | 6 → Fúria: 8, status com `remaining` null → ciclo 2: 6, sem status. |
| `8f57d4bc-965d-4389-abf1-ce361d8aa630` | Contínua, Fúria, ataque (vitória), `endTurn` | 6 → 8 com o status → vitória: 6, sem status → rodada 2: 6. |

O recorte está validado na API real. A Fúria voltou ao JSON original por PUT 200. O GET conferiu «Ataque +2 até fazer um ataque.» com `untilAttackMade`, só `furia` e `golpe` (sem a Contínua) e a carta igual à original, a menos da ordem das chaves. Os decks da Costa Velha, o Pico inicial (10) e o limiar de fuga (10) voltaram ao original, conferidos por GET. O Vite foi encerrado, a porta 5173 ficou sem escuta e a API continuou no ar.
