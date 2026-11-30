# 158 — Validação da FEAT-23 com API real

- **Data** 2026-11-29 · **Horas** `null`
- **Status** T-120 em validação · REQ-120 a REQ-124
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
