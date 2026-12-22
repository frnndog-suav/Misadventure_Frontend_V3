# 450 — T-315 — Aditivo da mão validado no backend real

2026-12-22 · REQ-297 · D-163 · validado

## Objetivo

Rodar contra o backend real (`http://localhost:3333`, T-217, CONTRATO v1.131) os cenários do aditivo FEAT-11 "Efeitos ativáveis das cartas da mão".

## Resultado por cenário

| # | Campanha | Esperado | Recebido | |
| --- | --- | --- | --- | --- |
| 1 | so-mao | lista `[spark, hand, null]` e `prepare`; ativar → 200, ouro 5, Vigor 19, mão vazia, descarte +1, lista vazia | igual | passou |
| 2 | mao-e-inventario | poção (`inventory`) antes de spark (`hand`) | igual (não ativado) | passou |
| 3 | duas-copias-spark | uma entrada; ativar → sai 1 cópia, a outra fica na mão e na lista | igual | passou |
| 4 | corrente-uma | lista vazia, sem `prepare`; forçar → 409 `paymentInvalid` com `cardId` | igual | passou |
| 5 | corrente-duas | entrada com `handPayment` (com `choices`); ativar com `handCards: [chain]` → 200, ouro 5, mão vazia, descarte +2 | igual | passou |
| 6 | basica | lista vazia | igual | passou |
| 7 | gatilho | lista vazia, sem `prepare`; forçar → 409 `notActivatable` | igual | passou |

O `partySchema` de `src/api/parties.ts` aceitou os 7 estados reais.

## Como verificar

Scripts temporários (fora do repositório): `fetch` em `GET /parties/:id` e `POST /parties/:id/actions` com `{ type: 'prepare', operation: 'activate', cardId, effectIndex: 0, payment? }`, e um Vitest avulso que passa cada estado pelo `partySchema`. As campanhas são de uso único; para repetir, o backend roda de novo `test/prepare-feat-11-hand.cjs`.

## Arquivos

`docs/CONTRATO.md` v1.132 (seção `validado`, histórico), `docs/ROADMAP.md` v1.95.

## Backend

Nada pendente: o contrato e o roadmap novos voltam ao backend só como cópia.

Commit sugerido: `docs/t-315 hand activatable effects validated against backend`
