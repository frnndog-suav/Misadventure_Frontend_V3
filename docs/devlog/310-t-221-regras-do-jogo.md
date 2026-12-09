# 310 — T-221: regras do jogo

**Data:** 2026-12-09 · **Spec:** v2.11 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-226: rota `/regras` com a Parte I do README (sumário e âncoras), "Regras" na tela inicial e no Menu da partida, e as citações do README nos "?" como links que abrem o modal das regras na seção. Apagar `FIXES/`.

## O que foi feito
- `npm i marked` (^18.4.1, autorizada na D-108).
- `src/ui/rules/`: `citations.ts` (`splitRuleCitations`), `rulesDocument.ts` (`buildRules`), `RulesBody.tsx` (carregado sob demanda, com o README via `?raw`), `RulesText.tsx`, `RulesModal.tsx`, `rules.css`.
- `src/ui/HelpBadge.tsx`: texto com citação → popover por clique com links "Regras N" e o modal; sem citação, o tooltip de antes.
- `src/features/rules/RulesPage.tsx`, rota `regras` em `src/App.tsx`, link "Regras" na tela inicial e no Menu (`PartySession.tsx`).
- `scripts/check-release-build.mjs`: ignora o chunk `RulesBody-*.js` (texto do README).
- `FIXES/` apagada.
- Testes novos: `citations`, `rulesDocument`, `RulesText`, `CitedHelp`, `RulesPage`, `App` e `PartySession` (REQ-226); e2e `tests/e2e/rules/rules.spec.ts`.
- Testes adaptados ao REQ-226: `CardForm.test.tsx` (helper `helpText`: tooltip ou popover), `App.test.tsx` (ordem dos links da tela inicial), e2e REQ-204 e REQ-224 de `card-form.spec.ts` (clique no "?" com citação).

## Decisões
D-116.

## Problemas
- No Git Bash o Vitest falha com "failed to find the current suite" (caixa da letra do drive); rodar pelo PowerShell.
- O `.env.development.local` local desliga os mocks; os e2e rodaram com `VITE_USE_MOCKS=true` e `VITE_API_URL` no ambiente do processo.
- Na primeira subida depois do `npm i`, o Vite reotimiza as dependências e recarrega a página: o primeiro e2e pode falhar; a segunda rodada passa.
- O build de release reprovava porque o texto do README cita "Laboratório"; o autor escolheu ignorar só o chunk das regras.
- `REQ-194` do CardForm segue oscilando com a carga (já registrado na 309).

## Checks
format, lint, typecheck, client-guard, unitários de `src/ui`, `src/features/rules`, `App`, `PartySession` e `CardForm` (verdes; REQ-194 oscila), e2e `rules`, `app`, `settings` e `card-form` (verdes), `test:build` (REQ-05 ok).

## Commit sugerido
`feat/t-221 game rules page and rule links in help`
