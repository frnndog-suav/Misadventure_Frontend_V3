# 611 — T-440 e T-442 a T-444 — Lotes 3 a 9 das especializações

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.258 · CONTRATO 1.219 · ROADMAP 1.191 · Horas `null`

## Entrega

- **Cliente e Editor (T-442):** `src/api/` aceita os gatilhos, ativações, durações, limite por vez, ações, recusas e transições dos lotes 4 a 9. O Editor preserva cada formato, com nome em português, e tem a caixa "Quebra após 1 uso".
- **Janela de escolha (T-443):** `EffectChoice.tsx` atende Elemental, Oráculo, Espião, Trapaceiro e Transmutador. Exige resposta e volta igual ao recarregar (D-212).
- **Ações na lateral:** `SpecializationActions.tsx` traz olhar o deck, rolar dois dados e trocar materiais.
- **Combate e mercado:** veneno e silêncio nos inimigos, alvos aliados, rolagem de ouro, ajuste de preço e Vasculhar grátis.
- **Status do jogador:** o resumo ganhou a seção "Status", só quando há algum. No jogo solo não havia onde ler o dado do Artista.
- **Novo jogo:** os 48 textos cabem em 1280 × 720. O Druida passava 113 px; os textos das especializações ficaram menores entre 1280 e 1599 px de largura.

## Validação na API 1.218, sem mocks

| Lote | Resultado |
| ---- | --------- |
| 3 | passou |
| 4 | passou |
| 5 | passou |
| 6 | passou |
| 7 | falhou só no veneno |
| 8 | passou |
| 9 | passou |

**Falha do lote 7.** Toxicologista, save `e83dd799-37e5-413e-8dec-523c61782448`, ação `combatAttack`. Esperado: `combatHealthChanged` com `amount: -3` no dano do veneno (FEAT-50). Recebido: a vida cai (487 → 484) sem a transição. O frontend não foi ajustado para esconder isso.

Dos 48 textos, 37 são idênticos às tabelas do contrato. Os outros 11 não têm tabela nele: foi conferido só que são coerentes com o contrato.

## Problemas encontrados

- A carta do Espião aparecia quase vazia na janela, e botões e listas estavam sem o estilo do jogo. Corrigido em `EffectChoice.css`.
- O Playwright reaproveita o servidor da porta 5173. Com um servidor ligado à API real, uma rodada de e2e correu sem mocks e criou seis grupos no backend local (cinco "Os Teimosos" e um "Solo"). Antes dos e2e, a porta 5173 precisa estar livre. A rodada foi refeita com mocks.

## Verificação

- Unitários de `src/api`, `src/ui`, `src/features`, `src/lab` e `src/mocks`: passaram.
- E2E com mocks, na versão final: `effect-choice`, `host-summary` e `new-game` (38) e `effects`, `hud`, `arena`, `interaction` e `solo-layout` (42) passaram.
- Tipos, lint, formatação, guarda e build de release sem laboratório: passaram.

## Backend

Falta enviar `combatHealthChanged` no dano do veneno. Depois, repetir só o cenário do Toxicologista para fechar o lote 7 e a T-444.

## Commit

`feat/t-442 feat-60 batches 4 to 9 formats, choices and validation`
