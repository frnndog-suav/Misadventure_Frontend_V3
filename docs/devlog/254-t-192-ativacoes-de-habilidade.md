# 254 — Autoria guiada das ativações de habilidade

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245, 247 e 253, README §§13.3–13.4 e CONTRATO §2.16.
- **Horas da sessão** `null`.

O editor de habilidades oferece efeitos imediatos sem marca, com ajuda contextual e campos por ativação. Cada efeito novo é acrescentado ao fim. Alterar uma quantidade mantém o restante do efeito e as demais ativações nos índices originais, inclusive quando a configuração importada tem várias entradas. Trocar alvo, forma ou momento de uso recalcula os controles sem reescrever os dados importados.

| Ativação | Contexto guiado e evidência |
| --- | --- |
| `heal` | Uso direto com alvo próprio em Preparar ou em combate. O devlog 247 confirma Preparar com API real, e o cenário HTTP de habilidade de montaria confirma a cura própria em combate. A quantidade também é editável num efeito existente de passiva própria com `onElementDamageTaken`, comprovado em combate no devlog 253. |
| `repairEquipment` | Uso direto com alvo próprio e parâmetro fixo `self`. O teste de domínio D-134 em `combat/abilities.test.ts` comprova o conserto de equipamento em uso quebrado, a marca de reparo e a conservação do refino. Preparar e combate próprio chamam `applyAbilityEffect`. |
| `effectDamage` | Habilidade direta de jogador contra um ou todos os oponentes em combate. O cenário HTTP de habilidade de montaria comprova o dano contra um oponente, o REQ-120 cobre o cálculo em área e o REQ-119 cobre a variante com efeito existente por acerto com vantagem elemental. O dano usa o elemento da habilidade. |

O recorte mantém a duração imediata e não oferece novos efeitos quando a duração de uma habilidade contínua substituiria essa duração por outra. Habilidades de inimigo, efeitos de alvo aliado e as demais variantes com evidência insuficiente no contexto da habilidade seguem pela importação. A lacuna de cobertura geral registrada no devlog 245 mantém a T-192 aberta. A verificação dos novos dados do editor contra a API real segue pendente.

**Verificação.** `ruleControls.tsx` implementa os controles. `CardForm.test.tsx` confirmou primeiro a ausência da ação de conserto e depois verificou PUT, novo GET e reabertura com MSW para cura, conserto e dano. O teste cobre alvo e momento, a cura reativa, a preservação de uma ativação importada junto à cura e a ordem dos efeitos após acrescentar entradas. `card-rules.spec.ts` verificou no Chromium a edição por teclado, a filtragem por alvo, o uso de Enter, Tab e seta no campo de dano e a reabertura do modal. A instância de Vite da verificação foi encerrada e a porta 5173 foi liberada.

**Cenário e caso de borda.** Abra uma habilidade própria de montaria com um efeito importado que combina cura e ganho de ouro. Altere somente os PV, acrescente um conserto, salve e reabra. A cura deve mostrar o novo valor, o ganho de ouro deve manter seus dados e o conserto deve ficar depois dos efeitos importados. Numa habilidade contra oponente, a opção de dano de efeito deve aparecer em combate e o valor salvo deve reaparecer ao abrir a carta novamente.

## Validação com API real em 2026-12-05

Chromium com MSW desligado, API em `http://localhost:3333` e GET de `/health` com HTTP 200 e contrato 1.66. Os dois PUTs da montaria `t192-healing.ponei-ativacoes` retornaram HTTP 200. Cada reabertura em nova página fez um GET HTTP 200 sem service worker e confirmou que a carta continuava publicada.

| Cenário | Esperado | Observado |
| --- | --- | --- |
| Descanso no Editor | Cura de 3 PV e ganho de 1 ouro no efeito original, seguidos do conserto próprio | O campo mostrou 3 PV e o GET manteve `heal: 3` antes de `gainGold: 1` no primeiro efeito, com `repairEquipment: self` no segundo. A gravação de Investida preservou essa ordem. |
| Descanso em Preparar, save `8ff1b68e-4a8a-4804-9b7b-c455bd704a07` | 15 → 18 PV, 10 → 11 de ouro e Escudo de Madeira consertado com uma marca | Um POST `prepare` / `useAbility` retornou HTTP 200. A interface mostrou 18/22 PV e 11 de ouro. O novo GET confirmou os valores e o mesmo escudo equipado, com `broken: false` e `repairMarks: 1`. Antes do uso, o escudo estava quebrado e sem marcas. |
| Investida no Editor | Dano de efeito de 2 após salvar e reabrir | O campo mostrou 2 e o GET manteve `effectDamage` com `amount: 2`. |
| Investida contra a sentinela, save `04bae6b2-3567-4d06-8611-cc67822f1b44` | 30 → 28 PV | Um POST `useAbility` contra a Sentinela fogo-4 retornou HTTP 200. O relatório exibiu 2 de dano e 28 PV. O novo GET confirmou 28/30 PV. |

Os resultados de persistência e execução corresponderam ao esperado. Os textos livres já cadastrados continuaram com os valores antigos, “Recupere 2 PV.” e “Cause 1 de dano.”, embora os campos estruturados e a execução tenham aplicado 3 e 2. O nome de Descanso chegou do catálogo com a grafia “Descanso do P?nei”. A validação alterou apenas os campos estruturados solicitados.

O Vite desta etapa foi encerrado e a porta 5173 ficou livre. A validação cobre os dois cenários acima. A cobertura mais ampla da T-192 continua aberta. Horas da sessão `null`.
