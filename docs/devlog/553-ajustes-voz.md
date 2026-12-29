# 553 — Skill `/ajustes-voz`: dinâmica dos ajustes pedidos por voz

2026-12-29 · Horas `null` · Etapa de processo, sem tarefa T

## Objetivo

O autor pediu que os ajustes, bugs e melhorias passados por voz sigam sempre a mesma dinâmica, já usada na [revisão de voz](546-revisao-de-voz.md) (546 a 552): ele explica o item; o agente se contextualiza, tira todas as dúvidas e não age sem autorização; com o acordo do autor, registra o item nos documentos de desenvolvimento e entrega a mensagem de commit em inglês.

## Decisões

- **Skill, e não agente:** a dinâmica é uma conversa com o autor, e um subagente não conversa com ele. O agente principal conduz e reaproveita `/mudar-spec` e `/registrar-etapa`.
- **Só registro:** a implementação continua na `/tarefa`, com autorização própria.
- **Commit:** nesta dinâmica o agente entrega a mensagem e não commita, salvo pedido. É uma exceção à regra geral de commits do `CLAUDE.md`, anotada lá.

## Arquivos

- `.claude/skills/ajustes-voz/SKILL.md` (nova)
- `CLAUDE.md`: linha no fluxo de trabalho e exceção na regra de commits
- `docs/devlog/README.md` e `docs/devlog/tempo.html`: índice e linha do tempo

## Como verificar

Abrir um chat de voz e descrever um ajuste. O agente deve perguntar o que falta, resumir o entendimento e esperar o "sim" antes de editar qualquer arquivo. Depois do registro, deve entregar a mensagem de commit.

## Backend

Nenhuma dependência.

## Commit sugerido

`chore/add voice adjustments skill`
