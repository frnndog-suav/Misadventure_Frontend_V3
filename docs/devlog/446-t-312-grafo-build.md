# 446 — T-312 — Layout da Build, química, anel da trava, "Como montar" e Esquiva

2026-12-21 · REQ-293 · D-162 · aguardando revisão

## Objetivo

Deixar o grafo de atributos como elemento dominante da etapa Build, com destaque de química, anel da trava e o texto novo de "Como montar"; alinhar o ícone de Esquiva.

## Decisões

- Layout: coluna das builds salvas `minmax(14rem, 18rem)`; o grafo ocupa o resto (`min(40rem, 100%)`), nós de 6rem (antes 4rem) e raio até 16rem.
- Química: classe se o atributo for principal (`essential`/`high`, mesma função do cabeçalho, agora `mainAttributes`) + especializações que o reforçam ou adicionam, na ordem recebida; "A, B e C". Brilho com `--color-accent` (a mesma cor do nome da classe no cabeçalho; não existe token de cor por classe).
- Anel da trava: `span.new-game__lock` com `--lock = min(1, cópias / mínimo)` de `BuildCheck.lockMinimums`, desenhado com `conic-gradient` + máscara, em `--color-focus`. Só exibição; cumprir a trava continua sendo `deckLockMet`/`issues`.
- Esquiva: a causa era a linha implícita da grade de `.modifier-icon` crescer com o glifo alto (124×320), descentralizando-o 12,7px na vertical. `kit.css` agora fixa `grid-template: 100% / 100%`, valendo para todos os ícones de modificador (o número continua no canto inferior direito).

## Arquivos

- `src/features/party/NewGameBuild.tsx`, `src/features/party/NewGame.css`, `src/ui/kit.css`.
- Testes: `src/features/party/NewGame.test.tsx` (3 novos), `tests/e2e/party/new-game.spec.ts` (1 novo; o de REQ-286 passa a procurar o título `h3`).

## Como verificar

- Unitários (de `D:\`): `npx vitest run src/features/party/NewGame.test.tsx -t "REQ-293"`.
- E2E: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/new-game.spec.ts -g REQ-293`.
- Na tela: `/novo` → Guerreiro → Build.

## Checks

client-guard, typecheck, lint, format:check ok; Vitest afetados 557/557; e2e `new-game`, `hud`, `effects`, `resource-icons` 43/43 com MSW; `test:build` ok.

## Backend

Nenhuma dependência: sem mudança de contrato nem do MSW.

Commit sugerido: `feat/t-312 build graph chemistry lock ring and help`
