# 444 — T-310 — Ordem alfabética, divisores e proporção dos ícones

2026-12-21 · REQ-291 · D-162 · aguardando revisão

## Objetivo

Na etapa Classe do Novo jogo: classes em ordem alfabética do nome, divisor fino entre as especializações e ícones de atributo sem esticar (a imagem de Sabedoria tem 279×180).

## Decisões

- Ordem: `toSorted` com `localeCompare('pt-BR', { sensitivity: 'base' })` sobre `name`, só na exibição (D-162).
- O `<hr aria-hidden>` fica dentro do `<li>` (primeiro filho, do 2º em diante), porque `<hr>` direto em `<ul>` é HTML inválido. Não há divisor antes da primeira nem depois da última.
- Proporção: `.attribute-icon img` em `src/ui/kit.css` com 2rem × 2rem e `object-fit: contain` (antes só os atributos `width`/`height` do `<img>`). `.new-game__art` já tinha `object-fit: contain` em `NewGame.css`; nada a mudar.
- O teste REQ-29 fixava "ordem recebida"; passou a esperar a ordem alfabética (Guerreiro antes de Ladino), pois o REQ-291 o substitui.

## Arquivos

- `src/features/party/NewGameClass.tsx`, `src/features/party/NewGame.css`, `src/ui/kit.css`.
- `src/features/party/NewGame.test.tsx` (2 testes do REQ-291; REQ-29 ajustado), `tests/e2e/party/new-game.spec.ts` (1 e2e).

## Como verificar

- Unitários (de `D:\`): `npx vitest run src/features/party/NewGame.test.tsx`.
- E2E: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/new-game.spec.ts`. Se houver um `npm run dev` na 5173 apontando para o backend real, o Playwright o reaproveita e os testes falham; use uma config temporária em outra porta com `--bypass-lock`.
- Na tela: `/novo`, etapa Classe: lista em ordem alfabética; Guerreiro mostra divisores entre as especializações.

## Problemas

Mesmo caso do devlog 443: servidor do autor na 5173 reaproveitado (10 falhas sem relação). Resolvido com config temporária na porta 5199, apagada depois. Resultado: 19/19.

## Checks

Vitest `NewGame.test.tsx` 64/64; typecheck, lint e format:check ok; e2e `new-game.spec.ts` 19/19 com MSW.

## Backend

Nenhuma dependência: sem mudança de contrato nem do MSW.

Commit sugerido: `feat/t-310 alphabetical classes, spec dividers and icon proportion`
