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
