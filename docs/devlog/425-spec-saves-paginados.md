# 425 — SPEC: saves em tabela paginada com filtros

**Data:** 2026-12-21 · **Tipo:** planejamento (`/mudar-spec`) · **Tarefas:** T-292 a T-296 (abertas)

## Objetivo

Mostrar "Seus jogos" (rota `/`) numa tabela paginada, ordenável e com filtros, a pedido do autor.

## Decisões

Perguntas feitas ao autor e respostas (todas em 2026-12-21), registradas na D-156:

- Paginação, filtros e ordenação no **backend**; `GET /parties` passa a devolver sempre `PartyPage` (quebra o formato; a Doação do laboratório pede `pageSize=50`, sem busca).
- Filtros: nome do grupo, personagem, situação e período do save; texto "contém", sem maiúsculas e acentos; aplicados na hora (300 ms nos textos).
- "Por página" 10/25/50 (padrão 10). Ordenação clicável em Grupo, Situação, Salvo em e Criado em (nova coluna); Situação crescente = Em sessão, Pausado, Congelado.
- Estado na URL; datas no fuso do jogador; "Nenhum jogo encontrado." com filtro ativo; página além do fim volta à última com itens.

Propostas do agente, sem pergunta própria (a revisar pelo autor): nomes dos parâmetros, `savedTo` exclusivo, direção inicial de cada coluna, uma entrada no histórico do navegador por mudança aplicada, volta de `/grupo` com a mesma query.

## Arquivos

- `docs/SPEC-FRONTEND.md` v2.89: REQ-14 e REQ-46 alterados; REQ-281 a REQ-283; D-156; T-292 a T-296; 3.4 e 3.5.
- `docs/CONTRATO.md` v1.117: aditivo FEAT-05 `proposto (FE)`, `PARTY_QUERY_INVALID` em §4, linha na tabela da FEAT-05.
- `docs/ROADMAP.md` v1.80: histórico.

## Dependência do backend

Sim. O aditivo precisa ser confirmado e implementado no backend; T-296 valida contra a API real.

## Como verificar

Ler REQ-281 a REQ-283 e o aditivo no contrato. Nenhum código mudou.

## Commit sugerido

`docs/planning paginated saved games table`
