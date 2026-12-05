# 250 — Edição guiada dos desfechos de combate

- **Data** 2026-12-04 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245 e 248 e CONTRATO v1.67.
- **Horas da sessão** `null`.

O formulário de combate reutiliza a lista guiada de passos em vitória e derrota. O autor pode adicionar, editar, reordenar e remover efeitos e passos de recompensa. A lista pode ser definida explicitamente como vazia. Um desfecho carregado somente com texto conserva essa forma até o autor definir passos.

A autoria segue o subconjunto do resolvedor registrado no devlog 245. A remoção de bônus ou penalidades oferece o próprio participante como alvo. Modificadores exigem uma duração persistente e a restrição de pagamento exige `whileInThisZone`. A interação com a duração define a marca inicial conforme o contrato. Cura e variantes de duração fora do conjunto guiado aparecem apenas quando já constam nos dados carregados. O aditivo validado no devlog 248 continua recusando `untilEventPhaseEnd` e `untilEventEnd` na API de combate, inclusive em cartas legadas que contenham esses valores.

`CardForm.tsx` integra as listas. `eventRuleControls.tsx` aplica os filtros de combate e mantém as opções dos eventos aleatórios. `cardFormValues.ts` guarda os passos estruturados e distingue ausência de passos de lista vazia. `CardForm.test.tsx` cobre o PUT e a reabertura com MSW.

**Verificação.** O teste do REQ-194 falhou inicialmente pela ausência dos controles de vitória. Depois da implementação, passaram os 188 testes de `CardForm.test.tsx`, `cardFormValues.test.ts` e `EditorPage.test.tsx`. Typecheck, ESLint nos arquivos alterados e `git diff --check` passaram.

**Cenário e caso de borda.** Abra um combate com cura importada e ganho de ouro no mesmo passo de cada desfecho. Mude o valor do ouro em ambos, acrescente uma compra de recompensa à vitória, salve e reabra. A cura deve manter os dados originais, o novo valor do ouro deve aparecer nos dois desfechos e a recompensa deve ficar depois do efeito na vitória. Os seletores de duração devem omitir as duas opções de fim de fase e fim de evento.

A verificação desta interface foi feita com MSW. A validação real do aditivo permanece documentada no devlog 248. A cobertura mais ampla de efeitos embutidos da T-192 continua aberta.

## Validação na API real em 2026-12-05

O `GET /health` informou `contractVersion: "1.66"`. O Chromium rodou com MSW desligado e service workers bloqueados. O Editor enviou o PUT e fez um novo GET diretamente à API. Ambos retornaram HTTP 200 e `status: draft`. O payload enviado, a resposta do salvamento e a resposta da reabertura coincidiram.

| Desfecho | Ordem e valores confirmados na reabertura |
| --- | --- |
| Vitória | Efeito imediato com cura legada de 2 PV e ganho de 7 de ouro, nessa ordem. Em seguida, compra de 2 cartas de recompensa. |
| Derrota | Efeito imediato com cura legada de 3 PV e ganho de 9 de ouro, nessa ordem. |

O backend permitia a origem `http://localhost:5173`. A tentativa inicial na porta 5192 parou antes da edição por CORS. O rascunho `t192-durations.guided-roundtrip-1ccae528` dessa tentativa e o rascunho `t192-durations.guided-roundtrip-9fecd6be` da validação foram excluídos por ID, com HTTP 204 e GET posterior 404. Os quatro rascunhos preexistentes e os metadados da coleção retornaram os mesmos dados antes e depois. Sem divergência no cenário de salvamento e reabertura. Horas da sessão `null`.

## Revalidação em 2026-12-05

O Chromium, com MSW desligado, repetiu o cenário contra a API v1.66 no rascunho `t192-durations.guided-roundtrip-f1cc502f-e376-4b89-8a37-caee845fdacc`. O PUT e o novo GET retornaram HTTP 200 e `status: draft`. Os dois desfechos coincidiram com a tabela acima, incluindo a ordem e os dados da cura legada. Os dois seletores de duração omitiram as opções de fim de fase e fim de evento. A exclusão por ID retornou HTTP 204 e o GET seguinte retornou 404. Os quatro rascunhos preexistentes e os metadados da coleção foram preservados. A instância do Vite foi encerrada e a porta 5173 ficou livre. Horas da sessão `null`.
