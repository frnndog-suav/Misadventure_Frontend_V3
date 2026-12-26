# 489 — Cliente e fixtures da FEAT-48

2026-12-26 · FEAT-48 · T-343 · SPEC 2.159 → 2.160 · CONTRATO 1.159 (sem mudança) · status: aguardando revisão

## Objetivo

Dar às telas da FEAT-48 (T-344 a T-346) o acesso ao contrato: dimensões do catálogo, campos novos do save e da conclusão, aviso de tempo e resumo visto. Nenhuma tela muda nesta etapa.

## Decisões

Estão na D-179. As que mais importam para quem continua:

- **Campos novos do save são obrigatórios**, como no contrato. Até o backend entregar a FEAT-48, "Seus jogos" mostra erro contra a API real.
- **`playTimeSeconds` da conclusão aceita ausência como `null`**, para a partida abrir no backend atual. A tolerância sai na T-347.
- **`sendPlayTime` e `acknowledgeDimensionCompletion` são funções**, não hooks. Quem decide quando enviar é a T-346.
- **`keepalive` em todo aviso**, por um quinto parâmetro opcional de `requestJson`.

## Passos

1. Testes em `src/api/gameMode.test.ts`, vermelhos por falta da implementação.
2. Schemas e funções em `src/api/catalog.ts` e `src/api/parties.ts`; `keepalive` em `src/api/http.ts`.
3. Fixtures e handlers do MSW.
4. Revisão pelo `spec-reviewer`. Dois bloqueantes corrigidos: "Os Teimosos" tinha tempo diferente de 0 (cenário 2), e os saves de chefe final saíam na lista com a dimensão errada. O teste do REQ-317 agora confere os dois casos.

## Arquivos

- `src/api/`: `catalog.ts`, `parties.ts`, `http.ts`, `gameMode.test.ts` (novo).
- `src/mocks/`: `catalogFixtures.ts`, `partyFixtures.ts`, `dimensionCompletionFixtures.ts`, `handlers.ts`.
- `src/features/home/SavedGames.test.tsx`: os campos novos no save de exemplo.
- `src/lab/editor/CardPreview.tsx`: só formatação. O arquivo já estava fora do Prettier, e `npm run format` o ajustou.

## Como verificar

`npx vitest run src/api/gameMode.test.ts`, a partir de `D:\` maiúsculo: 13 testes. No navegador, com `VITE_USE_MOCKS=true`, `fetch('/catalog/dimensions')` devolve as duas dimensões, e a inicial continua igual.

## Problemas

- **Três e2e do Editor já falhavam antes desta etapa.** Conferido servindo o commit `8fe1cb5` sem estas mudanças: mesmas falhas. Ficaram como estão, por estarem fora do escopo:
  - `editor/card-form.spec.ts:515` (REQ-49): não acha "Tipo de zona do deck 1";
  - `editor/collections.spec.ts:135` (REQ-164): o teste não espera a aba "Habilidades";
  - `editor/combat-card.spec.ts:92` (REQ-257): o corpo da carta não tem mais rolagem.
- **Testes no limite do tempo.** Com a máquina carregada, `LabPage.test.tsx` (REQ-56, limite de 40 s) e `CardForm.test.tsx` (REQ-312, limite de 5 s) estouram. Isolados, passam; o do REQ-56 leva cerca de 39 s.
- No PowerShell, `$env:VITE_API_URL=''` apaga a variável, e o Vite usa a do `.env.development.local`. Para servir o e2e à mão, use o bash.

## Checks

- Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok.
- Unitários: todos passaram, os dois do limite de tempo só isolados.
- E2E: 403 testes; 396 passaram na rodada completa e 4 na repetição isolada; 3 falham, como antes da etapa.

## Backend

Nenhum aviso agora: o contrato está acordado e não mudou. A entrega da FEAT-48 no backend é esperada na T-347.

## Commit sugerido

`feat/t-343 feat-48 client and fixtures`
