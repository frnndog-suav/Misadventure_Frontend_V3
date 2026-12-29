# 573 — CHORE — Rodar só os testes afetados

2026-12-29 · Horas `null` · Pedido do autor · Sem mudança de comportamento do jogo, da spec ou do contrato

## Objetivo

O autor percebeu testes demais para mudanças pequenas. Pediu só os testes afetados pela mudança, automáticos, em paralelo e sem travar o desenvolvimento.

## Causas encontradas

- A tabela de áreas da `/testar` só tinha `app`, e a regra mandava rodar **todas** as áreas e2e para arquivo fora da tabela. Quase toda mudança caía nela. Existem seis áreas.
- `vitest related` num módulo compartilhado puxa quase a suíte inteira.
- `/tarefa`, `/checar`, a revisão e os subagentes podiam repetir os mesmos testes.
- `src/lab/LabPage.test.tsx` levava minutos: 67 testes de 5 a 9 segundos. Parecia travado (devlog 572), mas era lentidão.

## Decisões

- As regras vivem em `.claude/skills/testar/SKILL.md`: só o afetado, uma vez, sem repetir, em segundo plano, saída curta, e suíte inteira só a pedido do autor. As outras skills, os agentes, `CLAUDE.md` e `AGENTS.md` apontam para lá.
- E2E é escolhido por **arquivo** do fluxo tocado, não por área inteira.
- Segundo plano não dispensa o resultado: sem ele, nada de `[x]`, "verde" ou commit. Também não autoriza a próxima tarefa.
- Risco aceito: um efeito distante pode escapar dos testes afetados. O `typecheck` cobre parte disso, e a suíte inteira continua disponível a pedido.

## Lentidão do teste do laboratório

O perfil mostrou que a página carrega em 0,2 s e que uma busca por rótulo levava de 2,5 a 4,8 s. O jsdom calcula `labels` percorrendo a página inteira para cada campo e cada botão "?". O teste passou a usar uma versão que olha só os rótulos, restaurada no fim do arquivo. Nenhuma verificação mudou.

## Arquivos

`.claude/skills/` (testar, checar, tarefa, visual), `.claude/agents/` (client-dev, ui-dev, test-writer, spec-reviewer), `CLAUDE.md`, `AGENTS.md`, `src/lab/LabPage.test.tsx`.

## Backend

Sem dependência. O autor pediu um prompt para levar as mesmas regras ao outro repositório.

## Problemas

A guarda de escopo bloqueia a leitura da saída de tarefas em segundo plano, que fica fora do projeto. Por isso a regra manda gravar o resultado em `test-results/`.

## Checks

- `src/lab/LabPage.test.tsx`: 67 de 67 passaram, em duas partes de 79 s e 85 s. Antes, a estimativa era de 7 minutos (12 testes em 90 s).
- ESLint no arquivo alterado, `tsc -b` e Prettier nos arquivos alterados: sem erros. A suíte inteira e os e2e não rodaram, porque nenhum código do produto mudou.

## Commit sugerido

`chore/run only affected tests and speed up lab page tests`
