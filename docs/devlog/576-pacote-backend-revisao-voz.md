# 576 — Pacote de pedidos ao backend da revisão de voz

2026-12-29 · T-409 (diagnóstico) · T-386, T-394, T-396, T-405, T-412 e T-413 (propostas) · Sem mudança no produto · status: aguardando revisão

## Objetivo

Primeira etapa da execução em lote das tarefas T-386 a T-426: investigar a recusa do Reforço e juntar num só documento tudo o que depende do backend.

## O que foi feito

- [Pacote de pedidos](../propostas/2026-12-29-pacote-backend.md), em rascunho: sete pedidos com formato e cenários, uma regra nova e uma alterada, e os 60 textos das classes e especializações.
- README, CONTRATO, ROADMAP e CONTEUDO-CLASSES não mudaram. Só recebem o conteúdo depois da aprovação do autor.

## Diagnóstico da T-409 (causa ainda não confirmada)

- `AttackBoost.tsx` e o texto de recusa em `PartySession.tsx` descartam `details.reason` nas recusas do Reforço. O defeito é do frontend e vale para a prévia e para o ataque.
- A arena envia os ids do combate mais recente, e o menu fecha quando o combate muda. Isso enfraquece a hipótese de turno antigo.
- A falha não foi reproduzida: a API não respondeu em `http://localhost:3333` nem em `http://localhost:3000`.

## Decisões

- **Execução por grupos de tela**, com os testes de cada tarefa antes do commit, os e2e uma vez por grupo e a suíte inteira no fim. Vantagem: menos repetição. Desvantagem: uma falha de e2e pode aparecer algumas tarefas depois.
- **Proposta em arquivo separado**, para o autor aprovar antes de mudar os documentos oficiais. Custa uma passagem a mais.

## Checks

Só documentação: nenhum teste foi necessário.

## Backend

Nenhum aviso dado ainda: depende da aprovação do pacote. A T-409 precisa da API no ar, com o save em que a falha acontece.

## Commit sugerido

`docs/backend request package for voice review`
