# 545 — Permissões e escopo do Claude Code

2026-12-29 · CONFIG · sem mudança na spec nem no contrato · status: aguardando revisão

## Objetivo

Dar autonomia ao Claude Code dentro desta pasta e impedir que ele leia ou altere algo fora dela. Pedido do autor.

## Decisões

- **Modo padrão `acceptEdits`**, com `bypassPermissions` desabilitado e sem diretórios extras.
- **Leitura externa recusada também pela opção nativa** (`blockReadsOutsideWorkingDirectories`). A opção equivalente de escrita não entrou: ela recusa toda edição de `settings.json`, e o autor quer aprovar caso a caso.
- **Hook `scope-guard.mjs` (PreToolUse), em Node, sem dependência nova.** Resolve `..`, links, maiúsculas, barras e caminhos `/d/` do Git Bash. Em erro ou tempo esgotado, bloqueia (`onFailure: "block"`).
- **Sem exceção para pastas do próprio Claude** (temporários, anexos e memória, em `C:\Users`). Vantagem: a regra vale sem furos. Desvantagem: anexos salvos lá e saídas longas de comandos não podem ser abertos.
- **Sandbox não configurado:** a documentação oficial exige macOS, Linux ou WSL2.
- **`settings.local.json` não foi alterado.** As permissões antigas para fora perdem para o hook e para as regras `ask` e `deny`.
- **O agente passa a fazer os commits locais** (autorizado pelo autor em 2026-12-29; regra "Commits" do `CLAUDE.md`). O push continua pedindo aprovação. O commit do agente não conta como revisão do autor.

## Arquivos

Criados: `.claude/hooks/scope-guard.mjs`, `.claude/hooks/scope-guard.test.mjs` e este devlog. Alterados: `.claude/settings.json` (hooks anteriores preservados), `CLAUDE.md` (seção "Escopo da sessão" e regra "Commits"), o índice (544 passa a concluída, já em commit) e `docs/devlog/tempo.html`.

## Como verificar

`node --test .claude/hooks/scope-guard.test.mjs`. Numa sessão nova, peça para ler um arquivo de fora: a resposta deve ser um bloqueio da "Guarda de escopo".

## Checks

Testes do hook: 102 de 102. JSON válido. Dos 207 comandos já aprovados em `settings.local.json`, 170 passam e 37 são bloqueados, todos por citar caminhos de fora. Testes do produto não rodados: `src/` não mudou.

## Limites

A análise de comandos é por texto. Um script pode montar um caminho externo em tempo de execução, e buscas recursivas podem ler um `.env` sem citar o nome.

## Backend

Nenhuma dependência.

## Commit sugerido

`chore/claude code permissions and scope guard`
