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
