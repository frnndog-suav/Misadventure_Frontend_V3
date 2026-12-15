# DOCS — Status pendentes do devlog

- ID: DOCS (fora das tarefas)
- FEAT: nenhuma
- Data: 2026-12-15
- Status: concluída (pedido do autor em 2026-12-15)
- Spec e contrato: sem mudança

## Objetivo

Depois da T-245, a spec não tinha tarefa aberta, mas o índice do devlog ainda mostrava 37 entradas como "aguardando revisão", "aguardando backend" ou "aguardando outro lado". O trabalho delas já estava fechado: as tarefas estão `[x]` na spec, e as FEATs (11, 20, 22 e 35, entre outras) estão `validado` dos dois lados no roadmap. Só o status não tinha sido atualizado.

## Decisão

Marcar como "concluída" no índice e na linha de Status de cada arquivo, sem mexer no resto do texto.

- 349 (evento aleatório): fechada com a aprovação do autor em 2026-12-15, que já tinha conferido o visual no navegador.
- 318 (lados das setas, contrato): a validação contra o backend real está na [320](320-t-228-validacao-lados-das-setas.md), e o contrato marca o aditivo como `validado`.
- 331 (pausa do Momento 2): a pausa já passou, porque as tarefas seguintes foram feitas.
- 038 a 198: tarefas `[x]` e FEATs validadas.

## Passos

```
grep -n "| *aguardando[^|]*|$" docs/devlog/README.md   # entradas pendentes
# Status trocado no índice e nos arquivos
npx prettier --write docs/devlog/README.md
```

## Arquivos

- `docs/devlog/README.md` (37 linhas do índice e esta entrada).
- Linha de Status em 26 entradas (071 a 187 e 349). As outras já diziam "concluída" no próprio arquivo.
- Devlog: esta entrada.

## Como verificar

- `grep -n "aguardando" docs/devlog/README.md` só mostra a legenda do cabeçalho (linha 6).
- `npx prettier --check docs/devlog` passa.

## Backend

Nenhuma dependência.

## Commit sugerido

`docs/close stale devlog statuses`
