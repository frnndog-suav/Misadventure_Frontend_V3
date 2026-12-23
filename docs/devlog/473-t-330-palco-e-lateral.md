# 473 — T-330 — Resultado do combate no palco, equipamentos e cabeçalho maiores

**Data:** 2026-12-23 · **Etapa:** T-330 (REQ-304, REQ-305; D-171) · SPEC 2.143 · **Status:** aguardando revisão

## Objetivo

Pontos 2, 6, 8 e 9 da pasta `FIXES/`: tirar o registro do último combate da lateral e usar o espaço para os equipamentos, com avatar e ícones maiores no cabeçalho.

## O que mudou

- `PartySession.tsx`: `drawerStart` e `drawerEnd` viraram `decisions` (troca, recrutamento, efeito disparado e recompensa, no alto do palco) e `drawer` (habilidades de Preparar, entrega e avisos, abaixo dos equipamentos). O evento perdeu as colunas de equipamentos e inventário.
- `CombatPanel.tsx`: `CombatOutcome` envolve o relatório com "Ver conclusão da dimensão" e "Voltar ao mapa" fora da rolagem.
- `index.css`: os espaços de equipamento usam `container-type: size` e dividem a altura livre (até 1,4 vez a largura). Avatar de 2,5 para 4 rem, ícones de recurso de 1,25 para 2 rem. O HUD ocupa a janela em toda fase; antes encolhia no evento e no combate.

## Decisões

- **Combate visto nesta sessão:** vale o combate que esteve em `party.combat` ou cujo `combatEnded` chegou numa resposta, sempre com o host entre os participantes. O fim é guardado (`endedCombat`) porque a ação seguinte troca a resposta e um ajudante pode sobrescrever `lastCombatResult` no mesmo lote.
- **Chefe vencido e recarga:** o REQ-305 pede o mapa ao recarregar; o resumo da dimensão abre direto sobre ele. Rejeitado: reabrir o relatório, que contradiz o REQ-305.
- **Transições durante o combate:** foram para o fim do painel do combate, porque o REQ-61 as exige e o REQ-304 as tira da lateral. A T-336 redesenha esse palco.
- **Entrega de recompensa** ("foi para o inventário") continua na lateral: a spec não pede mudança.
- **Movimento:** o resultado usa a entrada `campaign-reveal` que já existia. Nenhuma animação nova.

## Problemas

- Com o avatar maior, o nome do grupo quebrava em duas linhas a 1280 px e o mapa perdia altura. O nome da dimensão agora quebra primeiro.
- `.campaign button` vencia o `padding: 0` dos equipamentos. O seletor ficou mais específico.
- A recompensa no alto do palco cobria o mapa em `party-montaria`. O painel ficou compacto; em `mount.spec.ts` a zona passou a ser escolhida pelo teclado, porque sai da câmera a 1280×720.

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev`, depois `/grupo/party-os-teimosos`, `/grupo/party-evento-minimo-ok`, `/grupo/party-combat-solo` e `/grupo/party-chefe-final`.

```
npx vitest related --run src/features/party/PartySession.tsx src/features/party/CombatPanel.tsx
npx playwright test tests/e2e/party
```

## Checks

Guarda, tipos, lint, formatação e `npm run test:build` passaram. Unitários afetados: 604 de 604. E2E, suíte inteira: 378 de 379. A falha é `tests/e2e/editor/collections.spec.ts:135`, que omite a aba Habilidades (REQ-273) e já estava registrada no devlog 470.

## Backend

Nenhuma dependência. Contrato sem mudança. Validado só com MSW.

## Commit sugerido

`feat/t-330 combat result on stage and larger equipment and header`
