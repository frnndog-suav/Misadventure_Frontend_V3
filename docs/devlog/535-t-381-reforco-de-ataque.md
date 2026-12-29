# 535 — Reforço de ataque (T-381)

2026-12-28 · REQ-361 · FEAT-52 · SPEC-FRONTEND v2.195 · CONTRATO v1.173 · ROADMAP v1.143

## Objetivo

Descartar cartas da mão para aumentar um ataque básico, com o bônus vindo da prévia do backend, e ajustar os valores no laboratório.

## O que mudou

- **Cliente:** `boostableCards`, `boostCopyIds`, `combatAttackBoosted`, recusas `boostCardNotInHand` e `boostCardNotEligible`, e `useAttackBoostPreview`. Um backend anterior à FEAT-52 continua aceito: sem `boostableCards`, a lista é vazia.
- **Tela:** `AttackBoost.tsx`. "Atacar" troca o menu do inimigo pela escolha das cartas, em duas colunas: cartas à esquerda, prévia e confirmação à direita.
- **Apresentação:** balão "Reforço +n%" em quem ataca, antes do golpe.
- **Laboratório:** 11 valores no fim do grupo "Combate", com ajuda.
- **MSW:** grupo `party-combat-boost` (mão do cenário 1), com uma prévia e uma resposta prontas para cada escolha possível.

## Decisões

- **Prévia sem cache** (`gcTime: 0`): um efeito usado no mesmo turno muda o ataque. Custa um pedido por mudança de escolha.
- **Ícone do atributo no lugar da arte:** no tamanho da lista, a arte não distingue as cartas.
- **Grupo "Combate"**, e não um grupo novo: a D-80 fixa os 11 grupos.
- **Dica do termo sem números:** os valores mudam no laboratório.

## Problemas

- A primeira versão, em uma coluna, passava nos e2e, mas a captura mostrou a lista cortada na horizontal e "Atacar com reforço" fora da vista em 1280×720. O e2e agora mede as duas coisas.
- A revisão (`spec-reviewer`, sem bloqueantes) levou a quatro ajustes: texto sem rede, dica por atributo, erro dentro da área fixa e nome da carta quando o catálogo falha.

## Limites

- No MSW, "Encerrar turno" e "Fugir" não têm resposta em `party-combat-boost`.
- O teto de 300% (cenário 3) e as escolhas de 3, 5 e 10 cartas iguais (cenário 2) não têm fixture. O aviso "(limite)" é testado com uma resposta escrita no teste.

## Como verificar

`npx vitest run src/api/attackBoost.test.ts src/features/party/CombatArena.test.tsx` e, no produto com MSW, `/grupo/party-combat-boost` → "Lobo Cinzento" → "Atacar".

## Checks

Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok. Unitários afetados: sem falhas; os testes da arena e da API foram repetidos depois dos ajustes da revisão. E2e com MSW: 449 passaram, a suíte inteira, porque `src/mocks/` mudou.

## Dependência do backend

A FEAT-52 está `acordado`, ainda sem implementação no backend. A validação na API real é da T-384.

## Commit sugerido

`feat/t-381 attack boost with hand cards`
