# 547 — T-389 — Avisos duplicados ou intermitentes

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.204 · REQ-348 · Tarefa aberta

O autor observou avisos simultâneos repetidos ou uma piscada, sem sequência conhecida. Investigação local a partir de `4732463`. Preservar o visual e as animações da T-373 (devlog 533).

## Caminho dos avisos

- Em `PartySession.tsx`, o status principal usa uma chave composta pelos tempos de envio da ação, abertura e encerramento, estados da ação e encerramento, atualização da negociação e versão do rascunho. Mercado, ferreiro e entrega usam prefixos próprios com essa chave. A entrega depende da mudança do conteúdo serializado, do envio atual e do fim da reprodução.
- Após a apresentação, `helperEvents.ts` agrupa eventos por membro. Cada resumo usa o primeiro ID de evento do lote e o ID do membro. A apresentação substitui a árvore que contém a pilha. A volta monta outra pilha. Não foi observado envio da mesma chave pelos dois canais na partida.
- `ToastStack.tsx` mantém o principal e os dois últimos extras após filtrar as dez expirações mais recentes, sem fila persistente. Cada aviso usa temporizador local com saldo recalculado na limpeza. Foco ou ponteiro pausa a contagem. Avisos persistentes não expiram automaticamente. Fechar ou esgotar o tempo inicia a saída e aguarda as animações antes de registrar a chave. A memória de expiração é local à montagem.

## Evidências locais

Vitest passou em 11 de 11 casos. Seis testes existentes de `ToastStack` e cinco sondagens temporárias, removidas após a execução. As sondagens caracterizaram o comportamento atual.

1. Injetar a mesma chave como principal e extra produziu duas cópias simultâneas. Entrada sintética, diferente dos prefixos normais da partida.
2. Chaves distintas com texto igual também produziram dois avisos. Interações legítimas podem ter o mesmo texto.
3. Renderizar novamente com a mesma chave preservou o nó. Trocar apenas a chave substituiu o nó.
4. Após 5,1 s simulados, o aviso normal expirou e continuou oculto ao renderizar novamente. Desmontar e remontar a pilha com a mesma entrada fez o aviso reaparecer.
5. Com três extras e sem principal, os dois últimos apareceram primeiro. Após 5,1 s o primeiro apareceu porque ainda estava na entrada e não havia expirado.

## Limites e retomada

A troca de chave pode repetir a animação de entrada de `toast.css` se o conteúdo permanecer igual. A remontagem pode reapresentar um resultado ainda disponível. A filtragem pode revelar um extra antigo. Nenhuma dessas hipóteses identifica por si só o gatilho relatado. Não houve reprodução integrada, medição visual no navegador ou consulta à API real. Seguir o plano da T-389 antes de alterar a lógica.

Somente spec, registro, índice e linha do tempo alterados. Sem mudança de produto, testes permanentes ou contrato.
