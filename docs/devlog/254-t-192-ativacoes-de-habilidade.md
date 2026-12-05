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
