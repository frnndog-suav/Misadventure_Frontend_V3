# 523 — FEAT-50 no cliente

2026-12-28 · T-364 · REQ-344 e REQ-345 · D-184 · FEAT-50 · spec v2.179 · contrato v1.168 · roadmap v1.137 · aguardando revisão

## Objetivo

Aceitar e mostrar o que a FEAT-50 traz, com MSW, antes de o backend local ser atualizado.

## O que mudou

- **Contrato em código** (`src/api/`): `revealedInfo`, `unavailableOptions`, `combatHealthChanged`, `combatEnemyInfoRevealed`, os campos novos das transições, a ativação `revealEnemyInfo` e `hint`. Os campos ausentes no backend atual e em recibos antigos são aceitos.
- **Carta do inimigo**: a arena informa o que foi revelado de cada inimigo por `RevealedEnemyInfoContext`, lido pela face da carta e pelo detalhe.
- **Menu do inimigo**: opções bloqueadas desabilitadas, com o motivo no tooltip. Usam `aria-disabled`, para receberem foco pelo teclado.
- **Transições**: balão com o texto recebido, cura em verde com a barra subindo e aviso "Revelado: …". O movimento é o que a arena já tinha.
- **Objetivos e Editor**: dica por item, campo "Dica n" na Carta de Dimensão e "Revelar informação do inimigo" nas ativações.
- **Sem código novo**: o retrato do ajudante já saía de `avatarId`; ganhou teste. O padrão de 40 ciclos só mudou na fixture.

As escolhas e o que foi rejeitado estão na D-184.

## MSW

Cenário novo `party-combat-secrets` (`src/mocks/combatFixtures.ts`): modificadores revelados, uma habilidade bloqueada e um efeito que revela o resto e cura 3.

## Problemas

- O handler de `activateCombatEffect` recusava qualquer `targetId`, porque os cenários antigos só tinham efeito sem alvo. Agora compara com os `targetIds` da fixture.
- Testes que comparavam a fixture com o dado lido precisaram de `hint: null`, que o contrato manda estar sempre na saída. O teste de `/lab/config` passou de 20 para 40.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` e abrir `/grupo/party-combat-secrets`.

## Checks

- `npm run typecheck`, `npm run lint`, `npm run format:check`, guarda de `src/` e `npm run test:build`: sem erros.
- Unitários afetados (102 arquivos): 2272 passaram, 1 ignorado.
- E2e da partida e do Editor (`card-form` e `card-rules`) na rodada final: 266 passaram, 3 falharam, todos da lista abaixo. A rodada anterior cobriu o Editor inteiro.
- `spec-reviewer`: aprovado, sem bloqueantes. A correção do handler do MSW veio depois da revisão.

Sete e2e antigos falham também no commit `6cca145`, anterior à tarefa (conferido numa cópia separada), e ficaram como estavam:

- `editor/avatars.spec.ts:3`, `editor/card-form.spec.ts:517`, `editor/collections.spec.ts:135`
- `editor/combat-card.spec.ts:87` e `:416`
- `party/images.spec.ts:5` e `:51`

## Backend

Aviso de backend dado: levar ROADMAP v1.137, com o CONTRATO v1.168. Falta a T-365, com a API real.

Commit sugerido: `feat/t-364 feat-50 client with revealed info, blocked options and hints`
