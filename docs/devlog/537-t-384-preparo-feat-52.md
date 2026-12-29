# 537 — Preparo da validação da FEAT-52 na API real

2026-12-29 · T-384 (parte da FEAT-52) · REQ-361 · SPEC-FRONTEND v2.196 · CONTRATO v1.174 · ROADMAP v1.145 · status: concluída (devlog 538)

## Objetivo

Receber a entrega do backend (T-254) e deixar pronto o roteiro dos oito cenários do Reforço de ataque. Nenhum cenário foi executado: o autor avisa quando o backend estiver no ar.

## O que mudou

- `docs/CONTRATO.md` v1.174: cópia do backend. Só muda a situação da FEAT-52, para `implementado (BE)`.
- `docs/ROADMAP.md` v1.145: junta as duas versões 1.144, escritas em paralelo. Copiar a do backend apagaria o "pronto com MSW" da FEAT-53. O backend precisa copiar a 1.145.

Nenhum arquivo de `src/` mudou.

## Dados necessários

Todos os grupos têm um Guerreiro no turno do host, com inimigo vivo e os 11 valores do Reforço no padrão do contrato.

| Grupo | Estado | Cenários |
| --- | --- | --- |
| A | Mão Força, Força, Resistência, Sabedoria, Sorte | 1, 2 (primeiras três prévias), 6 e 8, nesta ordem |
| B | Mão com dez Força | 2 (3, 5 e 10 cartas) |
| C | Mão com cinco Força e cinco Resistência | 3 |
| D | Ataque 6,6 antes do arredondamento e uma Sabedoria | 4 |
| E | Duas Força, acerto certo e inimigo que cai no golpe | 5, acerto e fim do combate |
| F | Duas Força e erro certo | 5, erro |
| G | Trava da classe não cumprida, com Força na mão | 7 |

## Roteiro

Vite com `VITE_USE_MOCKS=false` e `VITE_API_URL` na API informada. Cada cenário é visto pela API e, quando há tela, no navegador. Os e2e do projeto não servem aqui, porque dependem das fixtures do MSW.

| # | Ação | Esperado |
| --- | --- | --- |
| 1 | Ler o grupo A; "Atacar" no inimigo | `boostableCards`: Força, Força, Resistência (`main`) e Sabedoria (`secondary`), na ordem da mão; a tela mostra as quatro, sem a Sorte |
| 2 | Prévia com 1 Força, 2 Força, Força + Resistência (A); 3, 5 e 10 Força (B) | `bonusPercent` 20, 60, 60, 110, 195 e 245, com `capped: false`; o grupo não muda depois das prévias |
| 3 | Prévia com as dez cartas (C) | `bonusPercent: 300`, `capped: true`; a tela mostra "+300% (limite)" |
| 4 | Prévia com a Sabedoria (D) | `bonusPercent: 10`, `boostedAttack: 7` |
| 5 | Atacar com duas Força (E e F) | As duas vão para o descarte, também no erro; no acerto, `combatAttackBoosted` vem logo antes de `combatDamageResolved`, e a tela mostra "Reforço +60%" antes do golpe; em E, nada é reposto no fim do combate |
| 6 | Ação `combatAttack` com a Sorte (A) | `409` `ACTION_NOT_ALLOWED`, `boostCardNotEligible`; mão, descarte e turno iguais. Só pela API: a tela não oferece a Sorte |
| 7 | Ler o grupo G; "Atacar" no inimigo | `boostableCards: []`; a tela ataca direto, sem a escolha de cartas |
| 8 | "Atacar sem reforço" (A) | Pedido sem `boostCopyIds`; nenhuma carta sai da mão e não há `combatAttackBoosted` |

Em divergência, registrar o esperado e o observado, sem ajustar o frontend para passar.

## Checks

Formatação dos documentos compartilhados não alterada. Testes, lint e build não rodaram: só documentos mudaram.

## Backend

Aviso de backend dado: subir a API com os grupos A a G e levar o ROADMAP v1.145.

## Commit sugerido

`docs/sync feat-52 contract and plan real api validation`
