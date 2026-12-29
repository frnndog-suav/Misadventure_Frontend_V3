# 576 — Pacote de pedidos ao backend da revisão de voz

2026-12-29 · T-409 (diagnóstico) · T-386, T-394, T-396, T-405, T-412 e T-413 (contrato proposto) · README B.38 · CONTRATO v1.183 · ROADMAP v1.156 · CONTEUDO-CLASSES v1.2 · Sem mudança no produto · status: aguardando revisão

## Objetivo

Primeira etapa da execução em lote das tarefas T-386 a T-426: investigar a recusa do Reforço e levar ao backend, de uma vez, tudo o que depende dele.

## O que foi feito

- **Regras (B.38):** Técnica de classe em combate, com um uso por classe, e inimigos que impedem o Reforço ("Presença Opressora").
- **Contrato:** FEAT-56 a FEAT-59 e dois aditivos da FEAT-39, todos `proposto (FE)`, com cenários.
- **Conteúdo:** 60 textos novos em `CONTEUDO-CLASSES.md`. O de uma especialização só entra no jogo quando o efeito dela funcionar.
- O rascunho que o autor leu está no commit `02187bb`. Foi apagado depois de passar para os documentos oficiais.

O autor aprovou as duas regras, os 60 textos e o aviso "{jogador} usou Recuperar" em 2026-12-29. A lista de inimigos vem do backend e ainda precisa da aprovação dele. Os REQs da spec mudam na execução de cada tarefa.

## Diagnóstico da T-409 (causa ainda não confirmada)

- `AttackBoost.tsx` e o texto de recusa em `PartySession.tsx` descartam `details.reason` nas recusas do Reforço. O defeito é do frontend e vale para a prévia e para o ataque.
- A arena envia os ids do combate mais recente, e o menu fecha quando o combate muda. Isso enfraquece a hipótese de turno antigo.
- A falha não foi reproduzida: a API não respondeu em `http://localhost:3333` nem em `http://localhost:3000`.

## Decisões

- **Execução por grupos de tela**, com os testes de cada tarefa antes do commit, os e2e uma vez por grupo e a suíte inteira no fim. Vantagem: menos repetição. Desvantagem: uma falha de e2e pode aparecer algumas tarefas depois.
- **Ordem de entrega:** nas FEAT-56 e FEAT-58, o frontend precisa ficar pronto antes de o backend atualizado entrar em uso.

## Checks

Só documentação: nenhum teste foi necessário.

## Backend

Aviso dado: levar os quatro documentos, ligar a versão atual da API com o conteúdo real e revisar as seções propostas.

## Commit sugerido

`docs/propose feat-56 to feat-59 contract`
