# 248 — Durações de desfecho na API real

- **Data** 2026-12-04 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlog 245 e aditivo de durações de desfecho do CONTRATO.
- **Horas da sessão** `null`.

A API local retornou HTTP 200 em `GET /health`, com `contractVersion: "1.66"`. O laboratório respondeu e a criação e exclusão de um save descartável retornaram 201 e 204. O Editor foi aberto no Chromium com MSW desligado e service workers bloqueados. As consultas ao laboratório saíram do navegador para a API real.

| Cenário | Resultado |
| --- | --- |
| Editor de combate | Vitória e derrota exibiram campos de passos em JSON, sem seletor de duração. |
| Editor de item | O seletor de duração do modal exibiu e permitiu selecionar `untilEventPhaseEnd` e `untilEventEnd`. |
| Criação e edição | Quatro combinações em cada rota. HTTP 400 `CONTENT_INVALID`, com `goodOutcome.steps.0.effect.duration` para vitória e `badOutcome.steps.0.effect.duration` para derrota em `error.details.fields[].path`. As criações recusadas ficaram ausentes e o GET do rascunho usado na edição devolveu o mesmo conteúdo após cada recusa. |
| Importação avulsa | Quatro HTTP 400 `CONTENT_INVALID` com os mesmos caminhos precedidos por `cards.1.card.`. Nenhuma coleção avulsa foi criada. |
| Lote de cartas | Prévia e gravação retornaram HTTP 200. Nas posições 1 e 2, `rejected` com `CONTENT_INVALID` e `cards.1.goodOutcome.steps.0.effect.duration` e `cards.2.goodOutcome.steps.0.effect.duration`. Nas posições 3 e 4, `cards.3.badOutcome.steps.0.effect.duration` e `cards.4.badOutcome.steps.0.effect.duration`. Caminhos em `items[].error.fields[].path`. A posição 0 ficou ausente após `accepted` na prévia e tornou-se consultável após `imported` na gravação. |
| Lote de coleções | Mesma sequência de códigos e estados. Caminhos em `items[].error.fields[].path` com prefixos `collections.1.cards.1.card.` a `collections.4.cards.1.card.`, seguidos do caminho de vitória nas duas primeiras e do de derrota nas duas últimas. As coleções recusadas ficaram inteiramente ausentes, embora cada uma contivesse também uma carta válida. A coleção válida apareceu somente após `imported`. |
| Evento aleatório | A criação retornou HTTP 201 e a publicação HTTP 200. O payload publicado preservou, em ambos os desfechos, dois passos marcados com as durações antes de `grantReward`. |

Publicar os quatro rascunhos legados continua pendente. A listagem do laboratório não apresentou rascunhos com as durações proibidas e as rotas testadas recusam sua criação. A execução de êxito e revés também continua pendente. O save novo iniciou em `base.old-coast`, e a dimensão descartável com ordem de lançamento 0 foi recusada em `cards.25.card.releaseOrder`. A ordem 1 já pertence à dimensão base. Para concluir, usar dois saves descartáveis com o mesmo evento preparado para revelar e o inventário cheio. Em cada save, esperar dois status na pausa, com `untilEventPhaseEnd` vinculado a `success` ou `setback`; resolver a recompensa e conferir a remoção de ambos no GET.

Coleções e save criados para a validação foram excluídos. O registro e seu índice foram atualizados. A T-192 permanece aberta.

## Reteste com as fixtures preparadas

O `GET /health` voltou a informar `1.66`. As requisições foram feitas diretamente à API real, sem MSW. As fixtures fornecidas foram usadas nos dois cenários que estavam pendentes.

| Rascunho | Resposta de publicação | Caminho em `error.details.fields[].path` |
| --- | --- | --- |
| `t192-durations.vitoria-fim-fase` | HTTP 400 `CONTENT_INVALID` | `goodOutcome.steps.0.effect.duration` |
| `t192-durations.vitoria-fim-evento` | HTTP 400 `CONTENT_INVALID` | `goodOutcome.steps.0.effect.duration` |
| `t192-durations.derrota-fim-fase` | HTTP 400 `CONTENT_INVALID` | `badOutcome.steps.0.effect.duration` |
| `t192-durations.derrota-fim-evento` | HTTP 400 `CONTENT_INVALID` | `badOutcome.steps.0.effect.duration` |

Nos quatro casos, os GETs antes e depois retornaram HTTP 200 com o mesmo payload e `status: draft`.

| Save | Pausa com inventário 1/1 e `base.red-potion` pendente | Após deixar a recompensa |
| --- | --- | --- |
| Êxito · `fa4f608c-d5d1-419a-935c-2262eb5ee629` | Dois buffs de `t192-durations.fonte`, com `untilEventPhaseEnd` vinculado a `success` e `untilEventEnd` presente. | Encontro nulo, recompensas pendentes e status vazios. Resolução `success`, causa `requirementsMet`. |
| Revés · `5a01f86c-159b-4ca2-8680-43cf90f2db55` | Dois buffs da mesma carta, com `untilEventPhaseEnd` vinculado a `setback` e `untilEventEnd` presente. | Encontro nulo, recompensas pendentes e status vazios. Resolução `setback`, causa `gaveUp`. |

Sem divergências nos cenários do aditivo de durações. Os saves fornecidos ficaram gravados após o encerramento dos encontros. Backend e PostgreSQL permaneceram em execução. Validação do aditivo concluída. A auditoria mais ampla da T-192 segue no devlog 245.
