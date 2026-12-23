# 472 — Planejamento da revisão da partida (pasta FIXES)

**Data:** 2026-12-23 · **Etapa:** SPEC 2.142 (D-171, REQ-304 a REQ-312, T-330 a T-339) · **Status:** aguardando revisão

## Objetivo

Transformar os 13 pontos do autor, com 12 prints e 8 setas em `FIXES/`, em requisitos e tarefas. Nenhum código mudou.

## Pontos e tarefas

| Ponto | Relato | Tarefa |
|---|---|---|
| 1 | Popover da zona estreito; setas do mapa | T-332 |
| 2, 6 | Registro do último combate na lateral | T-330 |
| 3, 10 | Detalhe pequeno; ícone de atributo duplicado | T-331 |
| 4 | Mão com transição abrupta | T-333 |
| 5 | Dimensão sem conclusão | fora, por decisão do autor |
| 7 | "2×" num item só; volta ao mapa no convite; palco feio | T-336, T-337, T-338 |
| 8 | Avatar e ícones pequenos | T-330 |
| 9 | Equipamentos pequenos; fundo do mapa | T-330 (fundo fora, com o ponto 5) |
| 11, 12 | Inventário com equipamentos; modais estreitos | T-334 |
| 13 | Pasta TCG | T-335 |

## Verificado

Leituras (GET) em `http://localhost:3333`, contrato 1.143 no `/health`:

- `base.old-coast` (Costa Velha): `completion: null` e `imageUrl: null`.
- 123-123-123: 618 cartas em rascunho, nenhuma publicada, sem capa. A dimensão "O Reino em Obras" tem arte, 3 itens de conclusão, chefe final e prêmio.
- `count` maior que 1: `base.goblin-ambush`, `base.goblin-raiders`, `base.crypt-skeletons` e 16 cartas da 123-123-123.
- `/parties` e `/player/preferences` respondiam 500 porque o contêiner `misadventures-postgres` estava parado.

Causas no código: o atributo repete o ícone porque só a mão recebe `inHand` (`FramedCard.tsx`); o convite aparece sobre o mapa porque `CombatRecruitment` fica na gaveta e o palco só reconhece `combat` e `randomEventEncounter` (`PartySession.tsx`).

## Decisões

D-171, com as respostas do autor e as escolhas do agente.

## Checks

Só documentação: sem testes.

## Backend

Nenhuma dependência até a T-337, que muda README e CONTRATO e gera o Aviso de backend. Para validar na API real, o Postgres precisa estar no ar.

## Commit sugerido

`docs/plan match screen review from fixes folder`
