# 253 — Edição guiada dos gatilhos de habilidade

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlog 245 do frontend, devlog 056 do backend, README §13.1 e CONTRATO v1.67 §2.16.
- **Horas da sessão** `null`.

`ruleControls.tsx` oferece um seletor em cada efeito existente de habilidade com opção guiada. O seletor usa o schema do gatilho para renderizar os campos e oferece ajuda contextual. Editar ou retirar o gatilho afeta somente a entrada selecionada. Um gatilho importado fora das opções daquele contexto aparece com o tipo original identificado e é preservado ao editar os outros dados.

| Gatilho | Contexto oferecido e evidência |
| --- | --- |
| `onAbilityUsed` | Passivas próprias do jogador e contínuas próprias ativas em combate. O backend compara espaços, exclusões, etiquetas e identificador. O cenário REQ-119 comprova a reação da passiva na antecipação com pagamento opcional. |
| `onElementAbilityUsed`, `onElementDamageTaken` | Passivas próprias e contínuas próprias ativas em combate. O uso elemental também é oferecido às passivas do jogador em Preparar, que usa o mesmo `matchesAbilityUse`. O devlog 056 confirma os dois gatilhos em passivas inimigas e o dano de Fogo com pagamento no turno inimigo para uma passiva do jogador. |
| `onElementalAdvantageHit` | Habilidade ofensiva do jogador com poder e elemento, em combate. O REQ-119 confirma que somente alvos acertados com vantagem recebem o efeito secundário. |
| `whileEnemyCount`, `whileUsedAbilitiesSameElement` | Modificadores sem custo em passivas inimigas e em passivas ou contínuas próprias elegíveis do jogador em combate. O devlog 056 confirma a contagem de vivos e o histórico do próprio inimigo. `Party.conditionalCombatStatuses` avalia as mesmas condições para o jogador. |

A cobertura é por efeito existente. A criação de efeitos embutidos e os gatilhos de outras famílias seguem pelo fluxo de importação quando não há edição guiada. A cobertura mais ampla da T-192 segue aberta.

**Verificação.** `CardForm.test.tsx` reproduziu a ausência do seletor e verificou o PUT, a reabertura por novo GET com MSW, os filtros por momento de uso, a comparação de quantidade de inimigos e a preservação de um gatilho importado com múltiplas ativações. Passaram 233 testes nas quatro suítes afetadas. `card-rules.spec.ts` passou no Chromium com MSW, avançando com Enter, selecionando o gatilho pelo teclado, alcançando o elemento com Tab e retornando o foco ao botão Editar com Escape. Typecheck, ESLint direcionado, Prettier e `git diff --check` passaram.

**Cenário e caso de borda.** Em uma habilidade passiva própria em combate com um efeito de cura, escolha dano elemental e selecione Água. Salve e reabra para conferir o elemento. Mantenha no mesmo conjunto um efeito importado com gatilho de entrada em zona e múltiplas ativações. Ao reabrir, o editor deve conservar o gatilho importado e ambas as ativações. A execução deste recorte editado contra a API real segue pendente.

## Validação parcial com API real em 2026-12-05

Chromium com MSW desligado e API em `http://localhost:3333`. O `GET /health` retornou HTTP 200 e contrato 1.66. No Editor, o PUT de `t192-healing.ponei-cura-agua` retornou HTTP 200 e exibiu “Carta salva.”. A reabertura em uma nova página fez outro GET HTTP 200, sem service worker, e mostrou **Ao receber dano elemental** com **Água**. O JSON manteve a carta publicada e a passiva própria `cura-da-agua` com gatilho `onElementDamageTaken` para `water`, cura imediata de 2 PV e custo vazio.

Os saves da T-192 consultados não tinham a montaria de teste equipada em combate. Os combates elementais encontrados nos saves da T-67 estavam sem a montaria e o catálogo publicado não oferecia um encontro com fonte de dano de Água identificada. Nenhuma ação de combate foi enviada. A cura de 2 PV, o limite pelos PV máximos e a ausência de cura com outro elemento aguardam saves preparados para as três condições. O Vite desta etapa foi encerrado e a porta 5173 ficou livre. Horas da sessão `null`.

## Validação dos três combates com API real em 2026-12-05

Chromium com MSW desligado, API em `http://localhost:3333` e `GET /health` HTTP 200 com contrato 1.66. Os três saves preparados tinham a montaria `t192-healing.ponei-cura-agua` equipada. Em cada save, foi usado **Encerrar turno de combate** uma vez, sem atacar. Os três POSTs `endCombatTurn` retornaram HTTP 200 e um novo GET confirmou os PV finais.

| Save | Dano observado no relatório | PV inicial → após dano → final na interface | Passiva |
| --- | --- | --- | --- |
| `869c8260-d302-4fae-9a16-2f80b52eff6d` | Água, 4 PV | 16/22 → 12/22 → 14/22 | Disparou, +2 PV |
| `f95519da-2707-4ff8-a233-735b4f4dba5a` | Água, 1 PV | 22/22 → 21/22 → 22/22 | Disparou, +1 PV até o máximo |
| `a96af63c-9fe2-4ea8-8c44-cc442d318cfd` | Fogo, 4 PV | 16/22 → 12/22 → 12/22 | Sem disparo |

O relatório exibiu o identificador `pulso` nos três usos e o identificador da ativação com `cura-da-agua` nos dois casos de Água. O ataque básico seguinte errou nos três saves. A verificação automatizada procurou o nome “Pulso elemental” e falhou nesse ponto. Os snapshots da interface registraram o relatório completo, as ativações e os PV de cada caso. Os resultados de execução e persistência deste recorte foram confirmados. O Vite foi encerrado e a porta 5173 ficou livre. Horas da sessão `null`.
