# 251 — Edição guiada das recompensas de missão

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245 e 250, commit `188dc48` e CONTRATO v1.67, FEAT-15.
- **Horas da sessão** `null`.

O editor de missões de zona permite adicionar, editar, reordenar e remover passos de recompensa. A autoria oferece ganho imediato de ouro e Pico sem marca, compra no baralho de recompensas, busca por ID nesse baralho e concessão de cópias fixas. A ajuda do Pico explica que a soma dos ganhos explícitos substitui o ganho padrão da missão de zona.

A FEAT-15 define esse conjunto. O devlog 093 registra entrega de carta pendente e ganho de ouro em campanha real. O teste existente `zone-quest.test.ts` documenta ganho explícito de Pico e entrega fixa. A inspeção do backend confirmou que `finishQuest` aplica o Pico uma vez e entrega os demais passos via `deliverQuestRewards` e `resolveOutcomeSteps`, que executa os três tipos de recompensa de carta.

`CardForm.tsx` usa a lista compartilhada e `cardFormValues.ts` mantém os passos estruturados. `eventRuleControls.tsx` limita novas ativações ao conjunto da missão e mantém as entradas legadas carregadas. Um efeito legado com outra duração ou marca conserva o passo inteiro. Em um efeito imediato misto, editar uma ativação suportada mantém as outras entradas e sua ordem. `CardForm.test.tsx` cobre o PUT e a reabertura com MSW.

**Verificação.** O teste do REQ-194 falhou inicialmente pela ausência da lista guiada. Passaram os 189 testes de `CardForm.test.tsx`, `cardFormValues.test.ts` e `EditorPage.test.tsx`, a checagem de tipos e o ESLint nos arquivos alterados.

**Cenário e caso de borda.** Abra um rascunho que tenha um efeito imediato com cura legada e ganho de ouro, seguido de um efeito legado com outra duração e marca. Altere o ouro, adicione ganho de Pico e um passo de compra. Salve e reabra. O PUT e o GET devem manter a cura e o segundo efeito, com a compra no fim da lista. Em uma missão de teste jogável, o Pico explícito deve substituir o padrão na conclusão, sem ganho adicional ao resolver uma escolha de carta pendente.

**Pendências.** A reabertura desta interface na API real fica pendente. A cobertura mais ampla de efeitos embutidos da T-192 continua aberta.
