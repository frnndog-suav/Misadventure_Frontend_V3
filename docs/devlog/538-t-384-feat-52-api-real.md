# 538 — FEAT-52 contra a API real

2026-12-29 · T-384 (parte da FEAT-52) · REQ-361 · SPEC-FRONTEND v2.197 · CONTRATO v1.175 · ROADMAP v1.146 · status: concluída

## Objetivo

Validar os oito cenários do Reforço de ataque com o MSW desligado e a API em `http://localhost:3333` (health 1.174). O roteiro é o do devlog 537.

## Resultado

| # | Observado | Onde foi visto | Resultado |
| --- | --- | --- | --- |
| 1 | Força, Força, Resistência (`main`) e Sabedoria (`secondary`), sem a Sorte | API e tela (A) | passou |
| 2 | 20, 60, 60, 110, 195 e 245, `capped: false` | API (A e B); na tela, 60 e 245 | passou |
| 3 | 300, `capped: true`; "+300% (limite)" | API e tela (C) | passou |
| 4 | +10%, ataque 6 → 7 | API e tela (D) | passou |
| 5 | Acerto (E): dano 10, mão vazia, descarte 2, nada reposto no fim. Erro (F): dano 0, mão vazia, descarte 2. Nos dois, `combatAttackBoosted` logo antes de `combatDamageResolved` e "Reforço +60%" antes do golpe | tela, com a resposta da API gravada | passou |
| 6 | `409` `boostCardNotEligible`, com a Sorte sozinha e com Força + Sorte; grupo idêntico depois | API (A) | passou |
| 7 | `boostableCards: []`; "Atacar" envia direto | API e tela (G) | passou |
| 8 | Pedido sem `boostCopyIds`, dano 6, mão e descarte iguais, sem `combatAttackBoosted` | tela, com a resposta da API gravada (A) | passou |

Também conferido: carta repetida dá `400` `duplicateCard` em `boostCopyIds.1`, e cópia fora da mão dá `409` `boostCardNotInHand`, na prévia e no ataque. As prévias e as recusas deixaram os sete grupos idênticos.

## Achados fora dos cenários

- **Conteúdo do backend:** a carta `fixture.wisdom-basic` chama-se "wisdom", e a tela mostra o nome recebido. As de Força e Resistência estão em pt-BR. O backend respondeu que o nome é só da fixture temporária e que a carta do catálogo real se chama "Sabedoria": nada a mudar. Não conferido daqui: a API no ar não tem a coleção `base`.
- **Tela:** em 1280×720, com cinco combinações (cenário 3), a lista de combinações fica 16 px mais alta que a área e rola; a última linha aparece cortada.

Nada foi corrigido.

## Limites

- Todos os grupos são solo: ataque com ajudantes de IA e `Idempotency-Key` não foi exercitado.
- Os grupos A, E, F e G foram consumidos pelos ataques. B, C e D só tiveram a sessão aberta.

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md`, devlogs 537 e 538 e o índice. Nenhum arquivo de `src/` mudou.

## Checks

Testes, lint e build não rodaram: só documentos mudaram.

## Backend

FEAT-52 encerrada nos dois lados: o backend copiou o CONTRATO v1.175 e o ROADMAP v1.146 e o health responde 1.175. A T-384 continua aberta pela FEAT-51, pela FEAT-53 e pela revisão dos textos de ajuda.

## Commit sugerido

`docs/validate feat-52 against real api`
