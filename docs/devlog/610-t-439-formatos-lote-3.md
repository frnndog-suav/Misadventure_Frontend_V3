# 610 — T-439 — Formatos do lote 3 das especializações

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.256 · CONTRATO 1.205 · ROADMAP 1.177 · Horas `null`

## Entrega

- **Cliente (`src/api/effects.ts`):** aceita `whileTargetHealthPercent`, `whileFirstStrike`, `whileSlotEmpty`, `onLifeCostPaid` e `enemyAuraFlat`. As faixas escritas no contrato são conferidas (complemento da D-210).
- **Editor:** nomes em português em `src/lab/editor/effectOptionHelp.ts`; edição pelo JSON. Carta e classe preservam os formatos novos e os passivos `whileHandCount`, `whileInventoryResourceCount` e `extraAttack`.
- **Ícones (`src/ui/effectIcons.ts`):** `enemyAuraFlat` mostra os modificadores, como `combatAuraFlat`.
- **Fixtures:** `batchThreeClassesFixture`, com seis classes e as sete especializações (Mago e Monge mantêm os efeitos do lote 2), e `party-combat-martial-master`, um turno que começa com dois ataques.
- **Segundo ataque:** a tela já o suportava; nenhum componente mudou. Entraram os testes.

## Problema encontrado

Os textos do Patrulheiro passavam 12 px da altura na etapa Classe em 1280 × 720. O terceiro ícone de atributo do Caçador e do Rastreador quebrava para outra linha. Em `src/features/party/NewGame.css`, o espaço entre esses ícones acompanha a largura da janela e, a partir de 1920 px, é o mesmo de antes.

## Limites da fixture do Mestre Marcial

As respostas são prontas, sem regra: o primeiro ataque precisa ser sem Reforço e o segundo, com. Um segundo ataque sem Reforço repete a primeira resposta. "Encerrar turno" termina em derrota.

## Verificação com mocks

- Antes da implementação, nove testes falharam por falta dos formatos.
- Unitários: effects, newGame, attackBoost, specializationEffects, effectIcons e CombatArena passaram.
- E2E: `tests/e2e/party/arena.spec.ts` e `tests/e2e/party/new-game.spec.ts`, só os casos da área, passaram no Chromium.
- Tipos, lint, formatação, guarda e build de release sem laboratório passaram. Sem suíte completa.
- O Playwright apaga `test-results/` ao iniciar. Para guardar logs ali, use `--output=test-results/pw`.

## Backend

O cliente aceita os cinco formatos e o conteúdo do lote 3 já pode ser gravado. A T-440 depende da entrega do backend.

## Commit

`feat/t-439 accept feat-60 batch 3 specialization formats`
