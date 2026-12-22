# 448 — T-314 — Destaque de interação e mini menu

2026-12-22 · REQ-296 · D-163 · aguardando revisão

## Objetivo

Contornar as cartas da mesa com interação disponível agora para o host e abrir, ao clicar (ou Enter/Espaço), um mini menu com um botão por interação, a partir das listas prontas do backend.

## Decisões

- Onde fica a "carta" (critério novo no REQ-296): zona = botão da peça; equipamento = espaço do visualizador "Equipamentos em uso"; inventário = linha do modal "Inventário"; montaria = título "Montaria: {nome}" do mesmo modal (focável quando tem destaque). O título não foi dividido em botão porque os testes do REQ-84 leem o texto direto do título.
- Nome acessível: na zona, texto oculto ", tem ação" no fim do conteúdo; na linha, no espaço e no título, `aria-label` com o texto mais ", tem ação".
- "Há ações na zona" = ao menos um botão do popover do REQ-139 (`hasHereActions` espelha as condições de `HereActions`; o controle de troca não conta).
- Mini menu = `Popover` (REQ-137) com os mesmos controles: `EffectActivation` com o botão "Ativar efeito {n}" e `AbilityControl` (extraído de `PrepareAbilities`) com "Usar {nome}". Pagamento e amplificação são os mesmos passos. Fecha ao enviar, com Esc ou clique fora, e o foco volta à carta. Na zona, o mini menu continua sendo o popover existente.
- Só com `prepare` em `availableActions` e fora do combate (mesma condição do `hostPrepare`).
- Cor nova `--color-interaction` (verde-água), distinta do dourado da zona atual.

## Arquivos

- Novos: `src/features/party/interaction.tsx` (hook `useInteractionMenu`, sufixo), `interaction.css`.
- Alterados: `PartySession.tsx`, `PartyMap.tsx`, `EquipmentViewer.tsx`, `CombatPanel.tsx`, `EffectsPanel.tsx`, `src/ui/tokens.css`.
- Testes: `PartySession.test.tsx` (5 novos, `REQ-296`), `tests/e2e/party/interaction.spec.ts` (2 novos).

## Como verificar

- Unitários (de `D:\`): `npx vitest run src/features/party/PartySession.test.tsx -t "REQ-296"`.
- E2E: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/interaction.spec.ts`.
- Na tela: `/grupo/party-com-efeitos`, `/grupo/party-montaria`.

## Problemas

- O lint (`react-refresh/only-export-components`) não aceita hook e componente no mesmo arquivo: o hook ficou em `interaction.tsx`, sem componentes exportados.
- E2E `tests/e2e/party`: 135 ok; `solo-layout` (2) falha também sem esta tarefa; `amplify` e `helper-presentation` falharam uma vez sob carga e passaram ao rodar de novo.

## Checks

typecheck, lint, format, guarda de `src/` ok; Vitest relacionados 588/588; `test:build` ok.

## Backend

Nenhuma dependência: usa `moveTargets`, `activatableEffects`, `usableAbilities` e `availableActions`, já validados.

Commit sugerido: `feat/t-314 interaction highlight and mini menu`
