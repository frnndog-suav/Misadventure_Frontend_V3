# 607 — T-438 — Validação do lote 2 da FEAT-60

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.253 · CONTRATO 1.203 · ROADMAP 1.174 · Horas `null`

REQ-369 e REQ-370. Chromium em 1280 × 720, Vite em localhost:5173 com `VITE_USE_MOCKS=false` e `VITE_API_URL=http://localhost:3333`, API com health 1.202. Os 17 saves preparados pelo backend passaram pelo cliente real, sem recusa de formato.

## Resultado dos nove cenários

As ações foram enviadas pelos módulos do cliente no navegador, salvo onde está escrito "na tela". Elas gastam o estado inicial dos saves.

| # | Observado |
|---|---|
| 1 | As cinco especializações com o texto da tabela e efeitos (2 no Necromante e no Mestre das Sombras, 1 nas demais). São 48 no total. Fora as cinco, só as do Guerreiro e o Ferreiro Arcano têm texto ou efeito. |
| 2 | 9 de dano no Morto-vivo e 5 na Fera, no mesmo combate. Ataque da ficha em 5. |
| 3 | Vigor 20 → 25 (na tela, com o aviso "Ao derrotar inimigos, restaure 5 de Vigor."), 28 → 30, e 20 → 25 com três derrotados por uma Área, com um só `combatEffectActivated`. |
| 4 | 10 de dano em Espírito, Demônio e Morto-vivo; 5 na Fera. |
| 5 | Acorde Ressonante: 30, 20 e 15. |
| 6 | Esquiva 44, com a parcela "Mestre das Sombras" +8. Na tela, limiar 7 na janela de fuga do combate e do evento. |
| 7 | Vida 20 → 23 com um alvo e com três. 20 quando erra e com habilidade de Fogo. |
| 8 | Necromante: 5 de dano e Vigor 20. Exorcista: 5 nos três tipos. Elementalista: 25, 20 e 15. Mestre das Sombras: Esquiva 33 e limiar 10 (na tela). Celestial: vida 20. |
| 9 | Relíquia e consumível, com cada gatilho: quatro `400 CONTENT_INVALID` em `effects.0.trigger`, "Variação de efeito desconhecida.". A coleção usada no teste ficou igual. |

## Conferências extras

- **Prévia do Reforço (v1.201):** com uma carta, Exorcista 5 → 6 sem alvo ou contra a Fera, e 10 → 12 contra os três tipos. Necromante 9 → 10 contra o Morto-vivo. Com a trava não cumprida, 5 → 6 em todos.
- **Novo jogo:** os cinco textos vindos da API aparecem na etapa Classe, sem rolagem nos detalhes.

## Alcance

Sem correção de produto e sem código alterado, então nenhum teste automatizado rodou nesta etapa. No cenário 9, o envio foi pelo cliente do Editor, sem passar pelo formulário. A tela da provação e a ficha com as cinco especializações não foram abertas. Lotes 3 a 9 pendentes.

## Backend

Levar CONTRATO 1.203 e ROADMAP 1.174. Nada a corrigir lá.

## Commit sugerido

`docs/validate feat-60 batch 2 against live api (t-438)`
