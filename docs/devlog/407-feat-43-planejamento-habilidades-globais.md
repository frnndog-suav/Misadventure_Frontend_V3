# 407 — FEAT-43: planejamento da lista global de habilidades

- **Data:** 2026-12-19
- **Tipo:** planejamento (`/mudar-spec`), sem código.

## Objetivo

Resolver três lacunas apontadas pelo autor: (1) faltava o slot de habilidade no encantamento; (2) habilidades eram escritas dentro de cada carta, sem lista global; (3) a restrição de classe não aceitava especializações.

## Decisões do autor (2026-12-19)

- Slot com 3 tipos: elemento, efeito, habilidade; habilidade usa custo e teste de efeito.
- Limite só para habilidades encantadas; impressas continuam sem limite.
- Referência viva por id; rascunho e publicação; uma lista para jogador e inimigo (`holder`).
- Restrição de equipamento por categoria, etiquetas, classe/especialização do equipamento e raridade (lista); "e" entre critérios, "ou" dentro; vale para impressa e encantada.
- Ferreiro referencia a habilidade por id.
- Especialização: marcar a classe = toda a classe; só a especialização = só quem a tem. Equipar: basta ter. Usar habilidade: precisa estar ativa.
- Página única de habilidade (criar e editar); "Editar habilidade" no dropdown abre nova aba.
- Tabela com todos os filtros, paginação 25/50/100 no backend.
- Migração no backend; ids em conflito ganham sufixo e vão para um relatório.

## Arquivos

- `docs/README.md`: 5.1, 17, 17.3, 17.5, 25.3; Apêndice B.29 (AD1 a AD4).
- `docs/CONTRATO.md` v1.107: §2.23, FEAT-43 `proposto (FE)`, `ABILITY_NOT_FOUND`.
- `docs/ROADMAP.md` v1.74: FEAT-43.
- `docs/SPEC-FRONTEND.md` v2.83: REQ-273 a REQ-278, D-152, T-281 a T-287.

## Dependência do backend

Contrato `proposto (FE)`: precisa ser acordado e a migração rodada no backend antes da T-281.

## Commit sugerido

`docs/planning global ability list and specialization restrictions`

## Acordo com o backend (2026-12-19)

O backend pediu seis ajustes (CONTRATO v1.108): migração em todas as coleções; `abilityIds` também em montaria, inimigos de etapa de missão e chefe final; ids renomeados trocados na leitura de saves; habilidades legadas não convertidas; encantamento `ability` aplicado guarda só o id; `replace=true` recusa o que invalida cartas de fora do arquivo. O autor aprovou. CONTRATO v1.109 `acordado`, ROADMAP v1.76, spec v2.84 (REQ-275 estendido, T-288 nova).
