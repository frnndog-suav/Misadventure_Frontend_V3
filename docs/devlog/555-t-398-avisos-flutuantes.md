# 555 — T-398 — Avisos da partida mais curtos e com flutuação suave

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.211 · Item 11 da revisão de voz · Tarefa aberta

O autor achou longo o tempo dos avisos no topo da partida e brusca a animação. Pediu algo suave, como um balão que surge, flutua e some em fade. Os [critérios da T-398](../SPEC-FRONTEND.md#critérios-da-t-398) registram o acordo.

## Decisões aprovadas pelo autor

- Vale para todos os avisos da partida. Os do laboratório ficam como estão.
- Aviso comum: de 5 para 3,5 segundos. Com detalhes ou de atenção: de 9 para 6 segundos.
- Flutuação contínua de poucos pixels enquanto o aviso está visível. Rejeitada: flutuar só na entrada.

## Achados na leitura do código

- Os prazos estão em `src/ui/toast/toastDuration.ts`. As animações, em `toast.css`, deslizam em 250 ms na entrada e na saída.
- `ToastStack.tsx` espera o fim das animações do elemento para remover o aviso. Uma animação infinita precisa parar na saída, senão o aviso não é removido.
- A [T-389](547-t-389-avisos.md) mandava preservar os prazos e as animações atuais. O critério dela agora aceita os valores da T-398.

## Backend

Nenhuma dependência.

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem implementação, testes ou validações automatizadas.

## Commit sugerido

`docs/t-398 plan shorter floating match toasts`
