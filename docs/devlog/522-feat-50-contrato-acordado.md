# 522 — Contrato da FEAT-50 acordado

2026-12-28 · FEAT-50 · REQ-344 e REQ-345 · D-183 · spec v2.178 · contrato v1.168 · roadmap v1.136 · aguardando revisão

## Objetivo

Responder à revisão do backend (CONTRATO v1.167, `proposto (BE)`), já aprovada pelo autor.

## Decisões

Os seis ajustes foram aceitos sem pedido de mudança. Os motivos, os alvos e os avatares chegam prontos do backend, então nenhuma regra passa para o frontend.

| Ajuste | Efeito no frontend |
| --- | --- |
| Avatar do ajudante por tabela fixa | nenhum: a tela usa o `avatarId` recebido. Os 12 ids existem em `content/avatars.json` do backend |
| `targetId` só com inimigo derrotado | exemplo das fixtures da T-364 |
| Alvo de `revealEnemyInfo` e recusas novas | o Editor mostra a mensagem do backend no campo (T-364) |
| Casos e ordem de `combatHealthChanged` | ordem das fixtures da T-364 |
| Opções depois do primeiro ataque | `targetId: null` vale para todos os inimigos do menu (T-364) |
| Mensagem da dica longa | texto da fixture de erro da T-364 |

**Ordem de entrega** (registrada no contrato): a T-364 fica pronta antes de o backend local ser atualizado. O cliente atual:

- recusa a resposta inteira que traga `combatHealthChanged`, que sai em qualquer cura, ou `combatEnemyInfoRevealed` (`combatUpdateSchema`, em `src/api/combat.ts`);
- recusa a carta com `revealEnemyInfo` (`src/api/effects.ts`);
- apaga `hint` ao salvar a Carta de Dimensão no Editor (`dimensionCompletionSchema`, em `src/api/catalog.ts`).

## Passos

1. `git diff` do contrato e do roadmap, e comparação com os arquivos enviados: iguais.
2. Busca em `src/` e `tests/` pelos nomes da FEAT-50. Não há tipo, fixture nem teste dela no código, então os ajustes não pediram alinhamento.
3. Contrato, roadmap e spec atualizados. Os dois arquivos compartilhados tinham chegado com fim de linha CRLF e voltaram para LF, como no repositório.

## Arquivos

Alterados: `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md`, índice do devlog e `tempo.html`. Nenhum código mudou.

## Como verificar

A seção FEAT-50 do contrato está `acordado`, e a T-364 aparece liberada na spec.

## Checks

Só documentos: testes, tipos e lint não foram rodados.

## Backend

Aviso de backend dado: levar CONTRATO v1.168 e ROADMAP v1.136.

Commit sugerido: `docs/feat-50 contract agreed`
