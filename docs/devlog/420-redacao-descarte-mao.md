# Redação de efeitos que recuperam atributos

2026-12-20 · FEAT-11 · REQ-53, REQ-55 e REQ-223 · horas: null

## Orientação aprovada para todas as coleções e cartas futuras

Quando o efeito manda pegar cartas da pilha de descarte de atributos para a mão, use “pegue” no lugar de “leve”. Preserve a quantidade, a concordância, as condições e a inicial maiúscula do atributo para manter a ajuda do glossário.

Exemplo aprovado para Migalha de Sorte (`123-123-123.migalha-de-sorte`):

> Usar: pegue 1 carta de Sorte da pilha de descarte de atributos para sua mão.

## Plano de revisão

1. No backend, localizar a origem dos textos e inventariar rascunhos e publicadas de todas as coleções. Conferir a operação e o texto juntos. A variante candidata é `searchAttribute` com `source: 'discardPile'` (CONTRATO v1.116, FEAT-11). Confirmar com a carta de referência e separar casos ambíguos para revisão.
2. Corrigir só o verbo nas instruções correspondentes e registrar a orientação na fonte usada para criar conteúdo futuro. Preservar IDs, situação, regras, demais frases e textos narrativos. Conferir que repetir a correção não produz novas alterações.
3. Comparar antes e depois por coleção. Devolver IDs, totais e exceções. Na prévia do editor com dados reais, conferir a frase aprovada e a ajuda de Sorte após reabrir a carta. Como controle, uma busca no deck deve permanecer intacta.

## Situação

O editor permite editar `Effect.text` e a face exibe o valor recebido. A busca local não encontrou a carta em `src`. Sem mudança de comportamento, contrato ou regra do jogo.

## Validação com dados reais (2026-12-20)

Backend corrigido (devlog BE 249, contrato v1.116 inalterado). Só duas cartas usavam `searchAttribute` com `source: 'discardPile'`, ambas rascunhos de `123-123-123`. Verificado com MSW desligado (`VITE_USE_MOCKS=false`, `VITE_API_URL=http://localhost:3333`, app em `:5173`, a única origem liberada no CORS do backend):

| Carta                                    | `GET /lab/content/cards/<id>` (`effects[0].text`) | Editor: lista de efeitos e prévia | Tooltip do atributo |
| ---------------------------------------- | ------------------------------------------------- | --------------------------------- | ------------------- |
| `123-123-123.migalha-de-sorte`           | “Usar: pegue 1 carta de Sorte …”                  | frase nova nas duas               | Sorte ✔             |
| `123-123-123.semente-de-segunda-folha`   | “Usar: pegue 1 carta de Sabedoria …”              | frase nova nas duas               | Sabedoria ✔         |

Nenhuma ocorrência de “leve” nas duas telas. Nenhuma mudança de código no frontend.

Commit sugerido: `docs/feat-11 validate recovery effect wording against real backend`
