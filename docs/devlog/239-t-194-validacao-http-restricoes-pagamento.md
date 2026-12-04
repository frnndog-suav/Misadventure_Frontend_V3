# 239 — Validação HTTP das restrições de pagamento

- **Data** 2026-12-04
- **Horas da sessão** `null`
- **Referências** REQ-195, T-194, CONTRATO v1.62, complemento FEAT-11 / FEAT-37, devlog 170 do backend.

A cópia integral de `docs/CONTRATO.md` foi sincronizada. O SHA-256 das duas cópias é `38E24628F45BF76FF9B3167F4B1225ADF46BBAFF780CB31D1363FACC68F15D5E`. O GET /health de localhost:3333 retornou `contractVersion: "1.62"`.

As requisições HTTP foram enviadas diretamente à API real, sem MSW. As coleções e partidas temporárias foram removidas pelas rotas públicas com HTTP 204. O catálogo e a exportação preservaram as ativações criadas pelo Laboratório. A integração pela interface do frontend continua pendente.

| Cenário da tabela do contrato | Resultado observado |
| --- | --- |
| 1. Força pura e carta mista de Sanidade + Força | Pendente. Faltou montar o requisito com ambas as cópias. |
| 2. União de ouro, Vigor, Sanidade e Destreza | A projeção por HTTP reuniu os quatro bloqueios após aplicar dois efeitos. As três tentativas de pagamento continuam pendentes. |
| 3. Sorteio e descarte integral | O sorteio com cinco candidatas permitidas em sete removeu uma carta elegível. A tentativa de descarte integral por Preparar retornou 409 `notActivatableYet`, com snapshot idêntico. Falta reproduzir em contexto executável que cobre descarte integral. |
| 4. Saída bloqueada por PA, com 3 e 0 PA | Passou na superfície HTTP. O destino ficou em `moveTargets` e `move` saiu de `availableActions`. As recusas foram 409 `ACTION_NOT_ALLOWED`, com `paymentRestricted`, `costKinds: ['actionPoints']`, `attributes: []` a 3 PA, e `noActionPoints` a 0 PA. Os GETs antes e depois foram idênticos, incluindo `savedAt`. O RNG interno ficou fora da verificação. |
| 5. Saída sem PA com bloqueio de PA ativo | Pendente. O efeito de teleporte tentado por Preparar retornou 409 `notActivatableYet`. Falta uma saída sem PA habilitada no ambiente. |
| 6. Escolhas de Preparar nos índices 0 e 2 | Pendente. Faltaram o efeito e as mãos com duas e uma cópia da carta mista de Força + Destreza. |
| 7. Sorteio impagável por filtro ou por falta de cartas | Variante HTTP exercitada com sete cartas e seis permitidas. A projeção omitiu o efeito e o POST devolveu 409 `paymentRestricted` com `costKinds: []` e `attributes: ['sanity']`. Ao exigir oito cartas de uma mão de sete, devolveu 409 `paymentInvalid`. Os snapshots permaneceram idênticos. A variante exata de duas cópias, o RNG e o ledger continuam pendentes. |
| 8. Classificação de descarte e pagamento por símbolos | Pendente. Faltou evento ou missão com os dois requisitos e os bloqueios isolados. |
| 9. Reabertura e expiração de Sanidade na saída | O GET após aplicar os efeitos manteve ambos os bloqueios. Após a saída por movimento de 1 PA, o GET mostrou o bloqueio local de Sanidade expirado e os bloqueios permanentes preservados. A elegibilidade da carta mista antes e depois continua pendente. |

A T-194 e a validação do aditivo seguem abertas. Para repetir os casos pendentes, disponibilizar saves descartáveis ou um roteiro para montar os estados exatos da tabela via API pública, com uma saída gratuita executável e um contexto com descarte integral pagável sem a restrição.

## Retomada com os saves do backend

- **Data** 2026-12-04
- **Horas da sessão** `null`
- **Ambiente** API real em `http://localhost:3333`, `/health` confirmou CONTRATO v1.62. Chromium com Vite em `http://localhost:5173` e `VITE_USE_MOCKS=false`. Instâncias Vite de validação encerradas e portas conferidas ao final.

Os 16 saves do devlog 170 foram abertos no Chromium. Nos 13 com uma restrição ativa, `POST /session` retornou 200, mas o schema do frontend rejeitou `restrictPayment` em `members[0].player.statuses[].activation[].kind`. O esperado era abrir a sessão e mostrar as opções projetadas. O observado foi “Servidor indisponível. Tente novamente.” Os três controles sem esse status abriram. As intenções dos saves bloqueados pela interface foram verificadas por HTTP direto.

| Cenário | Resultado da retomada |
| --- | --- |
| 1. Símbolos | GET listou apenas `t194-h2` (Força pura). A mista `t194-h1` recebeu 409 com GET intacto. A Força pura pagou com 200 e constou no recibo. O esperado para a primeira recusa era `paymentRestricted` com `attributes: [sanity]`. A primeira coleta guardou o status e o GET, mas perdeu o detalhe dentro de `error.details`. Ao repetir depois do pagamento, a API retornou `requirementPaid`, coerente com o novo estado. O detalhe original ficou sem confirmação nesta retomada. |
| 2. União | Os três saves projetaram Ouro, Vigor, Sanidade e Destreza. Mentor recusou com 409 `payGold`. Combate projetou fuga indisponível por `paymentRestricted` e recusou com 409 `spendVigor`. A carta mista `t194-h3` recebeu 409 com `sanity` e `dexterity`. As três recusas foram `paymentRestricted`. |
| 3. Descarte integral e sorteio | Os dois saves de evento começaram com o mesmo evento e as mesmas duas cópias. Com bloqueio, `whole.payable` era falso e o POST sem `payment` recebeu 409 `paymentRestricted` com `sanity`. No controle, o botão “Pagar requisito” enviou o POST sem `payment`, recebeu 200, encerrou o evento e registrou `t194-h1` e `t194-h2` no recibo de `lastRandomEvent`. O sorteio permitido gastou as duas Forças puras e deixou a mista `t194-h2`. |
| 4. Saída bloqueada por PA | Resultado HTTP da primeira etapa preservado. A tabela de retomada não incluía os saves de 3 e 0 PA usados anteriormente. O bloqueio de abertura de sessão por `restrictPayment` foi observado também no save de respawn, que começou com bloqueio de PA. |
| 5. Saída sem PA | A ativação do consumível `t194-payment.respawn` enviou o membro de `base.elderoak-grove` para `base.harbor-town` no próprio 200. Nocaute na rodada 1, respawn na 3, com 3 PA na resposta. O bloqueio local de PA expirou e `payGold` permaneceu. |
| 6. Escolhas em Preparar | Com uma cópia, efeito ausente na API e na ficha. Com duas, a API trouxe as escolhas 0 e 2 com instruções e candidatas próprias. A ficha deveria apresentar essas escolhas por custo. Mostrou uma instrução agregada e duas caixas de seleção no mesmo grupo. Selecionar as duas enviou dois IDs iguais, recebeu 200, descartou duas cópias e atualizou a mão para zero. |
| 7. Sorteio impagável e parte aceita | Com uma Força, efeito ausente e 409 `paymentInvalid`. Com duas antes do filtro e uma após, efeito ausente e 409 `paymentRestricted` com `sanity`. A segunda parte do evento recebeu 409 `paymentRestricted` com `sanity`, com o recibo da primeira parte preservado. |
| 8. Classificação | Bloquear `attributes` tornou apenas `symbols` impagável. Bloquear `discardFromHand` tornou apenas `discard` impagável. As opções bloqueadas receberam 409 e a opção livre recebeu 200 em cada save. Os detalhes `paymentRestricted` com o tipo correspondente foram conferidos na cópia restante após cada pagamento. |
| 9. Reabertura e expiração | Após reabrir a sessão, a API ainda excluía a mista. Desistir, mover para `base.dwarven-deeps`, iniciar e revelar retornaram quatro 200. O mesmo evento voltou a listar as duas cópias para `symbols`. Sanidade expirou e Ouro permaneceu bloqueado. |

Os GETs ao redor das recusas iniciais foram idênticos, incluindo `savedAt`. A comprovação do RNG e do ledger internos vem da inspeção do backend no devlog 170. As ações aceitas avançaram os saves descartáveis correspondentes.

Arquivo desta etapa: este devlog. A T-194 segue aberta e o aditivo permanece em `implementado (BE)`. A próxima etapa no frontend é consumir `restrictPayment` na sessão e apresentar `handPayment.choices` por custo. Para revalidar, usar saves restaurados e verificar como caso de borda que uma única cópia elegível para os dois custos continua sem oferecer ativação.

## Correções no frontend

- **Data** 2026-12-04
- **Horas da sessão** `null`
- **Referências** T-194, REQ-195 e CONTRATO v1.62, complemento FEAT-11 / FEAT-37.

`src/api/effects.ts` passou a aceitar `restrictPayment` no schema compartilhado de ativações e a preservar as escolhas de mão recebidas. Em `src/features/party/EffectsPanel.tsx`, Preparar exibe uma instrução e as candidatas da API para cada custo. Cada cópia só pode ser selecionada em um custo. O envio segue a ordem de `costIndex` e preserva IDs repetidos quando representam cópias distintas. Respostas antigas sem `choices` continuam usando a seleção agregada.

Os testes de regressão em `src/api/parties.test.tsx` e `src/features/party/EffectsPanel.test.tsx` foram escritos primeiro. Os três casos falharam pelo discriminador ausente e pela falta dos grupos por custo. Após a correção, os 367 testes das quatro suítes afetadas passaram (efeitos, API de partidas, painel de efeitos e sessão). Typecheck, ESLint e Prettier dos arquivos afetados e `git diff --check` passaram.

**Revalidação pendente.** No Chromium, abrir os saves restaurados do devlog 170 com MSW desligado e API v1.62. Conferir a abertura dos 13 saves com restrição ativa, a exibição dos status e as opções disponíveis conforme os cenários do aditivo. Em Preparar, o save com duas cópias deve exibir os custos 0 e 2 com suas instruções e candidatas, impedir o uso da mesma cópia nos dois custos e aceitar o pagamento com dois IDs iguais de cópias distintas. No save com uma única cópia, a ativação deve continuar ausente. A T-194 segue aberta e o aditivo permanece em `implementado (BE)` até a revalidação com a API real.

## Revalidação dos saves restaurados

- **Data** 2026-12-04
- **Horas da sessão** `null`
- **Ambiente** Chromium, Vite em `http://localhost:5173`, `VITE_USE_MOCKS=false`, API real em `http://localhost:3333` com CONTRATO v1.62 confirmado em `/health`.
- **Abertura** 16 de 16 saves do devlog 170 abriram pela interface, incluindo os 13 com `restrictPayment` ativo.

| Cenário | Resultado observado |
| --- | --- |
| 1. Símbolos | Apenas Força pura apareceu. A mista recebeu 409 `paymentRestricted` com `sanity`. A Força pura pagou pela interface com 200. |
| 2. Mentor, combate e dois atributos | Os três saves projetaram Ouro, Vigor, Sanidade e Destreza. A opção de treino ficou indisponível, a fuga exibiu `paymentRestricted` e o evento omitiu o pagamento. Os POSTs diretos retornaram 409 `paymentRestricted`, respectivamente com `payGold`, `spendVigor` e `sanity` + `dexterity`. |
| 3. Descarte integral e sorteio | Com bloqueio, a interface omitiu o pagamento integral e a API retornou 409 com `sanity`. O controle pagou pela interface com 200 sem campo `payment` e o recibo registrou `t194-h1` e `t194-h2`. O sorteio por Preparar gastou duas Forças puras e preservou a mista. |
| 4. Saída bloqueada por PA | Evidência HTTP da primeira etapa. Com 3 PA, `paymentRestricted` com `actionPoints`. Com 0 PA, `noActionPoints`. Os saves desses dois casos estavam fora da tabela de reentrega. |
| 5. Saída sem PA | Ativar `respawn` pela ficha retornou 200 em Vila do Porto. O bloqueio local de PA expirou e `payGold` permaneceu. |
| 6. Preparar | Com uma cópia, a ativação ficou ausente. Com duas, a projeção trouxe os índices 0 e 2, e a ficha mostrou “Escolha 1 carta de Força.” e “Escolha 1 carta de Destreza.” com as candidatas em grupos separados. Selecionar uma cópia em Destreza a desabilitou em Força. A ativação exigiu uma cópia por grupo, enviou dois `base.valor-and-guile`, recebeu 200 e deixou a mão vazia. O teste de componente com IDs distintos confirmou a ordem 0 → 2 ao selecionar primeiro o custo 2. |
| 7. Sorteio impagável e parte aceita | Preparar omitiu as duas ativações. Os POSTs diretos devolveram 409 `paymentInvalid` quando já faltava uma cópia e 409 `paymentRestricted` com `sanity` quando o filtro retirou a segunda candidata. No evento em partes, a interface mostrou o recibo anterior e omitiu a próxima cobrança. A recusa veio com `sanity` e o GET preservou o recibo. |
| 8. Classificação | As duas restrições ocultaram apenas seu requisito. Os POSTs bloqueados receberam 409 `paymentRestricted` com `attributes` ou `discardFromHand` em `costKinds`. O requisito livre aceitou `t194-h1` pela interface com 200 em cada save. |
| 9. Reabertura e expiração | A mista ficou fora da lista após abrir a sessão. Desistir, mover para Profundezas Anãs, iniciar e revelar pela interface retornaram 200. A mista voltou à lista, Sanidade expirou e Ouro permaneceu bloqueado. |

As recusas desta rodada preservaram os GETs integrais, incluindo `savedAt`. O RNG interno está coberto pelo devlog 170 do backend. As ações aceitas avançaram oito saves descartáveis. As instâncias de Vite usadas na rodada foram encerradas e a porta 5173 foi liberada. Os 41 testes de sessão e painel de efeitos nas duas suítes focadas passaram.

Arquivo alterado nesta rodada: este devlog. Os 16 cenários de reentrega passaram. A autoria de restrições no Editor, prevista no REQ-195, ficou fora da rodada de saves e segue pendente na T-194.

## Autoria no Editor

- **Data** 2026-12-04
- **Horas da sessão** `null`
- **Ambiente** Chromium em `http://localhost:5173`, Vite com `VITE_USE_MOCKS=false`, API real em `http://localhost:3333`, versão 1.62 confirmada em `/health`.

O Editor oferece a ativação Restringir pagamentos com seleção múltipla de custos e atributos. O formulário guiado exige pelo menos um filtro. A duração “Enquanto estiver nesta zona” explica quando o bloqueio termina. O formulário de efeitos oferece a duração para a própria zona sem gatilho ou custo e para item, equipamento e montaria com ativação por custo. Os desfechos guiados de evento também oferecem a ativação e a duração.

| Cenário | Resultado observado |
| --- | --- |
| Criação | Zona sem custo nem gatilho salva pelo Editor com HTTP 201. A API devolveu `whileInThisZone`, Ouro e PA em `costKinds` e Sanidade em `attributes`. Com ambas as listas vazias, Aplicar ficou desabilitado. |
| Edição e reabertura | A reabertura exibiu as seleções e a duração. Remover Ouro e selecionar Destreza retornou HTTP 200. A nova reabertura exibiu Destreza marcada e Ouro desmarcado. |
| Catálogo e exportação | A publicação por HTTP retornou 200. O catálogo e o JSON baixado pelo Editor preservaram PA, Sanidade, Destreza e a duração. |
| Prévia de cartas válidas | A API aceitou a zona com ambos os filtros, a zona só com custos, a zona só com atributos e a montaria com custo executável. |
| Prévia de listas inválidas | As duas listas vazias apontaram `activation.0`. A ausência ou duplicação apontou `costKinds` ou `attributes`. Valores desconhecidos apontaram o índice inválido da lista correspondente. |
| Prévia de efeitos incompatíveis | Zona obrigatória com custo apontou `cost`. Zona com gatilho incompatível apontou `trigger`. Montaria sem custo apontou `cost`. Duração imediata ou vinculada à origem foi recusada em `duration` tanto para zona quanto para montaria. |
| Prévia de coleções | Aceitou a cópia do export válido e recusou a cópia com duração imediata, com caminho `collections.1.cards.0.card.effects.0.duration`. O Editor exibiu os caminhos retornados. As prévias ficaram sem gravação. |

A coleção descartável foi removida com HTTP 204, e o Vite da rodada foi encerrado. A T-194 está validada no frontend. O retorno deste registro e do CONTRATO v1.62, seção Autoria do complemento FEAT-11 / FEAT-37, segue para o backend para fechar a situação do aditivo.

Arquivos da etapa: `src/api/effects.ts`, `src/api/effects.test.ts`, `src/lab/editor/CardForm.tsx`, `src/lab/editor/CardForm.test.tsx`, `src/lab/editor/ruleControls.tsx`, `src/lab/editor/eventRuleControls.tsx`, `tests/e2e/editor/card-rules.spec.ts`, SPEC-FRONTEND e índice do devlog. Os testes escritos primeiro acusaram ausência dos controles e dos caminhos de lista em erros de duplicação.

Passaram 574 testes em sete suítes de API, Editor e sessão, três testes de navegador com MSW, typecheck, ESLint e Prettier dos arquivos de código alterados e `git diff --check`. As portas 5173 e 5184 ficaram liberadas.
