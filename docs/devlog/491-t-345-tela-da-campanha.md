# 491 — Tela da campanha

2026-12-26 · FEAT-48 · T-345 · SPEC 2.161 → 2.162 · CONTRATO 1.159 (sem mudança) · status: aguardando revisão

## Objetivo

Criar a rota `/jogar/campanha` (REQ-316) com a tabela de jogos da campanha (REQ-317), apontar o "Voltar" do `/novo` para ela e fazer a saída da partida voltar à tela de origem.

## Decisões

Estão na D-181. Para quem continua: a tabela é a mesma `SavedGames`, com a variante `campaign`; `formatPlayTime` (`src/ui/formatPlayTime.ts`) é o formato que a T-346 reutiliza no painel de conclusão.

## Passos

1. Testes em `src/features/play/Campaign.test.tsx`, `src/ui/formatPlayTime.test.ts`, `homeReturn.test.ts` e `tests/e2e/app/campaign.spec.ts`, vermelhos por falta da tela; testes do "Voltar" do `/novo` atualizados.
2. Implementação, `npm run format` e checks.
3. Captura de tela em 1280×720: "Membros" e "Rodada" quebravam no meio da palavra; corrigido em `play.css`.

## Arquivos

- Novos: `src/features/play/Campaign.tsx`, `Campaign.test.tsx`, `src/ui/formatPlayTime.ts`, `formatPlayTime.test.ts`, `tests/e2e/app/campaign.spec.ts`.
- Alterados: `src/App.tsx`, `src/features/home/{SavedGames.tsx,homeReturn.ts,homeReturn.test.ts}`, `src/features/party/{NewGame.tsx,NewGame.test.tsx}`, `src/features/play/play.css`, `tests/e2e/party/{new-game,party-session}.spec.ts`.

## Como verificar

`npm run dev` com `VITE_USE_MOCKS=true`: "Jogar" → "Campanha" mostra "Novo jogo", a tabela "Continuar um jogo" com dez colunas e "Voltar".

## Problemas

- A máquina não tem Python; as edições em lote foram feitas com Node.

## Checks

- Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok.
- Unitários ligados aos arquivos alterados: 634 em 12 arquivos.
- E2E: 210 passaram (`app` e `party`), antes do ajuste de CSS dos cabeçalhos; depois dele rodaram os 2 de `app/campaign.spec.ts`. A suíte inteira não rodou.
- Durante os e2e de `party`, o servidor de dev imprimiu o aviso do React de chave repetida `fixture.gray-harbor`. Não foi investigado.

## Backend

Nenhum aviso: o contrato não mudou. A validação contra a API real é a T-347.

## Commit sugerido

`feat/t-345 campaign screen`
