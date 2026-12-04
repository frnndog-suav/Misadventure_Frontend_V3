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
