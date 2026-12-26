# 486 — Planejamento da FEAT-48 e do overlay de início da vez

2026-12-26 · FEAT-48 · SPEC 2.156 → 2.157 · CONTRATO 1.157 → 1.158 · ROADMAP 1.124 → 1.125 · README B.31 → B.32 · status: aguardando revisão

## Objetivo

Transformar o pedido do autor em requisitos, contrato e tarefas: tela de modo de jogo antes do início, tela da campanha (novo jogo ou continuar), tempo da partida por dimensão, temporário, e overlay de início da vez. Nenhum código mudou.

## Decisões

Respostas do autor, alternativas rejeitadas e escolhas do agente estão na D-177. A regra do tempo está no README 28.1 e B.32 (AF1, AF2). O contrato é a FEAT-48.

O que a leitura do código e dos documentos mostrou e que mudou o plano:

- `status: inSession` continua depois de fechar a aba. Contar o tempo pelo status somaria horas paradas; por isso o aviso periódico.
- O painel de conclusão reaparece ao reabrir o save, porque só a tela sabe que ele foi fechado (`dismissedCompletion` em `src/features/party/PartySession.tsx`). Apagar o tempo exige avisar o backend.
- Os recibos de idempotência guardam o `Party` inteiro pela vida do save. Sem limpá-los, o tempo continuaria gravado. O contrato pede essa limpeza.
- `PartySummary` não traz dimensão, rodada nem dimensões concluídas, e o catálogo não tem uma lista de dimensões em ordem.
- Não existe data de lançamento no conteúdo. O autor preferiu não mostrá-la.

## Passos

1. Leitura do README (1.4, 3.2, 11.3, 28.1), da spec (REQ-14 a REQ-17, REQ-95, REQ-107 a REQ-109, REQ-281 a REQ-283), do contrato (FEAT-04, FEAT-05, FEAT-19, FEAT-21) e das telas atuais.
2. Doze perguntas ao autor, em duas rodadas.
3. README B.32, FEAT-48 no contrato e no roadmap, REQ-314 a REQ-320, D-177 e T-341 a T-347.

## Arquivos

`docs/README.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md` e `docs/devlog/`.

## Como verificar

Ler REQ-314 a REQ-320 e D-177 na spec e a seção FEAT-48 no contrato. Nada muda no produto.

## Problemas

A resposta sobre as colunas veio contraditória (as três extras e "Nenhuma a mais"). A pergunta foi refeita, e valem as três extras.

## Checks

Só documentos mudaram, e `docs/` está no `.prettierignore`. Rodaram os testes da tela do laboratório que lê o devlog (`LabHub` e `LabLayout`): 10 passaram. O resto da suíte não rodou.

## Backend

Aviso de backend dado com README B.32, CONTRATO v1.158 e ROADMAP v1.125. As T-343 a T-347 esperam o acordo. A T-342 não depende dele.

## Commit sugerido

`docs/feat-48 plan game mode, campaign screen and match time`
