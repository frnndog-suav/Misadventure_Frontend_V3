# 259 — Autoria guiada da Defesa por contagem de inimigos vivos

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlog 245, devlog 056 do backend e CONTRATO v1.67 §2.16.
- **Horas da sessão** `null`.

No modal de habilidades de inimigo, `ruleControls.tsx` oferece **Adicionar Defesa por contagem de inimigos vivos** em passivas de alvo próprio disponíveis em combate. A ação acrescenta ao fim da lista um efeito sem custo, com `whileEnemyCount` igual a um, `modifierFlat` de +4 em Defesa, duração imediata e marca nula. O bônus é editável e o seletor existente permite alterar o operador e a contagem. A ajuda explica que o próprio inimigo entra na contagem enquanto estiver vivo.

O REQ-119 do backend em `random-event.test.ts` comprova a execução no domínio. Um alvo neutro de 30 PV termina com 21 PV após o ataque de Água em área quando a passiva está ativa e com 19 PV no controle sem o efeito. O executor conta os inimigos vivos e recalcula os modificadores após derrotas.

**Verificação.** A regressão em `CardForm.test.tsx` falhou primeiro pela ausência da ação. Depois, confirmou os filtros por forma, alvo e momento de uso, os valores iniciais, o PUT e a reabertura via novo GET com MSW, preservando um efeito importado com duas ativações. Passaram 236 testes nas quatro suítes afetadas, a checagem de tipos, o ESLint direcionado, o Prettier e `git diff --check`. Em `card-rules.spec.ts`, os três cenários REQ-194 passaram no Chromium com MSW. O novo cenário percorreu a ação com Tab e Enter, ajustou a Defesa com a seta e reabriu o modal.

**Validação real pendente.** No Chromium, com MSW desligado, gravar e reabrir na API real uma carta de combate de teste com a passiva criada pelo modal. Conferir no GET a Defesa de +4, o operador `eq`, a contagem 1, o custo vazio e a preservação de um efeito legado. Reproduzir o ataque de Água do REQ-119 contra o alvo neutro, esperando 21 PV com a passiva e 19 PV no controle sem ela. Como caso de borda, começar com dois inimigos vivos e conferir que a Defesa só passa a valer ao restar um. A cobertura mais ampla da T-192 segue aberta.

## Salvamento e reabertura na API real

Em 2026-12-05, o `GET /health` de `http://localhost:3333` retornou HTTP 200 com contrato 1.66. No Chromium com MSW desligado e service workers bloqueados, a carta `t192-defense-mxamiv37.defesa` foi editada pelo modal, salva por PUT (200), fechada e reaberta em nova página com novo GET (200). O modal e o GET concordaram em +4 de Defesa, operador `eq` e contagem 1. O GET confirmou custo vazio, duração imediata, marca nula e preservação integral do efeito legado de reação a Fogo, com cura de 2 PV e recuperação de 1 Vigor.

O único campo divergente do payload pedido foi `text`. O botão gerou «Aumenta a Defesa conforme a quantidade de inimigos vivos.» e a expectativa era «Defesa +4 enquanto houver exatamente um inimigo vivo.». A resposta manteve a frase gerada pelo Editor.

A arma e as três variantes de combate foram publicadas na coleção de teste `t192-defense-mxamiv37`, com os sufixos `.arma`, `.defesa`, `.controle` e `.dois`. A configuração da API retornou `areaDamagePercent: 50`. O ambiente cria saves novos na dimensão publicada de menor ordem, `base.old-coast`, que já tem a menor ordem permitida (1). A ordem é única e a criação de save não expõe seleção de dimensão. Os três combates aguardam uma instância isolada cujo catálogo inicial permita configurar o deck de teste. Nenhum save de combate foi criado nesta rodada. O Vite foi encerrado e a porta 5173 foi liberada. Horas da sessão `null`.

## Validação no Chromium com a API isolada

Em 2026-12-05, o `GET /health` de `http://localhost:3334` retornou 200 com contrato 1.66. Com MSW desligado e service workers bloqueados, a carta publicada `.defesa` foi preparada com apenas o efeito legado, recebeu novamente o efeito pelo botão do modal e foi salva por PUT (200). A reabertura em nova página fez GET (200), manteve a carta publicada e mostrou Defesa 4, comparação igual e contagem 1. O GET confirmou os demais campos estruturados e o efeito legado íntegro, com cura e recuperação de Vigor. A frase genérica de `text` registrada na validação anterior repetiu-se.

Cada combate usou um save solo novo na Vila do Porto, com uma única cópia da variante no deck urbano e a arma publicada equipada em Preparar após doação do laboratório. Ataque efetivo 6, Perfuração 0 e dano em Área de 50% foram conferidos. A primeira rodada de testes usou Pico inicial 10 e produziu 20 PV com a passiva, 18 PV no controle e 18/0 PV no primeiro golpe contra os dois inimigos. O cálculo aplica Pico ao ataque que inclui o poder da habilidade. O teste de domínio usa Pico 0. O reteste usou Pico inicial 1, o mínimo aceito pelo laboratório, e reproduziu as quantidades esperadas.

| Variante | Save | Resultado confirmado pela projeção, GET e tela |
| --- | --- | --- |
| Alvo único com passiva | `a9b49996-3f4f-47f9-b8f7-96c4dac6f05b` | Defesa efetiva 4, dano 9, alvo em 21/30 PV. |
| Controle sem o efeito de Defesa | `50733d04-5525-4771-9719-c03e4da763c6` | Defesa efetiva 0, dano 11, alvo em 19/30 PV. |
| Dois inimigos | `ab501ff0-bb06-449a-ae1a-6e8536426a56` | Primeira onda causa 11 a cada alvo, deixando 19/30 e 1/12 PV. O golpe direcionado deixa só o auxiliar em 0 PV e a Defesa efetiva do sobrevivente passa de 0 para 4. A segunda onda causa 9 e deixa o sobrevivente em 10/30 PV. |

O relatório registrou somente o dano das habilidades, sem disparo de vantagem elemental. Os PV coincidiram entre as respostas das ações, os GETs e a tela. O recorte funcional de combate está validado. A divergência literal no texto do Editor fica registrada. O Pico inicial e o deck urbano foram restaurados. A API isolada e o PostgreSQL permaneceram em execução. O Vite foi encerrado. Horas da sessão `null`.

## Correção do texto da autoria guiada

Em 2026-12-05, `src/lab/editor/ruleControls.tsx` passou a gravar «Defesa +4 enquanto houver exatamente um inimigo vivo.» ao adicionar a passiva. O texto gerado é recalculado quando o bônus, a comparação ou a contagem muda. O editor reconhece o texto gerado pela correspondência com os valores anteriores do efeito, o que permite continuar a edição após a reabertura e preservar descrições legadas.

A regressão REQ-194 em `src/lab/editor/CardForm.test.tsx` falhou inicialmente por ausência da frase. Com a correção, verificou com MSW o PUT inicial e o PUT após alterar o bônus para +5, o operador para `gte` e a contagem para 2. O novo GET reabriu o modal com «Defesa +5 enquanto houver pelo menos 2 inimigos vivos.». Os dois PUTs preservaram integralmente o efeito legado com duas ativações. Passaram os 138 testes de `CardForm.test.tsx`, a checagem de tipos e o ESLint direcionado.

No Chromium com MSW desligado e service workers bloqueados, a API isolada em `http://localhost:3334` recebeu um PUT (200) da carta de teste publicada `t192-defense-mxamiv37.defesa` com a frase inicial exata e o efeito legado de Fogo integral. O efeito de Defesa com a frase genérica foi substituído na carta de teste pelo efeito criado no modal. O corpo do PUT, sua resposta e o GET (200) em uma nova página concordaram, e o modal reaberto mostrou a mesma frase. A carta continuou publicada. O Vite foi encerrado e a porta 5173 foi liberada. A cobertura mais ampla da T-192 segue aberta. Horas da sessão `null`.
