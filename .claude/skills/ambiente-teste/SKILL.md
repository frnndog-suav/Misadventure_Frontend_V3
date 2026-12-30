---
name: ambiente-teste
description: Liga, atualiza ou desliga o ambiente de teste descartável do jogo no Docker (builds do último commit do front e do back, em http://localhost:8090). Use quando o autor pedir, por texto ou voz, "liga o ambiente de teste", "atualiza o ambiente de teste", "desliga o ambiente de teste" ou algo equivalente. Nunca use por conta própria, nem para validar uma tarefa.
argument-hint: ligar | atualizar | desligar
---

# /ambiente-teste

Pedido: **$ARGUMENTS** (vazio = o que o autor acabou de pedir). Decisões do autor na spec, D-211.

O pedido já é a autorização: não peça confirmação. Se não der para saber se é ligar ou desligar, pergunte, porque desligar apaga os saves.

## Ligar ou atualizar

1. Rode `npm run test-env:on` em segundo plano, sem redirecionar a saída para fora do projeto (`> test-results/test-env.log 2>&1`; apague o arquivo depois). O comando apaga o ambiente anterior, gera as builds, sobe tudo do zero e valida.
2. Confira `git status --short`. Mudança sem commit não entra no teste: avise, mas não commite por isso.
3. Responda com a URL, os dois commits no ar e os avisos do comando, em linguagem simples.

Se falhar, o próprio comando apaga o que subiu. Diga o motivo e pare: **não corrija código, não encerre programas, não troque a porta**. Docker fechado: peça ao autor para abrir o Docker Desktop.

## Desligar

1. Rode `npm run test-env:off`.
2. Diga que tudo foi apagado, ou o que sobrou.

## Limites

- Não crie saves, cartas nem cenários no ambiente.
- Do backend, só o último commit é lido, e só pelo git.
- Não apague nada do Docker à mão. O comando só toca no que se chama `misadventures-teste`; `misadventures-postgres` e `misadventures-assets` são do autor.
- A limpeza depois de reiniciar o PC é do hook `SessionStart` (`scripts/test-env.mjs sweep`), que não liga nada.
