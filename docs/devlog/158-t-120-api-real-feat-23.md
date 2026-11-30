# 158 — Validação da FEAT-23 com API real

- **Data** 2026-11-29 · **Horas** `null`
- **Status** T-120 concluída · FEAT-23 `validado` · REQ-120 a REQ-124
- **Revisões** FE `78e2cf9` com alterações locais da T-119 · BE `293acae` informado para a instância, com roteiro registrado em `1dd3c41`

Chromium em `http://localhost:5173`, com `VITE_API_URL=http://localhost:3336` e `VITE_USE_MOCKS=false`. Foram usadas as cópias integrais do CONTRATO v1.25 e do ROADMAP v1.15 no backend e os saves reservados do devlog BE 130. `GET /health` retornou HTTP 200 com `contractVersion: "1.13"`.

| Save | Evidência e resultado |
| --- | --- |
| `15023f4b-de36-4415-85b7-67db8ab85c3e` | A tela abriu com zero PA, mas omitiu **Negociar**. A API expõe `negotiate` em `members[].player.availableActions` e o FE consulta `party.availableActions`. Por HTTP direto, oferta de 2 ouro aceita (10/10 → 8/12) e pedido de devolução recusado (8/12), ambos HTTP 200 síncronos com resultado explícito, zero PA e `pendingTrade: null`. |
| `ba26fb79-c0d6-4869-ada1-7f175f0e7576` | Oferta de uma moeda por B na r3, idêntica após reabrir, com prazo nulo. **Aceitar** retornou 200 na r5, A1 com A e B, `tradeResolved` antes de `turnEnded`, vez de Lia retomada e aceite exibido. |
| `8629d489-9a9c-40c8-955e-4b8fba2eb41a` | **Recusar** retornou 200 na r5. Lia conservou B e A1 conservou A. A apresentação exibiu a recusa. |
| `b9250080-df15-4a97-aae4-05a7fec7e2b4` | Primeira abertura HTTP 200 na r3 com `tradeOpened` (`3-1`) antes de `tradeResolved` (`3-2`). A1 com A e B e A2 com 11 ouro. Ordem conferida no lote HTTP. |
| `1f7491bd-77e5-444a-bc63-d9743733b1c8` | A sessão recebeu HTTP 200, mas a tela exibiu “Servidor indisponível”. `tradeOptions.initiator.items[0].equipmentState.enchantments[0]` omitiu o `active` booleano de `AppliedEnchantment`. A troca direta retornou 200. Lia recebeu o escudo e A1 recebeu 1 ouro, a espada com refino 4, Fio de Brasa, duas marcas de reparo, quebra e `active: false` no inventário final. Força entrou na pasta da montaria. |
| `3e496998-8227-45a9-bd14-a24e4da7c101` | Oferta na r3 idêntica ao reabrir, com refino 4, Fio de Brasa e dois reparos. `pendingTrade.offered.items[0].equipmentState.enchantments[0]` também omitiu `active`. O frontend exibiu “Servidor indisponível” e a oferta ficou pendente. |

O caso `inventoryFull` do roteiro exige um save novo com inventários cheios e sem saída que libere vaga. O roteiro não fornece ID para esse caso. A T-120 segue aberta, também com a matriz ampliada da spec pendente. Não houve alteração em código ou nos documentos compartilhados nesta etapa.

## Retomada com a projeção corrigida

- **Data** 2026-11-29 · **Horas** `null`
- **Ambiente** Chromium no Vite em `http://localhost:5173`, `VITE_USE_MOCKS=false`, `VITE_API_URL=http://localhost:3336`. Revisão de código BE informada `9070187`, seguida no checkout local pelo commit de documentação `50c14f7`. CONTRATO v1.25 §FEAT-23 e ROADMAP v1.15 consultados no BE. Health 200 com `contractVersion: "1.13"`.

| Save | Resultado da retomada |
| --- | --- |
| `28aac63d-0f37-4f19-bbb8-3b2981248ae3` | A tela mostrou a espada quebrada +4, dois reparos e Fio de Brasa desligado. Na r2, o lote de 1 ouro, espada e Força pelo escudo recebeu 200 com `accepted`, exibido na tela. Ambos os inventários tinham 1/1. Na r3, Lia tinha escudo e 9 ouro, A1 tinha espada com o mesmo estado e 11 ouro, e a pasta da montaria de A1 tinha Força. |
| `33e2c39d-c1b0-4c50-a611-2180e15bcdd8` | A oferta somente da espada recebeu 409 `ACTION_NOT_ALLOWED`, `reason: tradeOfferUnavailable`, `cause: inventoryFull`, `memberId: 3f704dfc-a94d-4e1d-a3b9-edb255eecd18` (A1). A UI indicou falta de espaço em A1. GET antes e depois confirmou membros integralmente iguais e revisão r2 preservada. |
| `438dfea7-55c1-41e3-a7f8-a43eee212000` | Dois POSTs de sessão com chaves distintas retornaram 200 na r3 com `pendingTrade` idêntico. A oferta exibiu espada da montaria +4, Fio de Brasa ativo e dois reparos. Aceitar e Recusar estavam habilitados nas duas aberturas. A oferta ficou pendente. |
| `15023f4b-de36-4415-85b7-67db8ab85c3e` | Na r4, o retorno da sessão confirmou zero PA e `negotiate` no jogador anfitrião. Negociar apareceu habilitado. Foi reaproveitado o save já usado nos POSTs de aceite e recusa da primeira validação. |

A abertura exibiu “Servidor indisponível. Tente novamente.” nas quatro campanhas, mesmo com as sessões operáveis. O catálogo retorna HTTP 200 para `fixture.old-mine` com `effects[0].activation[0] = { kind: 'forbidTrade' }`. O schema de zona rejeita esse discriminador. A seção FEAT-23 do CONTRATO v1.25 descreve a proibição, mas não define esse formato no catálogo. A mesma seção cita `Party.availableActions`, enquanto a API projeta `negotiate` em `members[].player.availableActions`.

Alterados `src/features/party/PartySession.tsx` e `src/features/party/TradeOffer.test.tsx`. A leitura de Negociar na abertura e na atualização de opções usa as ações do jogador anfitrião. A regressão REQ-120 falhou por ausência do botão antes do ajuste e passou depois. As suítes TradeOffer e trade somaram 36 testes aprovados. Typecheck e git diff --check passaram. T-120 segue em validação pela divergência de catálogo, revisão contratual e cenários restantes da matriz ampliada.

## Sincronização da errata contratual

- **Data** 2026-11-29 · **Horas** `null`
- **Arquivos** `docs/CONTRATO.md` v1.26 e `docs/ROADMAP.md` v1.16, copiados integralmente do backend. A igualdade das cópias foi confirmada por SHA-256.
- **Acordo** A seção FEAT-23 documenta `{ "kind": "forbidTrade" }` em `effects[].activation[]` das cartas de zona e `negotiate` em `members[].player.availableActions` do membro elegível. `tradeOptions` e `pendingTrade` ficam na raiz de `Party`.
- **Verificação** `git diff --check`. Etapa documental, sem execução de testes.
- **Pendências** A T-120 segue em validação até os saves abrirem sem erro de catálogo e os cenários restantes da matriz passarem com a API real.

## Correção do schema do catálogo

- **Data** 2026-11-29 · **Horas** `null`
- **Revisões** FE `7193f8b` com a correção local · BE `9070187` informado na retomada anterior. A instância consultada retornou HTTP 200 em `/health` com `contractVersion: "1.13"`.
- **Alterações** `src/api/effects.ts` aceita `{ kind: 'forbidTrade' }` na ativação de um efeito de zona conforme o CONTRATO v1.26. A regressão REQ-120 em `src/api/catalog.test.tsx` reproduz a resposta de `fixture.old-mine` e verifica que a consulta preserva o efeito.
- **Verificações** A regressão falhou antes da correção porque a consulta ficou sem dados. Após o ajuste, passaram os 144 testes das seis suítes de catálogo, efeitos, negociação e edição, além do typecheck, do Prettier nos dois arquivos TypeScript e do `git diff --check`.

No Chromium, com o Vite em `http://localhost:5173`, a API real em `http://localhost:3336` e MSW desligado, reabri os quatro saves da retomada anterior. Em cada abertura, o POST de sessão e o GET de `fixture.old-mine` retornaram HTTP 200. A tela mostrou Mina Velha sem a mensagem de indisponibilidade.

| Save | Evidência em tela |
| --- | --- |
| `28aac63d-0f37-4f19-bbb8-3b2981248ae3` | Seção da vez e ação Negociar renderizadas. |
| `33e2c39d-c1b0-4c50-a611-2180e15bcdd8` | Seção da vez e ação Negociar renderizadas. |
| `438dfea7-55c1-41e3-a7f8-a43eee212000` | Zona atual Mina Velha e oferta pendente exibida com Aceitar e Recusar. Nenhuma resposta à oferta foi enviada. |
| `15023f4b-de36-4415-85b7-67db8ab85c3e` | Seção da vez e ação Negociar renderizadas. |

A abertura dos quatro saves está confirmada. T-120 e FEAT-23 seguem em validação pelos cenários restantes da matriz da spec, incluindo recibos reenviados, revalidação do aceite e recuperação após interrupção controlada.

## Revalidação e recuperação após interrupção

- **Data** 2026-11-29 · **Horas** `null`
- **Ambiente** API real em `http://127.0.0.1:3391`, chamadas HTTP diretas sem MSW. FE `3a12370` · BE `d35425c` informado, com alteração local no roteiro de preparação · CONTRATO v1.26.

| Save | Resultado HTTP |
| --- | --- |
| `6ebf4f5e-352d-4484-87c7-3cb0ae3747de` | Aceite 409 `ACTION_NOT_ALLOWED`, com `tradeOfferUnavailable`, `assetUnavailable` e membro `f14bad38-f091-443b-ae15-b59e84e2c97e`. Os GETs antes e depois tiveram corpo idêntico, com a oferta pendente, bens preservados, r3 e 0 PA. |
| `ac1b2ab9-e734-4648-86d7-988c2f74761e` | Controle sem corte. Aceite 200 com `accepted`, seguido de reenvio com recibo integral idêntico. |
| `9cd00d83-abdc-4bf4-a217-d8dfda439420` | Corte no primeiro aceite, tentativa com chave concorrente durante a interrupção e retomada pela chave e corpo originais. A campanha terminou na r5. |
| `dafd2309-7bd5-4ac5-97be-9d47e26940d6` | Corte 500. Chave concorrente recebeu 409 `ACTION_ADVANCE_PENDING`. Nova sessão 200, seguida de aceite com a chave original 200, reenvio integral idêntico e 409 `ACTION_NOT_ALLOWED` com `staleTrade` na concorrente. O recibo trouxe `tradeResolved` antes de `turnEnded`. |

O controle e as duas retomadas foram conferidos por GET na r5, com 3 PA, saldos Lia/A1/A2 de 11/9/10 e o fragmento B exclusivamente com A1, em uma cópia. A evidência de RNG vem da conferência de banco informada pelo backend, que confirmou RNG preservado na revalidação e `[0,0,0,10]` no controle e nas retomadas. A saída do roteiro HTTP foi truncada no percurso pela chave original. Esta execução também não produziu evidência de tela. O fechamento da matriz completa da spec segue pendente de conciliação com as evidências dos demais casos.

## Retomada pela chave original e decisão sobre o recibo

- **Data** 2026-11-29 · **Horas** `null`
- **Ambiente** API real em `http://127.0.0.1:3391`, chamadas HTTP diretas sem MSW. FE `3a12370` · CONTRATO v1.26. Save `794f24ee-a677-4698-8cff-a6633b2831fd` na r3, oferta `3dbfbc5a-472c-4c61-8fe0-fc4ddd91e2a7`.

| # | Chamada | Resultado |
| --- | --- | --- |
| 1 | Aceite com a chave original e `X-T91-Cut-After-Ai-Turns: 0` | 500 `INTERNAL_ERROR` |
| 2 | Mesmo aceite com chave concorrente | 409 `ACTION_ADVANCE_PENDING` |
| 3 | Retomada com a chave original, sem corte | 200, `tradeResult.outcome: accepted`, `pendingTrade: null`, `tradeResolved` antes de `turnEnded` |
| 4 | Reenvio com a chave original | 200, mesmo JSON do item 3 |
| 5 | Chave concorrente após a conclusão | 409 `ACTION_NOT_ALLOWED`, `staleTrade` |
| 6 | GET | 200 na r5, 3 PA, ouro 11/9/10, uma cópia de `fixture.trade-b` (com `fixture.trade-a`) no segundo membro |
| 7 | Chave original com `accept: false` | 409 `ACTION_IDEMPOTENCY_CONFLICT` |
| 8 | `cancelTrade` com o ID consumido | 409 `ACTION_NOT_ALLOWED`, `staleTrade` |

Os GETs antes e depois dos itens 7 e 8 tiveram corpo idêntico. Os recibos 3 e 4 têm o mesmo tamanho e diferem só na ordem das chaves. Com as chaves ordenadas, são iguais. O backend decidiu que comparar o recibo integralmente significa comparar o mesmo JSON, não os mesmos bytes. A ordem das chaves não tem significado (RFC 8259), e o contrato já diz que ela não é garantida. O cenário passa, o backend não muda e o contrato segue na v1.26.

**Matriz.** Ficam aprovados com API real Humano → IA com 0 PA, IA → humano e retomada, Concorrência e recuperação, e a parte de `staleTrade` do Cancelamento. IA → IA tem evidência só do aceite. Seguem sem evidência a recusa entre IAs, as projeções em combate, escolha pendente, vez da IA, zona proibitiva e sem alvo, o save legado e o recibo histórico, a capacidade bilateral com `purseFull` e pasta extra, as restrições de corpo inválido, revisão antiga, zona proibida e alvo inelegível, e o cancelamento pelo convidado (`choicePending`). Todos exigem saves preparados no backend. T-120 e FEAT-23 seguem em validação.

## Matriz restante com os saves do backend

- **Data** 2026-11-29 · **Horas** `null`
- **Ambiente** API real em `http://127.0.0.1:3391`, chamadas HTTP diretas sem MSW, CONTRATO v1.26, semente informada `[0,0,0,10]`. FE `3a12370`. Corpos guardados no scratchpad da sessão (`run4/`).

| Cenário | Save | Resultado |
| --- | --- | --- |
| Recusa IA → IA | `422265a8-…` | Sessão 200 na r3 com `turnStarted`, `tradeOpened`, `tradeResolved` (`declined`, convidado A2) e `turnEnded`. A moeda ficou com A1, ouro 10/10/10. O reenvio da chave de sessão devolveu o mesmo JSON. **Passou.** |
| Projeções | `05d5ca1f-…`, `05739fe3-…`, `b8ac9edc-…`, `e1d7d4f6-…`, `b6003349-…` | GET com `tradeOptions: null` e sem `negotiate` em combate, oferta pendente (`respondToTrade`), vez da IA, zona proibitiva e sem alvo. **Passou.** |
| Save legado | `6e4d6a0f-…` | `pendingTrade: null`, `tradeOptions` calculado e `negotiate` disponível. **Passou.** |
| Recibo histórico | `e1836646-…` | Reenvio 200 sem as chaves `tradeOptions` e `pendingTrade`, com `tradeResult.outcome: accepted`. GET igual antes e depois. **Passou.** |
| Espaço exato | `61804631-…` | Sem o escudo: 409 `tradeOfferUnavailable`, `inventoryFull`, membro A1, estado igual. Com o escudo: 200 `accepted`. A1 recebeu a espada +4 quebrada, com 2 reparos e Fio de Brasa (`active: false`), e a Força entrou na pasta da montaria. Ouro 9/11/10. **Passou.** |
| Pasta extra | `9f61d61e-…` | 200 com `outcome: declined`. A pasta de A1 (capacidade 1) seguiu com 1 Força e a pasta da montaria vazia. O esperado era aceite. **Falhou.** |
| Bolsa no limite | `0462d8ec-…` | 200 `accepted`, ouro 9/12/10. **Passou.** |
| Bolsa acima | `28e490d5-…` | 409 `tradeOfferUnavailable`, `purseFull`, membro A1, estado igual. **Passou.** |
| Restrições | `75e6449b-…`, `e853a5cc-…`, `7bf8014d-…`, `79061aae-…` | Oferta vazia 400 `ACTION_INVALID` (`field: null`, `invalidBody`). Revisão antiga 409 `staleTradeRevision`. Zona 409 `zoneActionUnavailable`. Alvo 409 `tradeTargetUnavailable`. Estado igual em todas. **Passou.** |
| Cancelamento pelo convidado | `ce1400e0-…` | 409 `choicePending`, oferta pendente preservada, estado igual. **Passou.** |

A recusa no save da pasta extra impede o fechamento. Pelo contrato, a IA decide pela heurística do README II.7. Uma carta sem contrapartida foi recusada, e o roteiro esperava aceite. A diferença parece estar na heurística do backend ou no preparo do save. A oferta foi consumida, então o save precisa ser preparado de novo. T-120 e FEAT-23 seguem em validação.

## Pasta extra refeita e fechamento

- **Data** 2026-11-29 · **Horas** `null`
- **Ambiente** API real em `http://127.0.0.1:3391`, MSW desligado, CONTRATO v1.26, semente `[0,0,0,10]`. Save `62c2a522-ca18-4bbb-af64-ea95bc15e815`.

O backend confirmou que a recusa no save `9f61d61e-…` estava correta pela REQ-194, porque uma carta dada sem contrapartida não traz ganho à IA. O erro estava no roteiro. No save novo, a sessão retornou 200 e o GET trouxe a r2. A pasta de A1 estava cheia (capacidade 1, uma Força) e a pasta extra da montaria vazia. O `negotiate` de 1 ouro e uma Força para A1 retornou 200 na r3, com `tradeResult.outcome: accepted` e `pendingTrade: null`. A pasta principal de A1 seguiu com uma Força, a pasta extra recebeu `fixture.strength-basic` com 1 cópia e o ouro ficou 9/11/10. **Passou.**

Com isso, todos os cenários aplicáveis da matriz passaram contra a API real. O cancelamento pelo iniciador fica só no domínio do backend, como prevê o contrato. A T-120 foi marcada como concluída. A FEAT-23 passou a `validado` no CONTRATO v1.27 e no ROADMAP v1.17. Esta etapa não alterou código. A verificação foi feita com `git diff --check`.
