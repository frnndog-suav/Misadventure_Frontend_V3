# 602 — T-434: o cliente aceita os efeitos das especializações

**Data:** 2026-12-30 · SPEC 2.248 · CONTRATO v1.196 · ROADMAP v1.168 · Horas `null` · aguardando revisão

## Objetivo

Aceitar no cliente e no Editor os formatos da FEAT-60 (lotes 0 e 1), para o backend poder gravá-los no conteúdo.

## O que mudou

- **`src/api/effects.ts` e `combat.ts`:** quatro gatilhos, duas ativações, `limit`, origem `specialization`, `sourceCardId` nulo e `sourceSpecialization`. O `limit` fica fora dos desfechos de evento, que não têm gatilho.
- **`src/features/party/cardNames.ts`:** `effectSourceName` dá o nome da carta ou da especialização. Usado em `EffectsPanel` e `CombatArena`.
- **Editor:** `EffectForm` guarda o `limit`. Tipos novos têm nome em pt-BR e são editados pelo JSON (D-210).
- **Fixtures:** o Guerreiro passa a ter as quatro especializações do contrato, no lugar de três provisórias. Partidas novas: `party-combat-gladiator` e `party-combat-swordsman`.
- **`NewGame.css`:** ver Problemas.

## Problemas

- **Etapa Classe com rolagem:** os textos definitivos passavam 91 px da altura em 1280 × 720, contra o REQ-324. Corrigido com linhas de altura própria, colunas mais próximas e margem menor nos parágrafos. Vale para todas as classes; conferido também com o Ladino e em 1920 × 1080.
- **Expectativas de teste:** as que citavam as especializações provisórias seguem agora os nomes e números do contrato.
- **Status do Gladiador:** só aparece nas fichas, que não abrem durante o combate. No combate, o bônus aparece no valor e na composição do Ataque.
- O Playwright esvazia `test-results/` a cada execução.

## Como verificar

- `npx vitest run src/lab/editor/specializationEffects.test.ts src/api/effects.test.ts src/api/combat.test.ts --reporter=dot` (com `D:` maiúsculo no Windows).
- `npx playwright test tests/e2e/party/arena.spec.ts -g "REQ-369" --reporter=line`.
- Com o MSW, abrir `/grupo/party-combat-swordsman` e atacar: o balão mostra o texto da compra.

## Backend

O cliente aceita os formatos: o backend pode gravar os efeitos no conteúdo. Falta a validação dos oito cenários na API real (T-436).
