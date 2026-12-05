# 251 — Edição guiada das recompensas de missão

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245 e 250, commit `188dc48` e CONTRATO v1.67, FEAT-15.
- **Horas da sessão** `null`.

O editor de missões de zona permite adicionar, editar, reordenar e remover passos de recompensa. A autoria oferece ganho imediato de ouro e Pico sem marca, compra no baralho de recompensas, busca por ID nesse baralho e concessão de cópias fixas. A ajuda do Pico explica que a soma dos ganhos explícitos substitui o ganho padrão da missão de zona.

A FEAT-15 define esse conjunto. O devlog 093 registra entrega de carta pendente e ganho de ouro em campanha real. O teste existente `zone-quest.test.ts` documenta ganho explícito de Pico e entrega fixa. A inspeção do backend confirmou que `finishQuest` aplica o Pico uma vez e entrega os demais passos via `deliverQuestRewards` e `resolveOutcomeSteps`, que executa os três tipos de recompensa de carta.

`CardForm.tsx` usa a lista compartilhada e `cardFormValues.ts` mantém os passos estruturados. `eventRuleControls.tsx` limita novas ativações ao conjunto da missão e mantém as entradas legadas carregadas. Um efeito legado com outra duração ou marca conserva o passo inteiro. Em um efeito imediato misto, editar uma ativação suportada mantém as outras entradas e sua ordem. `CardForm.test.tsx` cobre o PUT e a reabertura com MSW.

**Verificação.** O teste do REQ-194 falhou inicialmente pela ausência da lista guiada. Passaram os 189 testes de `CardForm.test.tsx`, `cardFormValues.test.ts` e `EditorPage.test.tsx`, a checagem de tipos e o ESLint nos arquivos alterados.

**Cenário e caso de borda.** Abra um rascunho que tenha um efeito imediato com cura legada e ganho de ouro, seguido de um efeito legado com outra duração e marca. Altere o ouro, adicione ganho de Pico e um passo de compra. Salve e reabra. O PUT e o GET devem manter a cura e o segundo efeito, com a compra no fim da lista. Em uma missão de teste jogável, o Pico explícito deve substituir o padrão na conclusão, sem ganho adicional ao resolver uma escolha de carta pendente.

## Validação na API real em 2026-12-05

O `GET /health` de `http://localhost:3333` informou `contractVersion: "1.66"`. No Chromium, com MSW desligado e service workers bloqueados, o Editor salvou um rascunho de missão de zona e o abriu em uma nova aba. O PUT e o novo GET retornaram HTTP 200. O payload, a resposta de salvamento, os dados persistidos e a interface reaberta confirmaram esta ordem de passos.

| Passo | Dados confirmados |
| --- | --- |
| Efeito imediato, sem marca | 7 de ouro e 3 de Pico, nessa ordem |
| Concessão fixa | 1 cópia de `base.blue-tonic` |
| Compra | 2 cartas do baralho de recompensas |
| Busca | `base.blue-tonic` no baralho de recompensas |

Um PUT separado tentou gravar cura em um efeito misto e duração persistente em outro passo. A API retornou HTTP 400 com os caminhos `rewards.0.effect` e `rewards.2.effect` e a mensagem «A missão só concede ouro ou Pico por efeito imediato». O GET seguinte mostrou as recompensas originais do rascunho. A preservação de estruturas legadas pelo editor foi verificada com MSW. A API real recusou a gravação dessas variantes.

Os rascunhos temporários `base.quest-roundtrip-62f5f62f`, `base.quest-roundtrip-cba2e5d1` e `base.quest-roundtrip-334e1bc0` foram removidos por ID, com HTTP 204 e GET posterior 404. As cartas preexistentes e os metadados da coleção retornaram os mesmos dados antes e depois. As instâncias do Vite iniciadas nesta sessão foram encerradas. Horas da sessão `null`.

**Pendências.** Esta rodada verificou a autoria e a reabertura. Ela não executou a entrega em partida. A cobertura mais ampla de efeitos embutidos da T-192 continua aberta.
