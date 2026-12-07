# 245 — Auditoria dos efeitos embutidos

- **Data** 2026-12-04 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 243 e 244.
- **Horas da sessão** `null`.

O inventário e as lacunas abaixo registram o diagnóstico original. A seção «Cobertura até o devlog 262» consolida a situação atual.

A auditoria cruza as categorias do README §§13.1–13.4, o CONTRATO v1.63 (§2.16, FEATs 11, 12, 13, 17, 18, 19, 22 e complemento FEAT-11/37), os schemas do editor e do backend e os caminhos de execução. As categorias do README admitem exemplos abertos. A presença de uma variante no schema comprova sua representação. A coluna de execução identifica as condições em que o código a consome e indica os cenários existentes quando localizados.

| Contexto | Opções do editor e forma contratual | Evidência de execução e limites |
| --- | --- | --- |
| Habilidade executável, gatilho | `AbilityControls` oferece forma, alvo e momento de uso. `ExecutableAbility.effects[]` usa `Effect` completo, incluindo `trigger`, por importação JSON. | `Party.prepareAbilityEffects` seleciona efeitos sem gatilho para a execução direta. `resolveAbilityTriggers`, reações de combate e passivas inimigas tratam condições específicas. O devlog 056 do backend registra cenários confirmados de dano elemental recebido, contagem de inimigos e histórico elemental em passivas, além de escolha e pagamento de efeitos disparados. Gatilhos de zona, inventário, classe e demais famílias do devlog 243 exigem evidência no contexto da habilidade. |
| Habilidade executável, custo | `Ability.cost[]` e `effects[].cost[]` são estruturas distintas e dependem de importação. | `combat/payment.ts` e `prepareAbilityEffects` mostram o pagamento por efeito. Além das operações básicas, `payAbility` trata descarte total ou até limite, abdicação, oferta e manipulação de cartas. O custo da habilidade e o custo de cada efeito têm resultados distintos. Se o pagamento de um efeito direto falha, aquele efeito é omitido. Fórmulas e seleção dependem do contexto e dos dados fornecidos pelo fluxo. |
| Habilidade executável, ativação no jogador | A autoria guiada com MSW pode oferecer `heal`, `duration.kind: immediate` e `mark: null` para a habilidade `self` da montaria em Preparar fora de combate. Atualmente depende de importação JSON. | `mount.test.ts:190` (REQ-157) verifica 18 → 19 PV, sem gastar PA nem avançar o RNG. A cura respeita o teto de vida máxima. Em combate, `mount.test.ts:276` e o cenário HTTP REQ-182/D-156 registram evidências próprias. `abilities.test.ts` (D-134) cobre conserto próprio. Outras combinações dependem do executor e da evidência do contexto. |
| Habilidade executável, ativação em combate | Mesma união de ativações, com alvo na habilidade e parâmetros da própria variante. Inimigos também têm configuração de combate em JSON. | `combat/index.ts` possui caminhos para dano de efeito, modificadores inimigos, relações e defesas elementais, supressão de habilidades, remoção de elemento, derrota direta, perda de turno, ordem de combate e remoção de status por alvo. O cenário HTTP REQ-182/D-156 verifica dano de efeito sem reflexão do ataque básico. O teste de domínio REQ-120 verifica dano em área com elemento e resistência. Quebra de equipamento tem caminho inimigo específico. O executor do alvo próprio e o executor do oponente têm operações diferentes. Manipulações de pilhas, alterações gerais de regra e movimento seguem sem comprovação geral como ativações embutidas. |
| Habilidade executável, duração | `Ability.duration` e `effects[].duration` dependem de importação. | `abilityEffectDuration` substitui a duração do efeito pela da habilidade contínua quando configurada. `abilityEffectStatus` cria status com marca para as durações comuns e para turno/ciclo de combate, dano, ataque/acerto, uso de habilidade e fim/contagem/vitória de combate. O registro do status precisa ser cruzado com seu consumidor antes de habilitar combinações. As condições abertas de carta, inventário, atributos, classe e efeitos encadeados seguem sem cobertura geral. |
| Desfecho de evento aleatório, êxito e revés | `EventRuleList` oferece `effect`, `drawRewards`, `searchReward` e `grantReward`. O efeito não tem gatilho nem custo. A autoria guiada com MSW pode oferecer `heal`, `duration.kind: immediate` e `mark: null` ao participante em êxito ou revés. | A cura ocorre ao alcançar o passo. `random-event.test.ts:1006` (REQ-114/115) verifica cura antes e depois das recompensas no êxito. A linha 2230 (REQ-126/127) cobre revés após pagamento fatal com e sem pausa. No revés com participante caído, a cura restaura zero PV. O cenário HTTP REQ-114/115/116 cobre retomada da recompensa pelo cursor e consumo único da escolha. |
| Desfecho de combate, vitória e derrota | `CombatOutcome` compartilha a forma dos passos. `CardForm` edita as listas em JSON e preserva o desfecho textual legado. O catálogo aceita `heal`, que deve ficar fora da autoria guiada deste contexto. | `Party.applyEventOutcomeEffect` ignora `heal` em vitória e derrota, em solo e em grupo. Um passo só de cura não altera PV nem cria status. Um passo misto processa as demais ativações e suas durações quando aplicável. `random-event.test.ts:887` cobre o revés antes do respawn e o HTTP REQ-182/D-156 cobre recompensa pendente. A revisão não localizou teste isolado do filtro. Na vitória em grupo com ajudantes, Pico, Vigor e ouro são calculados separadamente. |
| Recompensas de missão | `QuestCard.rewards` reutiliza o schema de passos e é editado como JSON. | O resolvedor filtra `gainPeak` dos passos de missão. A evidência de um passo em evento aleatório não estabelece o mesmo resultado em missão. |

## Revisão do backend — devlog 171

A revisão usa o CONTRATO v1.63. O backend registrou 327 testes aprovados em quatro arquivos de montaria, evento aleatório, regras e schemas. As referências HTTP são cenários existentes.

O validador compartilhado `checkEventOutcomeEffect` limita as ativações a `restrictPayment`, `gainGold`, `loseGold`, `heal`, `loseLife`, `restoreVigor`, `gainPeak`, `modifierFlat`, `modifierPercent`, `drawCards`, `removeDebuffs` e `removeBuffs`. Rejeita efeito imediato com marca, duração não imediata sem marca e `restrictPayment` imediato. A remoção de status de outro alvo pode passar pelo validador e ser ignorada pelo executor.

Em evento aleatório, a cura continua pontual. `untilEventPhaseEnd` vincula-se à fase executada e, assim como `untilEventEnd`, expira ao concluir o encontro. O fechamento de combate solo não faz essa limpeza de evento aleatório. A expiração dessas durações em desfechos de combate segue pendente. O devlog 170 comprova `restrictPayment` com `whileInThisZone` e expiração ao sair da zona nos contextos do aditivo FEAT-11/37. As demais combinações cuja execução ou expiração carece de evidência seguem pendentes.

## Reprodução da expiração em desfechos de combate

A revisão complementar do backend no devlog 171 registrou cinco testes temporários aprovados, um de aceitação e quatro reproduções com asserções de status. Em vitória e derrota, tanto no combate solo quanto em grupo, os status de `untilEventPhaseEnd` e `untilEventEnd` sobreviveram ao fechamento do combate. A inspeção do executor indica que um evento aleatório posterior do mesmo participante pode removê-los. Essa remoção posterior ainda carece de reprodução.

A FEAT-12 prevê ambas as durações para evento aleatório. A FEAT-13 reutiliza a estrutura de passos e o fluxo de recompensa, com a expiração no combate solo em aberto. A FEAT-22 também deixa em aberto a expiração e o destinatário de modificadores genéricos na vitória em grupo. Aplicar ao combate a semântica da FEAT-12 implicaria manter os status durante a pausa de recompensa e removê-los ao fechar a fase e o evento correspondentes. Essa semântica ainda depende de decisão de contrato para combate.

As duas durações seguem pendentes na autoria guiada de desfechos de combate. Esta atualização alterou apenas este devlog, com evidência relatada pelo backend. Horas da sessão `null`.

## Lacunas

- **Variantes ausentes da autoria guiada.** Custos, gatilhos, ativações e durações executáveis dentro de habilidades ainda dependem de JSON. Cura num efeito de habilidade da montaria é um caso comprovado de opção ausente. Os passos de desfecho de combate e de recompensa de missão também dependem de JSON, inclusive operações de recompensa com execução no backend. O modal de efeito de carta auditado no devlog 243 não é chamado nesses formulários.
- **Variantes sem execução geral comprovada.** A união de ativações e durações do evento aleatório inclui dados além dos aceitos pelo executor de desfechos. Conserto próprio tem caminho de habilidade e fica fora da lista do resolvedor de desfechos. Há ainda diferenças explícitas por alvo e origem, como cura filtrada no desfecho de combate e ganho de Pico filtrado em missão. Cada combinação de ativação e duração requer evidência do consumo efetivo antes de ser apresentada como executável.
- **Lacunas de contrato.** As FEATs 12 e 13 compartilham a forma de passo e a FEAT-13 documenta subconjuntos de combate. Falta uma relação normativa completa entre origem, alvo, fase, ativação e duração que defina, para cada contexto, quando o backend aplica, rejeita ou ignora uma variante que o schema aceita. O código sustenta os casos acima, mas não resolve a semântica dos exemplos abertos do README, como intervalos combinados de fases ou conserto de equipamento de outro jogador.

## Conclusão e verificação

Os devlogs 243 e 244 sustentam o critério de largura e teclado e o PUT/GET/reabertura de um efeito composto de item. O REQ-194 também exige opção guiada com campos e ajuda para variantes executadas e válidas no contexto. A ausência dessa opção para efeitos de habilidade com execução comprovada impede marcar a T-192 como concluída. A validação integrada da T-193 permanece registrada no devlog 244.

Esta etapa alterou somente este registro e o índice do devlog. Foram inspecionados código, schemas, cenários de teste existentes e registros de execução do backend. Nenhum teste ou cenário de API foi executado nesta etapa. Para a futura verificação de autoria, o caso de borda é reabrir uma habilidade de montaria com dois efeitos importados, alterar apenas o valor de cura e conferir no GET e na reabertura que a segunda entrada preservou seus dados. Em partida, a habilidade fora de combate deve aplicar a cura configurada.


## Acordo sobre durações de desfecho

O CONTRATO v1.65 limita a nova recusa aos passos `effect` de desfechos de combate em vitória e derrota, solo e em grupo. O backend informou quatro cartas publicadas, um rascunho e 657 saves consultados, sem ocorrências afetadas. O ambiente consultado dispensa migração.

A revisão atualizou o contrato compartilhado e este registro. Foram conferidos o aditivo v1.64, o protocolo do roadmap e o formulário de combate, cuja edição de passos ainda é por JSON. O próximo trabalho do Editor pode usar MSW. Para validar a API real após a entrega do backend, a prévia e a gravação de um lote com uma carta inválida e uma unidade independente devem recusar só a unidade afetada, com o caminho da duração. Horas da sessão `null`.

## Cobertura até o devlog 262

| Lacuna original | Cobertura entregue e limite da evidência |
| --- | --- |
| Cura imediata em habilidade e evento aleatório | Os devlogs [246](246-t-192-cura-imediata-autoria-guiada.md) e [249](249-t-192-reabertura-habilidade-legada-montaria.md) cobrem autoria e reabertura com MSW, incluindo a preservação da habilidade legada de montaria com dois efeitos. O [247](247-t-192-cura-imediata-api-real.md) confirma a cura em Preparar fora de combate e em êxito e revés na API real. |
| Durações de desfecho | O aditivo registrado no CONTRATO v1.67 resolve o caso de `untilEventPhaseEnd` e `untilEventEnd`. O [248](248-t-192-duracoes-api-real.md) confirma a recusa dessas durações em passos de efeito de vitória e derrota e, em evento aleatório, a permanência durante a pausa de recompensa e a expiração no fechamento em êxito e revés. |
| Passos de vitória e derrota em combate | O [250](250-t-192-edicao-guiada-desfechos-combate.md) cobre autoria, ordem, PUT e reabertura com MSW e API real. As duas durações recusadas ficam fora do seletor. A cura legada é preservada na edição e segue ignorada em partida. O ensaio do editor verificou persistência. |
| Passos de recompensa de missão de zona | O [251](251-t-192-edicao-guiada-recompensas-missao.md) cobre ouro e Pico imediatos e os três passos de recompensa de carta, com PUT e reabertura na API real. O Pico explícito é aplicado por `finishQuest` uma vez em substituição ao padrão. A rodada confirmou a recusa de cura e duração persistente e deixou a entrega em partida do rascunho editado em aberto. |
| Custos no efeito de habilidade | O [252](252-t-192-custos-por-efeito-de-habilidade.md) oferece custos nos efeitos diretos sem gatilho de equipamento, encantamento e montaria, incluindo os modos automáticos de descarte, abdicação e manipulação de cartas documentados na entrega. O caso real verificou custo de Vigor numa cura em Preparar, com pagamento suficiente e com omissão da cura por saldo insuficiente. O [258](258-t-192-cura-reativa-fogo-com-ouro.md) acrescenta ouro opcional no efeito reativo de Fogo e confirma pausa, recarga, pagamento, recusa, saldo insuficiente, cura automática sem custo e ausência de disparo com outro elemento. |
| Gatilhos em efeitos existentes | O [253](253-t-192-gatilhos-de-habilidade.md) oferece campos estruturados para uso de habilidade, uso elemental, dano elemental recebido, vantagem elemental, contagem de inimigos e histórico elemental, conforme o contexto. A contagem já tem edição de operador e quantidade em modificadores elegíveis sem custo, com ida e volta em MSW. A prova em partida desse devlog cobre a cura reativa a Água. |
| Criação e edição de ativações em habilidades | O [254](254-t-192-ativacoes-de-habilidade.md) oferece cura própria, conserto próprio e dano de efeito ofensivo nos contextos elegíveis. Os cenários reais confirmam cura e conserto em Preparar e dano direto em combate. O [255](255-t-192-ganho-de-ouro-em-preparar.md) cobre ganho de ouro próprio em Preparar. Os devlogs [256](256-t-192-autoria-cura-reativa-agua.md), [257](257-t-192-dano-por-vantagem-elemental.md) e [258](258-t-192-cura-reativa-fogo-com-ouro.md) confirmam a criação guiada e a execução real da cura de Água em montaria, do dano por vantagem elemental em Área contra todos os oponentes e da cura de Fogo em equipamento. |
| Defesa de passiva inimiga por contagem de vivos | O [259](259-t-192-defesa-passiva-contagem-de-inimigos.md) confirma autoria guiada, navegação por teclado com MSW e PUT/GET com reabertura no Chromium com a API real v1.66. A edição preservou o efeito legado com duas ativações. Com +4 de Defesa e contagem igual a um, o alvo ficou com 21/30 PV, contra 19/30 no controle. Com dois inimigos, a Defesa do sobrevivente passou de 0 para 4 após a derrota do auxiliar e a onda seguinte deixou 10/30 PV. A frase inicial «Defesa +4 enquanto houver exatamente um inimigo vivo.» foi corrigida e reconferida em PUT, GET e reabertura na API real. A atualização da frase após mudar os valores foi verificada com MSW. |
| Defesa de passiva inimiga por histórico elemental | O [260](260-t-192-defesa-passiva-historico-elemental.md) confirma autoria guiada com MSW e, no Chromium com a API real v1.66, PUT/GET com reabertura e preservação do efeito legado. Com +4 de Defesa, a Defesa efetiva passou a 4 após o uso de Fogo pelo próprio inimigo e o golpe deixou 12/30 PV, contra 8/30 no controle com uso sem elemento. Com Fogo e depois Água no mesmo combate, a Defesa caiu de 4 para 0. |
| Ataque por turnos de combate próprios na arma | O [261](261-t-192-ataque-por-turnos-de-combate.md) confirma autoria guiada com MSW e, no Chromium com a API real v1.66, PUT/GET com reabertura e preservação de efeito importado. Com +2 por 2 turnos, o Ataque efetivo foi 6 → 8 (`remaining` 2) → 8 (`remaining` 1) → 6 sem status, com o combate aberto. Uma vitória antes da expiração removeu o status. |
| Modificador escolhido por turnos de combate próprios na arma | O [262](262-t-192-escolha-do-modificador-por-turnos.md) estende o efeito do 261 aos 7 modificadores (seletor «Modificador do efeito N», nomes do glossário §2.3) com MSW: troca para Defesa, PUT, novo GET e reabertura. Execução dos 7 comprovada pelo devlog 173 do backend; validado no Chromium com a API isolada (Defesa 5 → 7 → 7 → 5 com `remaining` 2 → 1 → sem status; borda Precisão 45 → 47), Fúria devolvida a Ataque. |
| Ciclos de combate e fim do turno próprio na arma | O [263](263-t-192-duracoes-de-combate-no-modificador.md) acrescenta a lista «Duração do efeito N» com `forCombatCycles` e `untilOwnCombatTurnEnd`, verificada com MSW. Execução comprovada pelo devlog 174 do backend; validado no Chromium com a API isolada: ciclos 2 deu Ataque 6 → 8 → 8 → 6 com `remaining` 2 → 1 → sem status; fim do turno próprio deu 6 → 8 (`remaining` null) → 6; a vitória antes da expiração removeu o status. Fúria devolvida a turnos próprios. |

A T-192 segue aberta. A criação de outros modificadores condicionais em passivas e a edição geral de durações embutidas ainda têm lacunas de autoria. Custos manuais e outras famílias de gatilhos seguem pelo fluxo de importação onde aplicáveis.

### Próximo recorte da T-192

Retomar no modal de habilidades de inimigo, em `src/lab/editor/ruleControls.tsx`, para criar um efeito de **+4 de Defesa na passiva inimiga de alvo próprio disponível em combate**, condicionado ao histórico elemental do próprio inimigo. O recorte usa `whileUsedAbilitiesSameElement`, custo vazio, uma ativação `modifierFlat` em `defense`, duração imediata e marca nula. O devlog 253 já registra a edição desse gatilho em efeitos elegíveis existentes. A nova entrada deve permitir ajustar o bônus, explicar a condição e preservar integralmente as entradas existentes, inclusive efeitos importados com múltiplas ativações.

O CONTRATO v1.67 §2.16 e a FEAT-11 documentam a estrutura de `Effect`, incluindo o gatilho e a ativação. No backend, o devlog 056 da T-47 registra que o autor confirmou a aprovação do cenário isolado e das suítes afetadas. O caso REQ-119 em `random-event.test.ts` (linha 565) confirma Defesa efetiva 4 após o próprio inimigo usar Fogo e 0 no controle com uso sem elemento. Em `combat/index.ts`, a condição exige ao menos um uso elemental registrado e que todos os usos daquele inimigo tenham o mesmo elemento. A evidência atual é de domínio.

Na retomada, verificar a criação pelo teclado, PUT, novo GET e reabertura com preservação de um efeito legado com múltiplas ativações. Validar em seguida a carta criada pelo modal na API real com os casos de Fogo e uso sem elemento. Como caso de borda, confirmar que o bônus deixa de valer se o mesmo inimigo usar outro elemento no mesmo combate.

**Revisão em 2026-12-05.** Atualizados este registro e o índice do devlog. Conferidos o resultado do devlog 259, o REQ-194, o contrato, o editor e a evidência registrada no backend. Nenhum teste ou cenário de API foi executado nesta revisão documental. Horas da sessão `null`.

**Implementação em 2026-12-05.** O [devlog 260](260-t-192-defesa-passiva-historico-elemental.md) registra a autoria por teclado e o PUT, novo GET e reabertura com MSW, incluindo preservação do efeito legado. A retomada deste recorte é a validação em combate com a API real.

### Próximo recorte da T-192 (2026-12-06)

Com o devlog 260, todos os cenários de passiva registrados no devlog 056 do backend ganharam autoria guiada. O próximo recorte é a **duração embutida num efeito de habilidade em combate**. É a lacuna de autoria mais ampla: `Ability.duration` e `effects[].duration` só podem ser editados pela importação JSON.

O recorte começa por uma combinação só: habilidade executável de equipamento com alvo próprio, usada em combate, cujo efeito sem custo e sem gatilho aplica `modifierFlat` +2 em `attack` com duração `forOwnCombatTurns` e marca obrigatória. O REQ-194 só admite no modal a variante com execução comprovada no contexto.

**Evidência no código do backend** (`115b846`, inspeção somente leitura). Em `combat/abilities.ts`, `abilityEffectStatus` cria um status com marca para as durações de combate e inicia `remaining` em `turns` para `forOwnCombatTurns`. Sem marca, a duração não imediata não gera status. `abilityEffectDuration` usa a duração da habilidade contínua no lugar da duração do efeito. Não foi localizado teste que execute um efeito de habilidade com essas durações. O único teste com `forCombatCycles` encontrado, em `combat-recruitment.test.ts`, é de recrutamento. A validade do esquema não comprova consumo.

**Evidência pedida ao backend.** Um cenário de domínio ou HTTP em combate solo deve mostrar a habilidade usada com o efeito acima e `turns: 2`. Deve comprovar:

1. o status com a marca e `remaining` 2 na projeção;
2. o Ataque efetivo +2 nos dois turnos de combate próprios;
3. a contagem regressiva e a expiração ao fim do segundo turno próprio;
4. a limpeza do status no fim do combate, se ele terminar antes.

O backend também deve dizer se a projeção expõe o status do jogador e o Ataque efetivo de modo que a tela consiga mostrá-los. Se não expuser, o contrato precisa ser alterado antes do recorte.

Até essa evidência chegar, nenhuma opção de duração entra no modal. Esta revisão alterou somente este registro. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend em 2026-12-06.** O devlog 172 do backend acrescentou dois testes de domínio REQ-194 em `random-event.test.ts`, no bloco «efeito de habilidade com forOwnCombatTurns», sem mudar código de produção nem o CONTRATO v1.67. Neste repositório, os dois testes foram reexecutados no backend e passaram. No combate solo, a arma de alvo próprio usa um efeito sem gatilho e sem custo com `modifierFlat` +2 em `attack`, `forOwnCombatTurns` de 2 turnos e marca `buff`. Depois de `useAbility`, o status aparece com `remaining` 2 e Ataque base + 2. O primeiro `endCombatTurn` deixa `remaining` 1 e mantém o bônus. O segundo remove o status com o combate aberto e devolve o Ataque à base. Uma vitória antes da expiração fecha o combate e remove o status.

O presenter do backend expõe `members[].player.statuses` e `effectiveModifiers`, que no combate do próprio jogador vem de `combatPlayerModifiers`. Em `src/api/`, `playerStatusSchema` já aceita marca, duração e `remaining`, sem alteração do cliente.

A evidência é de domínio. A próxima etapa é a autoria guiada desse efeito no modal, verificada com MSW. Em seguida, a validação na API real deve gravar a arma pelo modal e conferir `remaining` 2 → 1 → ausente e o Ataque efetivo base + 2 → base + 2 → base. Esta revisão alterou somente este registro. Horas da sessão `null`.

**Implementação em 2026-12-06.** O [devlog 261](261-t-192-ataque-por-turnos-de-combate.md) registra a autoria por teclado e o PUT, novo GET e reabertura com MSW, incluindo a preservação de efeito importado. O próximo passo deste recorte é a validação em combate com a API real.

### Próximo recorte da T-192 (2026-12-06, depois do devlog 261)

O recorte estende o efeito do devlog 261 aos demais modificadores, no mesmo contexto: habilidade de arma direcionada, alvo próprio, em combate, efeito sem gatilho e sem custo, `modifierFlat` positivo, `forOwnCombatTurns` e marca `buff`. O modal passaria a oferecer a escolha do modificador entre Ataque, Defesa, Acerto, Evasão, Celeridade, Perfuração e Reflexão. O texto gerado acompanharia o nome escolhido.

**Evidência no código do backend** (`05a2e13`, inspeção somente leitura). Em `entities/party/index.ts`, `combatPlayerModifiers` e `combatPlayerModifierBreakdown` compõem os modificadores do jogador em combate pelo mesmo `combatModifierInput`, que inclui os status condicionais. O código não diferencia os modificadores nesse caminho. Os testes do devlog 172 do backend cobrem só `attack`, e o REQ-194 só admite no modal o que tem execução comprovada.

**Evidência pedida ao backend.** O teste do devlog 172 pode ser parametrizado para cada modificador do jogador (`defense`, `accuracy`, `evasion`, `celerity`, `piercing` e `reflection`). Para cada um, deve mostrar o modificador efetivo em base + 2 com `remaining` 2 e 1 e a volta à base depois do segundo `endCombatTurn`. O backend deve dizer também se algum desses modificadores tem limite, arredondamento ou faixa que impeça o valor de chegar a base + 2.

Até essa evidência chegar, o seletor fica fora do modal. Esta revisão alterou somente este registro. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

### Evidência do backend para a escolha do modificador (2026-12-06)

**Origem.** Devlog 173 do backend, commit `5c4228d` (só teste). Conferido aqui por leitura somente leitura. CONTRATO v1.67, sem alteração.

Em `take-party-action/random-event.test.ts`, o teste REQ-194 do devlog 172 virou `it.each(MODIFIERS)` com os sete modificadores. Para cada um, o teste confere: status marcado com `remaining` 2 e valor efetivo em base + 2; `remaining` 1 ainda com base + 2; e, depois do 2º `endCombatTurn`, nenhum status e o valor de volta à base, com o combate aberto. O código de produção não mudou.

**Limites informados.** Nenhum modificador tem teto nem faixa própria. Todos seguem a fórmula do README 7.4. O valor exibido só é exatamente base + 2 sem multiplicador: Pico, percentuais e a penalidade de exaustão escalam o bônus, e há piso zero. O projétil soma Acerto só na resolução do ataque. Isso vale igualmente para o Ataque já validado. Como o frontend mostra o valor pronto do backend, esses limites não bloqueiam a autoria.

**Consequência.** O seletor de modificador do recorte anterior fica liberado para implementação, com o mesmo formato de efeito do devlog 261. Esta revisão alterou somente este registro.

### Próximo recorte da T-192: outras durações de combate (2026-12-06)

O autor escolheu seguir pelas durações embutidas. Os devlogs 261 e 262 cobrem só `forOwnCombatTurns`. O recorte seguinte usa a mesma habilidade de arma (alvo próprio, em combate, efeito sem custo e sem gatilho, `modifierFlat` +2 num modificador do glossário, marca `buff`) e duas durações de combate:

- `forCombatCycles` com `cycles: 2`;
- `untilOwnCombatTurnEnd`.

**Evidência no código do backend** (`5c4228d`, inspeção somente leitura). Em `combat/abilities.ts`, `abilityEffectStatus` cria o status para as duas, com `remaining` igual a `cycles` em `forCombatCycles` e nulo em `untilOwnCombatTurnEnd`. Em `player-status/index.ts`, `combatStatusesAfterTurn` remove `untilOwnCombatTurnEnd` no fim da vez própria e desconta `forCombatCycles` no fim de cada ciclo; `combatStatusesAfterEnd` remove as duas ao fechar o combate. O único teste com `forCombatCycles` (`combat-recruitment.test.ts`) é de recrutamento; nenhum teste executa essas durações num efeito de habilidade. A validade do esquema não comprova consumo.

**Evidência pedida ao backend.** Cenários de domínio em combate solo, no molde do devlog 172 do backend, comprovando:

1. `forCombatCycles` 2: depois de `useAbility`, status com `remaining` 2 e modificador base + 2; no fim do 1º ciclo, `remaining` 1 e bônus mantido; no fim do 2º ciclo, status removido com o combate aberto e modificador na base;
2. `untilOwnCombatTurnEnd`: status com `remaining` nulo e base + 2 depois de `useAbility`; removido no `endCombatTurn` seguinte, com o combate aberto;
3. nas duas, uma vitória antes da expiração remove o status.

Até essa evidência chegar, nenhuma das duas durações entra no modal. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend em 2026-12-06.** O devlog 174 do backend, commit `1876583` («test/prove combat cycles and own turn end ability durations (t-192)»), acrescentou só testes ao bloco REQ-194 de `random-event.test.ts`, sem mudar código de produção nem o CONTRATO v1.67. Neste repositório, o bloco foi reexecutado no backend: 12 passaram (89 no arquivo). Os testes cobrem a arma de alvo próprio em combate solo com efeito sem custo e sem gatilho, `modifierFlat` +2 em `attack` e marca `buff`:

1. `forCombatCycles` 2: `remaining` 2 e Ataque base + 2 depois de `useAbility`; `remaining` 1 e base + 2 no fim do 1º ciclo; sem status e Ataque na base no fim do 2º, com o combate aberto;
2. `untilOwnCombatTurnEnd`: `remaining` nulo e base + 2; sem status e Ataque na base depois de `endCombatTurn`, com o combate aberto;
3. nas duas durações, a vitória antes da expiração remove o status.

O backend observou que, no solo com um inimigo, cada `endCombatTurn` também fecha o ciclo; com mais participantes, `forCombatCycles` só desconta quando o ciclo inteiro termina. Os limites de cálculo são os do devlog 173 do backend. A projeção continua expondo `members[].player.statuses` e `effectiveModifiers`. As duas durações ficam liberadas para o modal, no mesmo formato de efeito do devlog 261. A próxima etapa é a autoria guiada com MSW. Esta revisão alterou somente este registro e o índice. Horas da sessão `null`.

**Implementação em 2026-12-06.** O [devlog 263](263-t-192-duracoes-de-combate-no-modificador.md) registra a lista **Duração do efeito N** no modal, com `forCombatCycles` e `untilOwnCombatTurnEnd`, verificada com MSW (PUT, novo GET, reabertura e teclado).

**Validação real em 2026-12-06.** No Chromium com a API isolada (health 1.66), o modal gravou as duas durações: PUT 200 e reabertura por GET 200, com a duração e o valor 2 nos ciclos e sem campo de quantidade no fim do turno próprio. Em combate solo, `forCombatCycles` 2 levou o Ataque de 6 a 8 com `remaining` 2, 8 com `remaining` 1 e 6 sem status, com o combate aberto. `untilOwnCombatTurnEnd` levou de 6 a 8 com `remaining` nulo e de volta a 6 sem status após `endCombatTurn`. Contra o inimigo de 1 PV, a vitória fechou o combate e removeu o status. Saves e detalhes no [devlog 263](263-t-192-duracoes-de-combate-no-modificador.md). A Fúria, o deck urbano da Costa Velha e o Pico inicial 10 foram restaurados.

### Próximo recorte da T-192: durações por ataque (2026-12-06)

O autor escolheu as durações ligadas ao ataque. O recorte usa a mesma habilidade dos devlogs 261 a 263: arma de alvo próprio em combate, efeito sem custo e sem gatilho, `modifierFlat` +2 em `attack` e marca `buff`. As durações são três:

- `untilAttackMade`;
- `untilAttackMissed`;
- `untilDamageTaken`.

Os candidatos descartados por enquanto foram `untilAbilityUsed` e `forAbilitiesUsed` (por habilidade), `untilNextCombatEnd`, `untilCombatWon` e `forCombats` (entre combates) e `Ability.duration` (habilidade contínua). Nenhum deles tem evidência de execução como efeito de habilidade.

**Evidência atual.** O inventário acima registra que `abilityEffectStatus` cria status com marca para durações de ataque, acerto e dano, mas que o registro do status ainda não foi cruzado com o consumidor. O código do backend não foi reinspecionado nesta revisão. Não há teste que execute essas durações num efeito de habilidade. A validade do esquema não comprova consumo.

**Evidência pedida ao backend.** Cenários de domínio em combate solo, no molde dos devlogs 172 a 174 do backend, com o RNG fixado para o acerto e a falha:

1. `untilAttackMade`: depois de `useAbility`, o status aparece com a marca e o Ataque fica em base + 2. O próximo ataque básico do jogador usa o bônus, e depois dele o status sai e o Ataque volta à base, com o combate aberto. O backend deve dizer se o bônus entra no ataque que consome o status.
2. `untilAttackMissed`: num ataque que acerta, o status continua. Num ataque que erra, o status sai, com o combate aberto.
3. `untilDamageTaken`: o status continua até o inimigo causar dano ao jogador e sai logo depois. O backend deve dizer se um golpe com dano zero (por Defesa ou evasão) conta como dano recebido.
4. Nas três durações, uma vitória antes da expiração remove o status.

O backend também deve confirmar que `members[].player.statuses` (com `remaining` nulo) e `effectiveModifiers` continuam expondo o estado.

Até essa evidência chegar, nenhuma das três durações entra no modal. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend em 2026-12-06.** O devlog 175 do backend, commit «test/prove attack and damage ability durations (t-192)», acrescentou só testes ao bloco REQ-194 de `random-event.test.ts`, sem mudar código de produção nem o CONTRATO v1.67 (a cópia trazida pelo autor é a mesma v1.67). Segundo o backend, o arquivo passou com 94 de 94 testes, 17 deles no bloco. Esta revisão não reexecutou os testes. O cenário usa a arma de alvo próprio em combate solo, `modifierFlat` +2 em `attack` e marca `buff`. O acerto é garantido por Evasão 0 no inimigo e a falha por Precisão 0 no jogador.

1. `untilAttackMade`: depois de `useAbility`, o status aparece com `remaining` nulo e Ataque base + 2. O ataque básico seguinte usa o bônus (o inimigo perde base + 2 de PV) e consome o status. Um ataque que erra também consome. O ataque que vence o combate também consome.
2. `untilAttackMissed`: um acerto usa o bônus e mantém o status. Um erro remove o status com o combate aberto.
3. `untilDamageTaken`: um golpe inimigo com dano 0 não conta e o status fica. Um golpe com 3 de dano remove o status com o combate aberto. Ficaram sem teste o golpe inimigo que erra (não conta) e o dano de Reflexão no ataque do jogador (conta).

**Divergência.** A vitória não remove `untilAttackMissed` nem `untilDamageTaken`: `combatStatusesAfterEnd` não as inclui, e o status atravessa para o combate seguinte até ser consumido. O autor vai decidir se essas durações passam a terminar com o combate.

A projeção continua expondo `members[].player.statuses` (com `remaining` nulo) e `effectiveModifiers`. **Liberada para o modal:** só `untilAttackMade`, no mesmo formato de efeito do devlog 261. A próxima etapa é a autoria guiada com MSW. `untilAttackMissed` e `untilDamageTaken` ficam fora do modal até a decisão do autor. Esta revisão alterou somente este registro e o índice. Horas da sessão `null`.

**Implementação em 2026-12-06.** O [devlog 264](264-t-192-ate-fazer-um-ataque-no-modificador.md) registra **Até fazer um ataque** no modal, verificada com MSW. Falta a validação real.

**Validação real em 2026-12-06.** Modal gravou e reabriu `untilAttackMade`. Em combate solo, Ataque 6 → 8 com `remaining` nulo → 6 sem status depois do ataque básico (que usou o bônus), com o combate aberto; a vitória também consumiu o status. Detalhes no devlog 264.

**Decisão do autor em 2026-12-06.** `untilAttackMissed` e `untilDamageTaken` terminam com o combate (README B.24 e §17.2 item 6). Falta o backend alinhar `combatStatusesAfterEnd` e provar a vitória removendo as duas. Só então entram no modal. Detalhes no [devlog 265](265-t-192-duracoes-ate-errar-e-ate-dano-terminam-no-combate.md).

**Retorno do backend e implementação em 2026-12-07.** O backend já removia as três durações no fim do combate (T-161, REQ-225, devlog 176 do backend). `untilAttackMissed` e `untilDamageTaken` entraram no modal e foram validadas na API real: o acerto e o golpe sem dano mantêm o status; o erro, o golpe com dano e a vitória o removem. Detalhes no [devlog 266](266-t-192-ate-errar-e-ate-receber-dano-no-modificador.md).

### Próximo recorte da T-192: até vencer um combate (2026-12-07)

O autor escolheu `untilCombatWon` (README §13.4, «De evento de combate»). O recorte usa a mesma habilidade dos devlogs 261 a 266: arma de alvo próprio em combate solo, efeito sem custo e sem gatilho, `modifierFlat` +2 em `attack` e marca `buff`. A única mudança é a duração, que não tem quantidade. Ficam fora `untilNextCombatEnd` e `forCombats`, as outras durações da mesma categoria, além do combate em grupo.

**Evidência no código do backend** (`32aed8f`, inspeção somente leitura). Em `combat/abilities.ts`, `abilityEffectStatus` inclui `untilCombatWon` entre as durações de combate e cria o status com marca e `remaining` nulo. Em `player-status/index.ts`, `combatStatusesAfterTurn` e `statusAfterTurn` mantêm o status. `combatStatusesAfterEnd(statuses, won)` o remove só quando `won` é verdadeiro e o mantém na derrota, na fuga e no limite de ciclos. Em `entities/party/index.ts`, o combate solo calcula `won` como todos os inimigos a 0 PV sem o jogador ter caído antes do último inimigo (linha 3101). O combate em grupo passa o mesmo `won` a todos os participantes, de pé ou caídos (linha 5714). O único teste encontrado com `untilCombatWon` é de esquema (`effect-schemas.test.ts`). A validade do esquema não comprova consumo.

**Diferença das durações anteriores.** Na derrota, na fuga e no limite de ciclos, o status sai do combate e continua no jogador. Nenhum teste mostra o que acontece com ele depois disso: se o bônus aparece em `effectiveModifiers` fora do combate, se vale no combate seguinte e se a vitória nesse combate o remove.

**Evidência pedida ao backend.** Cenários de domínio em combate solo, no molde dos devlogs 172 a 176 do backend:

1. Depois de `useAbility`, o status aparece com a marca e `remaining` nulo, e o Ataque efetivo fica em base + 2.
2. O fim do turno de combate próprio e o fim do ciclo mantêm o status e o bônus, com o combate aberto.
3. A vitória remove o status, e o Ataque volta à base.
4. A fuga mantém o status. O backend deve dizer se o bônus aparece em `effectiveModifiers` fora do combate. Num combate seguinte, o bônus continua valendo, e a vitória nesse combate remove o status.
5. A derrota e o limite de ciclos mantêm o status.

O backend também deve confirmar que `members[].player.statuses` continua expondo o status entre combates. Fica registrado, sem pedido de mudança, que no combate em grupo a vitória remove o status também de quem terminou caído. O README §13.4 não define «vencer» para essa duração. A definição do §8.3 («terminar de pé») trata de missões genéricas.

Até essa evidência chegar, a duração não entra no modal. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend em 2026-12-07.** O devlog 178 do backend, commit `7e1f709` («test/prove until combat won ability duration (t-192)»), acrescentou só testes e documentação: um bloco `untilCombatWon` com 5 testes no REQ-194 de `random-event.test.ts`. O código de produção e o CONTRATO v1.67 não mudaram. Neste repositório, o arquivo foi reexecutado no backend: 111 de 111 testes passaram. Os testes usam a arma de alvo próprio em combate solo, com `modifierFlat` +2 em `attack` e marca `buff`:

1. `useAbility` cria o status com `remaining` nulo, e o Ataque efetivo fica em base + 2. Dois `endCombatTurn` (dois ciclos) mantêm o status e o bônus.
2. A vitória remove o status.
3. A fuga (`escapeSucceeded`) mantém o status. O +2 aparece em `effectiveModifiers` fora do combate e vale no combate seguinte. A vitória nesse combate remove o status, e o Ataque fora do combate volta à base.
4. A derrota mantém o status.
5. O limite de ciclos (`cycleLimit`) mantém o status.

Respostas do backend: fora do combate, o presenter calcula `effectiveModifiers` com `player.statuses`, e `members[].player.statuses` expõe o status entre combates, sem filtro. **Liberada para o modal:** `untilCombatWon`, no mesmo formato de efeito do devlog 261 e sem campo de quantidade. A próxima etapa é a autoria guiada com MSW e, em seguida, a validação na API real com vitória e com fuga seguida de vitória. Esta revisão alterou somente este registro e o índice. Horas da sessão `null`.

**Implementação em 2026-12-07.** `untilCombatWon` entrou no modal, verificada com MSW (devlog [267](267-t-192-ate-vencer-o-combate-no-modificador.md)) e validada na API real: a vitória remove o status; depois de uma fuga, ele continua fora do combate e no combate seguinte, e a vitória nesse combate o remove.

### Próximo recorte da T-192: durações entre combates (2026-12-07)

O autor escolheu as durações entre combates (README §13.4, «De evento de combate»): `untilNextCombatEnd` («até o fim do próximo combate») e `forCombats` («durante os próximos N combates»). O recorte usa a mesma habilidade dos devlogs 261 a 267: arma de alvo próprio em combate solo, efeito sem custo e sem gatilho, `modifierFlat` +2 em `attack` e marca `buff`. `untilNextCombatEnd` não tem quantidade; `forCombats` tem `count`. Ficam fora o combate em grupo e as durações por habilidade (`untilAbilityUsed`, `forAbilitiesUsed`).

**Evidência no código do backend** (`7e1f709`, inspeção somente leitura). Em `combat/abilities.ts`, `abilityEffectStatus` cria o status com marca para as duas, com `remaining` igual a `count` em `forCombats` e nulo em `untilNextCombatEnd`. Em `player-status/index.ts`, `combatStatusesAfterTurn` as mantém durante o combate. `combatStatusesAfterEnd` remove `untilNextCombatEnd` ao fechar qualquer combate (vitória, derrota, fuga ou limite de ciclos, sem olhar `won`) e desconta 1 de `forCombats` em cada fechamento, removendo quando chega a zero. Em `entities/party/index.ts`, o combate solo (linha 3133) e o em grupo (linha 5714) chamam essa função. O único teste encontrado com as duas durações é de esquema (`effect-schemas.test.ts`). A validade do esquema não comprova consumo.

**Dúvida de semântica, sem escolha feita aqui.** O efeito é aplicado **dentro** de um combate. Pelo código, o fechamento desse mesmo combate já conta: `untilNextCombatEnd` sai nele e `forCombats` com `count: 2` fica com `remaining` 1 ao fim do combate em que foi usado, valendo só mais um combate. O README §13.4 diz «até o fim do próximo combate» e «durante os próximos N combates», o que pode ser lido como o combate seguinte ao da ativação. O README não define a leitura para um efeito aplicado já em combate. O backend deve dizer qual das duas leituras o código implementa de propósito; se for a do código, o texto gerado no modal precisa dizer «N combates, contando este».

**Evidência pedida ao backend.** Cenários de domínio em combate solo, no molde dos devlogs 172 a 178 do backend:

1. `untilNextCombatEnd`: depois de `useAbility`, status com a marca, `remaining` nulo e Ataque base + 2. O fim do turno próprio e do ciclo mantêm o status. A vitória o remove, e o Ataque volta à base. Fuga, derrota e limite de ciclos também o removem (confirmar).
2. `forCombats` com `count: 2`: depois de `useAbility`, `remaining` 2 e base + 2. No fim do combate atual (vitória e fuga), `remaining` 1 e o +2 continua valendo fora do combate (em `effectiveModifiers`) e no combate seguinte. No fim do segundo combate, o status sai e o Ataque volta à base.
3. O fim de um combate por derrota e por limite de ciclos desconta 1 de `forCombats`? (o código sugere que sim).
4. O backend deve confirmar que `members[].player.statuses` (com `remaining` de `forCombats` e nulo no outro) e `effectiveModifiers` continuam expondo o estado entre combates.

Até essa evidência e a resposta sobre a leitura chegarem, nenhuma das duas durações entra no modal. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend e implementação em 2026-12-07.** O devlog 179 do backend (commit `8b50450`, conferido aqui por leitura) acrescentou só testes: 10 no REQ-194 de `random-event.test.ts`, 121 de 121, sem mudar o código de produção nem o CONTRATO v1.67. `untilNextCombatEnd` sai em qualquer fim do combate do uso. `forCombats` 2 passa a `remaining` 1 no fim do combate do uso, vale fora dele e no seguinte, e sai no fim desse segundo combate. Decisão do autor: o combate do uso conta, e o texto diz «contando este». As duas entraram no modal e foram validadas na API real (devlog [268](268-t-192-duracoes-entre-combates-no-modificador.md)).

### Próximo recorte da T-192: durações por habilidade (2026-12-07)

O autor escolheu as durações por habilidade (README §13.4, «De habilidade»): `untilAbilityUsed` («até usar uma habilidade», com `element` opcional, «até usar uma habilidade do elemento X») e `forAbilitiesUsed` («durante as próximas N habilidades usadas», com `count`). O recorte usa a mesma habilidade dos devlogs 261 a 268: arma de alvo próprio em combate solo, efeito sem custo e sem gatilho, `modifierFlat` +2 em `attack` e marca `buff`. Ficam fora o combate em grupo e `whileAbilityActive` (habilidade contínua).

**Evidência no código do backend** (`8b50450`, inspeção somente leitura). Em `combat/abilities.ts`, `abilityEffectStatus` cria o status com marca para as duas, com `remaining` igual a `count` em `forAbilitiesUsed` e nulo em `untilAbilityUsed`. Em `player-status/index.ts`, `statusesAfterAbility(statuses, element)` remove `untilAbilityUsed` quando `element` é nulo ou igual ao da habilidade usada, e desconta 1 de `forAbilitiesUsed`, removendo ao chegar a zero. Em `entities/party/index.ts`, o combate solo (linha 3332) e a ação de Preparar (linha 3650) chamam essa função logo depois do pagamento e **antes** de aplicar os efeitos da própria habilidade. Por isso o status criado por um uso não é consumido por esse mesmo uso. O único teste encontrado com as duas durações é de esquema (`effect-schemas.test.ts`). A validade do esquema não comprova consumo.

**Pontos que o código não resolve.**

1. A mesma arma só usa a habilidade uma vez por turno de combate (README §17, uso padrão). O consumo exige um segundo uso: outra habilidade, ou a mesma no turno seguinte depois da recarga. Os cenários precisam dizer qual.
2. `untilAbilityUsed` com `element` diferente do da habilidade usada mantém o status. O código sustenta isso, sem teste.
3. `changeNextAbilityElement` remove o status em qualquer uso, fora do escopo, mas convive com a mesma função.
4. Em Preparar (fora de combate), `statusesAfterAbility` também consome. O status de combate não nasce fora do combate (`combatDuration` só vale no combate), então o caso depende de o status ter sobrado de um combate anterior. Não há prova.
5. Efeito de habilidade **contínua** troca a duração do efeito pela da habilidade (`abilityEffectDuration`). O recorte fica na forma não contínua.

**Evidência pedida ao backend.** Cenários de domínio em combate solo, no molde dos devlogs 172 a 179 do backend:

1. `untilAbilityUsed` sem elemento: depois de `useAbility`, status com a marca, `remaining` nulo e Ataque base + 2. O fim do turno próprio mantém o status. Um segundo uso de habilidade (outra habilidade, ou a mesma depois da recarga) o remove e o Ataque volta à base. A vitória antes do segundo uso também o remove (ou o mantém? confirmar o que `combatStatusesAfterEnd` faz).
2. `untilAbilityUsed` com `element: 'fire'`: o uso de habilidade sem elemento ou de outro elemento mantém o status; o uso de uma habilidade de Fogo o remove.
3. `forAbilitiesUsed` com `count: 2`: `remaining` 2 depois do uso que o cria; o primeiro uso seguinte deixa 1 e mantém o bônus; o segundo remove o status e devolve o Ataque à base. O uso que cria o status não o desconta.
4. Fim do combate (vitória, fuga, derrota, limite de ciclos) com cada duração ainda ativa: o status sai ou fica entre combates? `combatStatusesAfterEnd` não os cita pelo nome, e a decisão sobre `untilAttackMissed` e `untilDamageTaken` (README B.24) mostra que isso muda o texto do modal.
5. O backend deve confirmar que `members[].player.statuses` expõe o `remaining` de `forAbilitiesUsed` e `effectiveModifiers` o bônus.

Até essa evidência chegar, nenhuma das duas durações entra no modal. Esta revisão alterou somente este registro. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend em 2026-12-07.** O devlog 180 do backend, commit `78a8459` («test/prove ability use durations (t-192)», conferido aqui por leitura: só `random-event.test.ts` e o devlog), acrescentou 12 testes no REQ-194 de `random-event.test.ts`, 133 de 133, sem mudar o código de produção nem o CONTRATO v1.67. Para o segundo uso, a arma ganhou três habilidades sem efeito: sem elemento, de Água e de Fogo.

1. O `useAbility` que cria o status não o consome: `remaining` nulo (`untilAbilityUsed`) ou 2 (`forAbilitiesUsed` 2), Ataque base + 2. O fim do turno próprio mantém o status.
2. `untilAbilityUsed` sem elemento: outra habilidade no mesmo turno remove o status e o Ataque volta à base. A mesma habilidade no turno seguinte (recarga 0) consome o status antigo e cria um novo, com outro `statusId`.
3. `untilAbilityUsed` com `element: 'fire'`: os usos sem elemento e de Água mantêm o status; o de Fogo o remove.
4. `forAbilitiesUsed` 2: o primeiro uso seguinte deixa `remaining` 1 com o +2; o segundo remove o status.
5. Vitória, fuga, derrota e limite de ciclos mantêm as duas durações sem mudar `remaining`. O +2 vale fora do combate (`effectiveModifiers`) e no combate seguinte, até ser consumido. **Decisão do autor (2026-12-07): manter assim.** O README §13.4 não amarra essas durações ao combate (diferente da B.24), e o texto do modal não deve dizer que elas terminam com o combate.
6. `members[].player.statuses` expõe o `remaining` (2 → 1; nulo em `untilAbilityUsed`) e `effectiveModifiers` inclui o bônus fora do combate.

Sem teste e fora do recorte: o consumo em Preparar fora do combate e `changeNextAbilityElement`. **Liberadas para o modal:** `untilAbilityUsed` (com `element` opcional) e `forAbilitiesUsed` (com `count`), no mesmo formato de efeito do devlog 261. A próxima etapa é a autoria guiada com MSW e, em seguida, a validação na API real. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado aqui. Horas da sessão `null`.

**Implementação em 2026-12-07.** `untilAbilityUsed` (com elemento opcional) e `forAbilitiesUsed` entraram no modal, verificadas com MSW e validadas na API real (devlog [269](269-t-192-duracoes-por-habilidade-no-modificador.md)): o segundo uso de habilidade consome o status, o elemento diferente o mantém, e a vitória não o remove.

### Próximo recorte da T-192: durações de vez e de rodada (2026-12-07)

O autor escolheu as durações de vez e de rodada (README §13.4, «De vez» e «De rodada»): `untilEndOfTurn` («até o fim da sua vez»), `untilStartOfNextTurn` («até o início da sua próxima vez»), `forOwnTurns` («durante as próximas N vezes suas», com `turns`), `untilEndOfRound` («até o fim desta rodada») e `forRounds` («durante N rodadas», com `rounds`). O recorte usa a mesma habilidade dos devlogs 261 a 269: arma de alvo próprio em combate solo, efeito sem custo e sem gatilho, `modifierFlat` +2 em `attack` e marca `buff`. Ficam fora `untilEndOfNextPlayerTurn`, `untilStartOfNextRound`, o combate em grupo e o efeito fora de combate (Preparar).

**Evidência no código do backend** (`a9524ae`, inspeção somente leitura).

- **Criação.** Em `combat/abilities.ts`, `abilityEffectStatus` aceita as cinco durações por `isStatusDuration`, e não pelas durações de combate. Cria o status com marca e `remaining` igual a `turns` (`forOwnTurns`), `rounds` (`forRounds`) ou nulo. `COMBAT_DURATIONS` (`effect-rules`) aceita as cinco em efeito de habilidade de combate.
- **Fim do combate.** `combatStatusesAfterTurn` e `combatStatusesAfterEnd` (`player-status/index.ts`) não as citam e as mantêm (ramo `default`). O status sobrevive ao combate em que nasceu, em qualquer desfecho.
- **Fim da vez.** Em `entities/party/index.ts` (linha 7742), `endTurn` chama `statusAfterTurn` com `ownTurnEnded`, `ownTurnStarted` e `roundEnded`. `untilEndOfTurn` sai no fim da vez do dono, `untilStartOfNextTurn` no início da próxima vez dele e `untilEndOfRound` no fim da rodada. `forOwnTurns` desconta 1 no fim de cada vez do dono, e `forRounds` no fim de cada rodada.
- **Testes existentes.** `statuses.test.ts` (REQ-103) prova as transições com status semeados no jogador, inclusive em grupo. `activate.test.ts` cria `forOwnTurns` por efeito ativado. Nenhum teste cria essas durações por `useAbility` em combate.

**Pontos que o código não resolve.**

1. **A vez do uso conta.** Pelo código, `forOwnTurns` com `turns: 2` passa a `remaining` 1 no `endTurn` da própria vez em que foi usado, e vale só mais uma vez. O mesmo vale para `forRounds` e a rodada do uso. O README §13.4 diz «durante as próximas N vezes suas», o que pode ser lido como as vezes seguintes à do uso. É a mesma dúvida do devlog 268. Se o backend confirmar a leitura do código, a decisão do autor fica para quando a evidência chegar. Recomendação: «contando esta», como em `forCombats`.
2. **Em solo, três durações coincidem.** Cada `endTurn` solo encerra a vez, começa a próxima do mesmo jogador e fecha a rodada. Assim, `untilEndOfTurn`, `untilStartOfNextTurn` e `untilEndOfRound` saem no mesmo `endTurn`, e a validação real em solo não as distingue. A diferença entre elas está provada em grupo pelo REQ-103 com status semeados. O backend deve confirmar que em solo a rodada avança a cada `endTurn`.
3. **Derrota.** Não está claro se a derrota em combate (nocaute) mantém o status até o `endTurn` ou se o nocaute limpa os status por outra via.

**Evidência pedida ao backend.** Cenários de domínio em combate solo, no molde dos devlogs 172 a 180 do backend:

1. Para cada uma das cinco durações, depois de `useAbility` o status aparece com a marca e o `remaining` esperado (2 em `forOwnTurns` e `forRounds` com 2, nulo nas demais), e o Ataque efetivo fica em base + 2. O fim do turno de combate próprio e do ciclo mantém o status.
2. A vitória mantém as cinco durações, e o +2 aparece em `effectiveModifiers` fora do combate. Confirmar o mesmo para fuga, derrota e limite de ciclos.
3. `endTurn` depois do combate remove `untilEndOfTurn`, `untilStartOfNextTurn` e `untilEndOfRound` e devolve o Ataque à base. Em `forOwnTurns` 2 e `forRounds` 2, deixa `remaining` 1 com o +2 valendo na vez seguinte, e o segundo `endTurn` remove o status.
4. O backend deve dizer se a vez e a rodada do uso contam de propósito, e confirmar que em solo a rodada avança a cada `endTurn`.
5. Confirmar que `members[].player.statuses` expõe o `remaining` e que `effectiveModifiers` inclui o bônus entre o fim do combate e o `endTurn`.

Até essa evidência chegar, nenhuma das cinco durações entra no modal. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend em 2026-12-07.** O devlog 181 do backend, commit `524b159` («test/prove turn and round ability durations (t-192)», conferido aqui por leitura: só `random-event.test.ts` e o devlog), acrescentou 25 testes no REQ-194 de `random-event.test.ts`, 158 de 158, sem mudar o código de produção nem o CONTRATO v1.67.

1. `useAbility` cria o status com `remaining` 2 em `forOwnTurns` (`turns: 2`) e `forRounds` (`rounds: 2`) e nulo nas outras três, com Ataque base + 2. O fim do turno de combate e do ciclo mantêm o status.
2. Vitória, fuga e limite de ciclos mantêm as cinco durações. O +2 aparece em `effectiveModifiers` fora do combate, e `members[].player.statuses` expõe o `remaining` entre o fim do combate e o `endTurn`.
3. Em solo, cada `endTurn` avança a rodada (`turn.round` + 1). O `endTurn` depois do combate remove `untilEndOfTurn`, `untilStartOfNextTurn` e `untilEndOfRound` e devolve o Ataque à base. Em solo, a validação real não distingue essas três.
4. A vez e a rodada do uso contam: em `forOwnTurns` 2 e `forRounds` 2, o primeiro `endTurn` deixa `remaining` 1 com o +2, e o segundo remove o status. **Decisão do autor (2026-12-07): manter, e o texto do modal diz «contando esta»**, como em `forCombats`.
5. Derrota: o fim do combate não toca nessas durações, mas o nocaute solo encerra a vez e pula mais `soloKnockoutWaitRounds` rodadas (padrão 1, conferido em `game-config/defaults.ts`), avançando `turn.round` em 2 no próprio `endCombatTurn` da derrota. As cinco durações saem ali, inclusive `forOwnTurns` 2 e `forRounds` 2.

**Liberadas para o modal:** as cinco, no mesmo formato de efeito do devlog 261. A próxima etapa é a autoria guiada com MSW e, em seguida, a validação na API real. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado aqui. Horas da sessão `null`.

**Implementação em 2026-12-07.** As cinco durações de vez e de rodada entraram no modal, verificadas com MSW e validadas na API real (devlog [270](270-t-192-duracoes-de-vez-e-rodada-no-modificador.md)): o status sobrevive ao combate e sai no `endTurn`; `forOwnTurns` 2 e `forRounds` 2 contam a vez e a rodada do uso.

### Próximo recorte da T-192: durações de zona e de partida (2026-12-07)

O autor escolheu as durações de zona e de partida (README §13.4, «De zona» e «Infinita»): `untilLeaveZone` («até sair desta zona»), `infinite` (até que algo a desabilite) e `untilPartyEnd` (até o fim da partida). O recorte usa a mesma habilidade dos devlogs 261 a 270: arma de alvo próprio em combate solo, efeito sem custo e sem gatilho, `modifierFlat` +2 em `attack` e marca `buff`. Nenhuma das três tem quantidade. Ficam fora o combate em grupo e a remoção por efeito (`removeBuffs`).

**`whileInThisZone` fica fora.** Ela existe em `TPlayerStatus`, mas não está em `COMBAT_DURATIONS` (`catalog/enterprise/effect-rules/index.ts`, linha 783), e por isso o backend recusa essa duração em efeito de habilidade de combate. O modal não a oferece.

**Evidência no código do backend** (`59e4843`, inspeção somente leitura).

- **Criação.** As três estão em `COMBAT_DURATIONS` e em `isStatusDuration`, e `abilityEffectStatus` cria o status com marca e `remaining` nulo.
- **Combate e vez.** `combatStatusesAfterTurn`, `combatStatusesAfterEnd` e `statusAfterTurn` (`player-status/index.ts`) mantêm as três.
- **Movimentar.** Em `entities/party/index.ts`, `move` (linha 7443) remove `untilLeaveZone` e `whileInThisZone` do viajante e mantém `infinite` e `untilPartyEnd`.
- **Fim da partida.** `enterNextDimension` (linha 1899) remove `untilPartyEnd`, `untilLeaveZone` e `whileInThisZone` e mantém `infinite`.
- **Testes existentes.** `statuses.test.ts` (REQ-103, linha 122) prova o Movimentar com status semeados: `untilLeaveZone` sai, `infinite` e `untilPartyEnd` ficam. Nenhum teste cria essas durações por `useAbility` em combate.

**Pontos que o código não resolve.**

1. **Nocaute com renascimento em outra zona.** O nocaute (linha 7628) remove só `whileInThisZone` quando o jogador renasce em outra zona. `untilLeaveZone` continua, embora o jogador tenha saído da zona. O README §13.4 não diz se renascer conta como «sair desta zona». O backend deve dizer se isso é proposital. Se não for, é uma decisão do autor antes de liberar a opção.
2. **Outras saídas de zona.** Só `move` remove `untilLeaveZone`. O backend deve confirmar se há outro caminho que troca `player.zoneId` (montaria, viagem, evento) e o que acontece com o status nele.
3. **Validação real limitada.** `infinite` e `untilPartyEnd` não terminam numa partida de teste comum. A validação real mostra só que o status continua depois do combate, da vez e do Movimentar. O fim de `untilPartyEnd` (troca de dimensão) depende dos testes do backend.

**Evidência pedida ao backend.** Cenários de domínio em combate solo, no molde dos devlogs 172 a 181 do backend:

1. Para cada uma das três durações, depois de `useAbility` o status aparece com a marca e `remaining` nulo, e o Ataque efetivo fica em base + 2.
2. Vitória, fuga e limite de ciclos mantêm as três, com o +2 em `effectiveModifiers` fora do combate. Dois `endTurn` também as mantêm.
3. `move` para uma zona vizinha remove `untilLeaveZone` e devolve o Ataque à base, e mantém `infinite` e `untilPartyEnd`.
4. Derrota (nocaute solo): o que acontece com cada uma, com renascimento na mesma zona e em outra (ponto 1).
5. Entrada na próxima dimensão: remove `untilPartyEnd` e mantém `infinite`.
6. Confirmar que `members[].player.statuses` e `effectiveModifiers` expõem o status depois do combate e do Movimentar.

Até essa evidência chegar, nenhuma das três durações entra no modal. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend em 2026-12-07.** O devlog 182 do backend, commit `df09262` («test/prove zone and party ability durations (t-192)», conferido aqui por leitura: só `random-event.test.ts` e o devlog), acrescentou 21 testes no REQ-194 de `random-event.test.ts`, 179 de 179, sem mudar o código de produção nem o CONTRATO v1.67.

1. As três durações: `useAbility` cria o status com `remaining` nulo e Ataque base + 2. O fim do turno de combate, a vitória, a fuga, o limite de ciclos e dois `endTurn` mantêm as três, com o +2 em `effectiveModifiers` fora do combate e o status em `members[].player.statuses`.
2. `move` para a zona vizinha remove `untilLeaveZone` e devolve o Ataque à base. `infinite` e `untilPartyEnd` ficam.
3. `completeDimension` remove `untilLeaveZone` e `untilPartyEnd` e mantém `infinite`. O backend conferiu pelo status, porque o Pico da conclusão escala os modificadores.
4. A derrota solo com renascimento na mesma zona mantém as três.
5. O renascimento em outra zona mantém `untilLeaveZone`. **Não é proposital**: o filtro do renascimento veio da T-194 só para `whileInThisZone`. Depende de decisão do autor.
6. Só três caminhos trocam `player.zoneId`: `move` (inclui montaria), o renascimento do nocaute e a entrada na próxima dimensão.

**Liberadas para o modal:** `infinite` e `untilPartyEnd`, no mesmo formato de efeito do devlog 261. `untilLeaveZone` fica fora até a decisão sobre o renascimento. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado aqui. Horas da sessão `null`.

**Decisão do autor em 2026-12-07.** Renascer em outra zona conta como sair da zona (README B.25, devlog [271](271-t-192-renascer-em-outra-zona-sai-da-zona.md)). `untilLeaveZone` entra no modal depois de o backend ajustar o renascimento e provar o comportamento.

**Ajuste do backend em 2026-12-07.** O devlog 183 do backend aplicou a B.25: no nocaute com respawn em outra zona, o filtro de `entities/party/index.ts` (linha 7629) remove `whileInThisZone` e `untilLeaveZone`; `infinite` e `untilPartyEnd` ficam, e o respawn na mesma zona mantém as três. O teste do bloco «de zona e de partida» do REQ-194 foi atualizado (1237 testes do agregado, segundo o backend). O CONTRATO v1.67 não mudou. Conferido aqui por leitura do código e do README do backend, idêntico ao daqui; na conferência, a mudança ainda não estava commitada no backend. **Liberadas para o modal:** `untilLeaveZone`, `infinite` e `untilPartyEnd`.

### Próximo recorte da T-192: enquanto a fonte ou a habilidade estiver ativa (2026-12-07)

Restam fora do modal três durações de `COMBAT_DURATIONS` (`catalog/enterprise/effect-rules/index.ts`, linha 783): `whileSourceActive`, `whileAbilityActive` e `immediate`. **`immediate` fica fora**: um bônus marcado que dura zero não faz sentido no modificador temporário, e o README §13.6 exclui a Imediata dos status. Mesma habilidade dos devlogs 261 a 272: arma de alvo próprio em combate solo, efeito sem custo e sem gatilho, `modifierFlat` +2 em `attack`, marca `buff`.

**O que o README define.**

- «Enquanto a habilidade contínua X estiver ativa» é exemplo da categoria «De habilidade» do README §13.4. A forma Contínua (README 17.4) fica ativa por N turnos de combate, com no máximo uma contínua ativa por equipamento.
- «Enquanto a fonte estiver ativa» **não é uma duração do §13.4**. A expressão aparece só na linha «Passivo» do início do capítulo 13 (sem gatilho e sem custo; Apêndice B, P1 e R1): é o efeito passivo de uma carta que continua em jogo. A Passiva de 17.4 vale enquanto o equipamento estiver em uso, e a K3 diz que equipamento guardado não dá efeitos. Nada no README trata um *status* criado por habilidade que dure «enquanto a fonte estiver ativa».

**Evidência no código do backend** (`281d398`, inspeção somente leitura).

- **Criação.** `abilityEffectStatus` (`combat/abilities.ts`, linha 135) cria status só para as durações de combate listadas ali ou para as de `isStatusDuration` (`DURATIONS` de `activatable-effects/index.ts`, linha 64). `whileAbilityActive` está na primeira lista: o status nasce com a marca, `remaining` nulo e `duration.cardId` guardado como veio da carta. `whileSourceActive` não está em nenhuma das duas nem em `TPlayerStatus`: **nenhum status é criado**, e as ativações do efeito passam só por `applyActivations` (linha 100). Um `modifierFlat` com essa duração numa habilidade, portanto, não fica como status nem aparece em `statuses`.
- **`whileSourceActive` no backend** serve aos efeitos passivos da própria carta em uso (`isPassiveModifierEffect`, `effective-modifiers/index.ts`, linha 127; Pico protegido no nocaute, `entities/party/index.ts`, linha 7575; `forbidTrade` de zona). A «fonte» é a carta equipada (ou a zona), lida a cada cálculo, e por isso desequipar ou quebrar a arma já desliga o efeito passivo. Não há caminho que remova um status por desequipar, porque não há status.
- **`whileAbilityActive`.** O validador só exige que `cardId` seja uma carta do catálogo (`cardRefs`, linha 307). `combatActiveStatuses` (`combat/index.ts`, linha 1683) mantém o status enquanto houver um `abilityUsage` do mesmo ator com `sourceCardId === cardId` e `activeUntilCycle > cycle`. `activeUntilCycle` (linha 524) só existe na forma `continuous` (ciclo atual + `forOwnCombatTurns`/`forCombatCycles`, ou + 1); nas outras formas é nulo. O filtro roda na troca de turno (linha 1815 no solo; `entities/party/index.ts`, linha 5591, no grupo). Ou seja: o `cardId` é o **equipamento** que tem a habilidade contínua, não a habilidade; e a carta pode ser a própria arma ou outra.
- **Combate e vez.** `combatStatusesAfterTurn` mantém `whileAbilityActive` (o fim vem do filtro acima). `combatStatusesAfterEnd` a remove em vitória, fuga, limite de ciclos e derrota. `statusAfterTurn` a mantém, mas ela não sobrevive ao fim do combate.
- **Movimentar, nocaute, dimensão.** Sem tratamento próprio; irrelevantes, porque o status termina com o combate.
- **Testes existentes.** Nenhum teste de domínio cria `whileAbilityActive` ou `whileSourceActive` por `useAbility`; os do REQ-194 e do REQ-103 não cobrem as duas. Só `effect-schemas.test.ts` (forma) e os testes de efeito passivo.

**Pontos que o código não resolve.**

1. **`whileSourceActive` numa habilidade (bloqueia).** O backend aceita a duração na validação, mas não cria o status. Leituras:
   - (a) *Recusar na validação* (como já faz em `restrictPayment`, linhas 653 e 870). Vantagem: coerente com o README, que só usa «enquanto a fonte estiver ativa» para passivos; o modal não oferece. Desvantagem: o designer perde a opção de um bônus que dure enquanto a arma estiver em uso.
   - (b) *Criar o status e removê-lo quando a fonte deixa de estar em uso* (trocar em Preparar, quebrar, Pico abaixo do requisito, README 5.1). Vantagem: dá uso à opção. Desvantagem: regra nova sem base no README (pede decisão no Apêndice B) e vários caminhos de remoção novos no backend.
   - **Recomendação: (a).** Pergunta ao autor; até lá, fora do modal.
2. **`whileAbilityActive` com habilidade não contínua (não bloqueia, mas confunde).** Se a habilidade da própria arma não é Contínua, o status some na primeira troca de turno. Leituras: o modal oferece a opção só quando a habilidade editada é Contínua e o `cardId` é a própria carta (simples e fiel ao exemplo do README), ou deixa escolher qualquer carta com habilidade contínua (mais flexível, mas o designer pode apontar uma carta que o jogador não terá equipada, e o status morre logo). **Recomendação:** só a própria carta, e o backend confirma o comportamento.
3. **Ativa «por equipamento», não por habilidade.** Como o filtro compara `sourceCardId` com `cardId`, qualquer contínua ativa daquela carta segura o status. Com a regra de uma contínua por equipamento (README 17.4) isso equivale a «a habilidade X»; não bloqueia.
4. **Contínua com duração própria** (`ability.duration` herdada, linha 860). O backend deve confirmar a interação de um efeito `whileAbilityActive` dentro de uma contínua que já tem `forOwnCombatTurns`.

**Como seria o campo no modal (não implementado).** Para `whileAbilityActive`, se a recomendação do ponto 2 for aceita, não há campo: a opção «Enquanto esta habilidade contínua estiver ativa» só aparece quando a forma da habilidade é Contínua, e o `cardId` é a própria carta em edição. Na leitura flexível, uma lista «Carta da habilidade contínua» com as cartas de equipamento do catálogo que têm habilidade de forma Contínua, a carta em edição primeiro.

**Evidência pedida ao backend.** Cenários de domínio em combate solo, no molde dos devlogs 172 a 183 do backend, com a habilidade Contínua de alvo próprio da arma (`forOwnCombatTurns` 2) e um efeito `modifierFlat` +2 em `attack`, marca `buff`:

1. `whileAbilityActive` com `cardId` = a própria arma: depois de `useAbility`, o status aparece com a marca e `remaining` nulo, e o Ataque efetivo fica em base + 2.
2. O status continua enquanto a contínua está ativa e sai na troca de turno em que `activeUntilCycle` deixa de ser maior que o ciclo, com o Ataque de volta à base.
3. Vitória, fuga, limite de ciclos e derrota removem o status (`combatStatusesAfterEnd`), e `effectiveModifiers` fica na base fora do combate.
4. Habilidade **não** contínua com `whileAbilityActive` na própria arma: o status some na primeira troca de turno. Dizer se isso deve ser recusado na validação.
5. `cardId` de outra carta que o jogador não tem equipada: o que acontece (ponto 2) e se deve ser recusado.
6. `whileSourceActive` num efeito de habilidade: confirmar que nenhum status é criado e o que `applyActivations` faz com o `modifierFlat`. Dizer se a validação deve recusar (ponto 1, leitura a).
7. Confirmar que `members[].player.statuses` e `effectiveModifiers` expõem o status `whileAbilityActive` durante o combate.

Até essa evidência e a decisão do ponto 1 chegarem, nenhuma das duas durações entra no modal. Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado. Horas da sessão `null`.

**Evidência do backend em 2026-12-07.** O devlog 184 do backend, commit `0ecd787` («test/prove while ability and source active ability durations (t-192)», conferido aqui por leitura), acrescentou 6 testes no REQ-194 de `random-event.test.ts` (185 de 185), sem mudar o código de produção nem o CONTRATO v1.67.

1. **Achado.** Um efeito `whileAbilityActive` dentro da própria Contínua não fica com essa duração: `abilityEffectDuration` (`combat/abilities.ts`, linha 179) troca a duração do efeito pela da Contínua, que a integridade do catálogo exige. O status nasce com `forOwnCombatTurns`. O arranjo em que a duração vale é outro: a arma tem uma Contínua e uma segunda habilidade, **não contínua**, cujo efeito usa `whileAbilityActive` com `cardId` = a própria arma.
2. Nesse arranjo: status com a marca e `remaining` nulo, Ataque base + 2, exposto em `members[].player.statuses` e `effectiveModifiers`. O status continua enquanto a Contínua está ativa e sai na troca de turno em que ela acaba, com o combate aberto e o Ataque de volta à base.
3. Sem Contínua ativa da carta, ou com `cardId` de uma carta que o jogador não tem, o status sai na primeira troca de turno.
4. Vitória, fuga, limite de ciclos e derrota removem o status.
5. `whileSourceActive` num efeito de habilidade: nenhum status é criado e o Ataque não muda. A validação aceita essa duração, exceto em `restrictPayment`.
6. A validação de `whileAbilityActive` só exige que o `cardId` exista no catálogo.

**Consequência para o modal.** A leitura recomendada no ponto 2 («só quando a habilidade editada é Contínua») está errada: na Contínua a duração é ignorada. A forma provada é a inversa: a opção aparece quando a habilidade editada **não** é Contínua e a mesma carta tem uma habilidade Contínua, com `cardId` = a carta em edição, sem campo novo. `whileSourceActive` continua fora.

**Decisões pendentes do autor** (nada entra no modal antes delas):
- `whileSourceActive` em habilidade: recusar na validação do backend (recomendado) ou criar uma regra nova no Apêndice B.
- `whileAbilityActive`: só oferecer no modal o arranjo provado (recomendado), ou também fazer o backend recusar os demais casos na validação.

Esta revisão alterou somente este registro e o índice. Nenhum teste ou cenário de API foi executado aqui. Horas da sessão `null`.

**Decisões do autor em 2026-12-07.**
- `whileSourceActive` em efeito de habilidade: **o backend recusa na validação** (`CONTENT_INVALID` no caminho da duração), como já faz em `restrictPayment`. O modal não oferece a opção. Muda o que a validação aceita: o backend registra a recusa (aditivo do contrato, com caminho e mensagem) e a prova.
- `whileAbilityActive`: **só o modal filtra**. A opção «Enquanto esta habilidade contínua estiver ativa» aparece quando a habilidade em edição não é Contínua e a mesma carta tem uma habilidade Contínua, com `cardId` = a carta em edição. O backend não muda. Fica liberada para o modal no arranjo provado pelo devlog 184 do backend.

**Implementação em 2026-12-07.** O [devlog 274](274-t-192-enquanto-a-habilidade-continua-estiver-ativa.md) registra `whileAbilityActive` no modal (opção condicional, verificada com MSW). Falta a validação real. Horas da sessão `null`.

**Validação real em 2026-12-07.** O devlog 274 registra três combates na API real (contrato 1.71). Neles, o status `whileAbilityActive` sai quando a Contínua acaba, na primeira troca de turno quando não há Contínua e na vitória. Um achado ficou registrado: o editor não cria a Contínua sozinho, porque falta o campo de duração.

**Duração da Contínua no editor em 2026-12-07.** O [devlog 276](276-t-192-duracao-da-continua-no-editor.md) fecha o achado do 274: o editor cria a Contínua com «Por N turnos seus» ou «Por N ciclos de combate». Seguem abertas: outros modificadores condicionais em passivas, a edição geral de durações embutidas fora do modificador temporário, os custos manuais e as demais famílias de gatilhos.
