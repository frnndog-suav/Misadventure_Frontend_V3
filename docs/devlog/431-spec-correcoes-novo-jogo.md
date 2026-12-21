# 431 — SPEC: correções do Novo jogo

**Data:** 2026-12-21 · **Tipo:** planejamento (`/mudar-spec`, `/contrato`) · **Tarefas:** T-297 a T-302 (abertas)

## Objetivo

Atender três pontos do autor sobre o Novo jogo (prints `ponto1.png` a `ponto3.png` em `FIXES/`, que vão para `docs/visual-references/correcoes-2026-12-21/` na T-297): fundo em movimento e modal do avatar; apresentação da classe; ajuda, ícones e restauração na Build.

## Decisões

Perguntas ao autor e respostas (2026-12-21), registradas na D-157:

- Modal do avatar: **redesenhar**, com os avatares ainda do catálogo do backend (rejeitado embutir `assets-src/avatars` no frontend).
- Pontos fortes e fracos: **campos novos no contrato** (`strengths`, `weaknesses`), editáveis no Editor; introdução = `description`.
- "Atributos principais": **essencial e alta**.
- Ícones sem moldura e com brilho: **só na Build**.

Achados: o modal do avatar já existia (T-209); a Alquimista do backend real está sem textos; a arte dos atributos já estava em `src/assets/attributes/`, mas o `AttributeIcon` ainda mostrava a inicial.

## Passos

1. SPEC-FRONTEND v2.95: REQ-284 a REQ-286, D-157, T-297 a T-302.
2. CONTRATO v1.121: aditivo FEAT-39 `proposto (FE)` e termo no §2.22.
3. ROADMAP v1.84: linha no histórico.

## Arquivos

`docs/SPEC-FRONTEND.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, esta entrada e o índice.

## Checks

Prettier limpo nos três documentos.

## Backend

Aviso de backend do aditivo FEAT-39 (v1.121). T-297, T-299 (sem pontos fortes e fracos) e T-301 seguem com MSW; T-298 e T-300 dependem do formato `acordado`.

## Commit sugerido

`docs/new game fixes spec and feat-39 strengths contract`
