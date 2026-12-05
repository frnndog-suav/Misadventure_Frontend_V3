# 257 — Autoria guiada do dano por vantagem elemental

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Auditoria 245, autoria de ativações 254 e validação em combate 256.
- **Horas da sessão** `null`.

O teste de domínio REQ-119 do backend em `random-event.test.ts` cobre uma habilidade de Água em área com `onElementalAdvantageHit` e `effectDamage`, incluindo alvos com e sem vantagem. O contrato v1.67 §2.16 já representa a combinação.

Em `ruleControls.tsx`, o modal oferece **Adicionar dano ao acertar com vantagem elemental** para uma habilidade do jogador em combate com forma Área, alvo Todos os oponentes, elemento e poder definidos. A ajuda informa quais oponentes recebem o dano. A ação acrescenta um efeito imediato de 1 ponto com quantidade editável, gatilho de vantagem elemental, custo vazio e marca nula.

Em `CardForm.test.tsx`, o novo teste REQ-194 falhou primeiro pela ausência da opção. Após a implementação, ele confirmou os filtros, o PUT e a reabertura por novo GET com MSW, preservando um efeito legado com duas ativações. Passaram 234 testes nas quatro suítes afetadas. `card-rules.spec.ts` confirmou Tab, Enter e a edição do valor por seta no Chromium com MSW. A primeira execução do Chromium usou a configuração local de API real e parou na seleção da coleção, antes de editar. A repetição com `VITE_USE_MOCKS=true` passou. Typecheck, ESLint direcionado, Prettier e `git diff --check` passaram.

## Validação com API real em 2026-12-05

Chromium com MSW desligado, API em `http://localhost:3333` e contrato 1.66 confirmado pelo GET de `/health`. Na montaria publicada `t192-healing.ponei-vantagem-agua`, da coleção `t192-healing`, foi usado o botão na habilidade Onda (Água, Área, Todos os oponentes, poder 16). O PUT retornou HTTP 200 com estado `published`. A reabertura em nova página fez GET HTTP 200 sem service worker e mostrou o gatilho `onElementalAdvantageHit` e 4 pontos de dano. O GET confirmou duração imediata, custo vazio e marca nula. O efeito legado ficou idêntico ao anterior, com dano de efeito 2 e ganho de 1 ouro.

No save `7174cd08-50ad-4d8c-9315-4089398cfa35`, Onda foi usada uma única vez em Preparar. O POST `useAbility` retornou HTTP 200.

| Alvo | PV inicial → após acerto → final | Dano de efeito no relatório |
| --- | --- | --- |
| Sentinela de Fogo | 60 → 30 → 25 | 5 PV (4 com bônus elemental de 25%) |
| Sentinela Neutra | 60 → 36 → 36 | Nenhum |

O relatório mostrou os dois acertos e uma única ativação de dano de efeito, vinculada à montaria e à habilidade Onda. Um novo GET confirmou os PV finais. O recorte está validado. A cobertura mais ampla da T-192 segue aberta. O Vite foi encerrado e a porta 5173 foi liberada. Backend e PostgreSQL permaneceram disponíveis. Horas da sessão `null`.
