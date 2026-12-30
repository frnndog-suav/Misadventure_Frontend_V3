# 593 — FEAT-57 — Busca no descarte na API real

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.241 · CONTRATO 1.192 · Horas `null`

## Ambiente

API local em http://localhost:3333, health 1.191. Vite em http://localhost:5173 com `VITE_USE_MOCKS=false` e `VITE_API_URL=http://localhost:3333`. Chromium via Playwright, 1600 × 900, service workers bloqueados. Campanha "FEAT-59 Migalha de Sorte", id `f03aa5af-3e21-4268-af28-acb40efac149`. Há outro save com o mesmo nome, que não foi usado.

## Resultado

| Passo | Observado |
|---|---|
| Início | Descarte [Força, Sorte, Destreza], mão 7, 2 Migalhas. |
| Usar uma Migalha pelo inventário | 200. Carrossel [Força, Destreza], aberto na Destreza. Mão 8, com Sorte no fim e as sete cópias anteriores com os mesmos IDs. 1 Migalha, 3 pontos de ação e deck com 50, como antes. |
| Sem Sorte no descarte | `activatableEffects: []`. O item fica sem ação na tela. |
| Enviar assim mesmo, direto e pela tela | 409 `ACTION_NOT_ALLOWED` com `attributeNotInDiscard`. O GET inteiro ficou igual, inclusive a revisão. |
| Encerrar e reabrir a sessão pela tela | Mão, descarte e inventário iguais. |
| Cenário 3, num grupo temporário apagado ao fim | Recuperar com `shuffleDiscard` deixou a lista vazia e a contagem em 0. |

Para enviar a recusa pela tela, a oferta antiga foi devolvida só na leitura do estado. O envio e a resposta foram reais.

## Limites

- O caso de mão com limite ativo não foi reproduzido aqui.
- A recusa aparece só com a mensagem do backend, "Esta ação não é permitida agora.". O texto "Nenhuma carta do atributo pedido no descarte." existe em `src/features/party/PartySession.tsx`, mas a ativação de efeitos não passa por ele. Fora do cenário e sem correção nesta etapa.
- FEAT-59, cenário 5, continua pendente. Laudo em Branco e Golpe de Sondagem ainda são rascunho na API.

## Commit sugerido

`docs/validate discard search against real api (feat-57)`
