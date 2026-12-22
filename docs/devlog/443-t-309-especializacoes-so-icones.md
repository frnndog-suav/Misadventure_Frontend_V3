# 443 — T-309 — Especializações só com ícones e ajuda no título

2026-12-21 · FEAT-39 · REQ-290 · D-161 · aguardando revisão

## Objetivo

Na etapa Classe do Novo jogo, o autor achou "Reforça:" e "Adiciona:" vagos. Os rótulos saíram: cada especialização mostra uma linha só de ícones, com o nome do atributo embaixo. O título "Especializações" ganhou um "?" que explica o que é uma especialização, como ela é obtida e a trava do deck (README 8.2 e 8.3).

## Decisões

- D-161: o agente propôs manter os rótulos com texto mais claro e tooltip, para não perder a diferença do README 8.5. O autor escolheu só os ícones, ciente de que a diferença some. Isso revê a parte da D-159 e da D-160 que mantinha os rótulos.
- O tooltip não traz números de regra. O "4" ("qual das 4 da classe") saiu a pedido do autor, porque outras dimensões podem ter especializações exclusivas (README 8.5).
- Propostas do agente, registradas no REQ-290:
  - a linha mostra primeiro os atributos de reforço e depois os adicionais;
  - um atributo repetido aparece uma vez (`new Set`);
  - o grupo tem o nome acessível "Atributos de <especialização>";
  - sem atributos, a linha não aparece.

## Arquivos

- `src/features/party/NewGameClass.tsx`:
  - `SpecializationAttributes` foi removido e virou uma linha única dentro de `SpecializationEntry`;
  - novo texto `specializationsHelp`;
  - `HelpBadge` no `h3` "Especializações".
- `src/features/party/NewGame.css`: removida a regra `.new-game__spec-attributes`, que ficou sem uso.
- `src/features/party/NewGame.test.tsx`: os testes de rótulo do REQ-288 e do REQ-289 viraram 3 testes do REQ-290 (linha única, atributo repetido e linha vazia, tooltip). Importa `classesFixture`.
- `tests/e2e/party/new-game.spec.ts`: o grupo da primeira especialização mostra "Resistência"; "Reforça" não aparece; o "?" de Especializações mostra "missão de provação".

## Como verificar

- Unitários: `npx vitest run src/features/party/NewGame.test.tsx` (de `D:\`).
- E2E: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/new-game.spec.ts`.
- Na tela: `/novo` com o MSW, etapa Classe, Guerreiro. O Cavaleiro mostra os ícones Resistência e Sabedoria sem rótulo, e o "?" ao lado de "Especializações" mostra o tooltip.

## Problemas

A primeira rodada do e2e teve 4 falhas que não têm relação com a tarefa: criar grupo, galeria com 18 avatares e o aviso de grupo de 1.

- **Causa:** já havia um `npm run dev` do autor na porta 5173 apontando para o backend real, e o `reuseExistingServer: true` reaproveitava esse servidor.
- **Solução:** sem mexer no servidor do autor, rodei o e2e com uma config temporária no scratchpad (porta 5174, `npx vite --port 5174 --strictPort --bypass-lock`, `VITE_USE_MOCKS=true`). A config não fica no repositório.
- **Resultado:** 18/18.

## Checks

- Vitest: `NewGame.test.tsx` 62/62.
- `typecheck`, `lint`, `client-guard --all`, `format:check` e `test:build` (laboratório ausente) ok.
- E2E `new-game.spec.ts`: 18/18 com o MSW.

## Backend

Nenhuma dependência: sem mudança de contrato nem do MSW.

Commit sugerido: `feat/t-309 specialization icons only and help badge`
