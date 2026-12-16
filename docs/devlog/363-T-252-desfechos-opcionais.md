# T-252 — Desfechos opcionais na carta de combate

- ID: T-252 (REQ-255, D-137)
- FEAT: FEAT-13, FEAT-20 (aditivo de contrato 1.92, `implementado (BE)` na 1.94)
- Data: 2026-12-16
- Status: validado (CONTRATO 1.95)
- Spec: v2.49 · Contrato: v1.94 (sem mudança)

## Objetivo

Coisa boa e coisa ruim do evento de combate passam a ser opcionais (README 14.1, B.26 AA2): o bloco vazio não aparece e o formulário aceita os campos em branco.

## Decisões

- Vazio = texto em branco (só espaços conta) e sem passos. Helper `isEmptyOutcome` em `src/ui/cards/outcome.ts`.
- Formulário (`combatOutcome` em `cardFormValues.ts`): em branco sem passos → `{ text: "", steps: [] }`; texto sem passos definidos → só `{ text }` (como antes); em branco com passos → enviado, o backend responde `CONTENT_INVALID` no campo. Evento aleatório inalterado (os dois obrigatórios).
- Prévia do combate sem "…" nos desfechos em branco.
- Correção encontrada: `cardIdsOf` (`PartySession.tsx`) não pedia a carta do `lastCombatResult`, então o relatório de combate (REQ-253) só mostrava a carta por acaso. Uma linha. Sem ela o critério do relatório não seria observável.
- MSW: carta `fixture.executable-wolves-no-bad` (coisa ruim vazia) e cenário `party-combat-no-bad`.

## Arquivos

- `src/ui/cards/outcome.ts` (novo), `CombatEventFace.tsx`, `CombatEventCard.tsx`, `parts.tsx`
- `src/lab/editor/cardFormValues.ts`
- `src/features/party/PartySession.tsx`
- `src/mocks/combatFixtures.ts`, `src/mocks/handlers.ts`
- Testes: `CombatEventFace.test.tsx`, `CombatEventCard.test.tsx`, `CardForm.test.tsx`, `cardFormValues.test.ts`, `CombatPanel.test.tsx`; e2e `tests/e2e/editor/combat-card.spec.ts`, `tests/e2e/party/combat-card.spec.ts`

## Como verificar

Ver o roteiro de testes da entrega. Os e2e rodam com `VITE_USE_MOCKS=true` no ambiente quando o `.env.local` tem `false`.

## Checks (2026-12-16)

Unitários de `src/ui/cards`, `src/lab/editor` e `src/features/party`: 897 passam. E2E de `tests/e2e/party` e `tests/e2e/editor`: 238 passam. `typecheck`, `lint`, `format:check` e guarda de `src/` limpos.

## Backend

Aditivo já `implementado (BE)`. Falta validar os cenários de nocaute e de tela contra o backend real (ver devlog 361).

## Commit sugerido

`feat/t-252 optional combat outcomes in card face and form`

## Validação contra o backend real (2026-12-16)

Backend em `http://localhost:3333`, MSW desligado, coleções temporárias `t252val`, `t252imp` e `t252ui` (apagadas no fim). Scripts só no scratchpad.

- Cenário 1 — passou. `combatEvent` com `badOutcome` `{ "text": "" }` e `{ "text": "", "steps": [] }`: `201`, publicar `200`; o export devolve `{"text":""}`. Na tela (Editor, prévia), "Coisa ruim" some e "Coisa boa" fica; salvar com o campo em branco → "Carta salva.".
- Cenário 2 — criar/publicar com `goodOutcome` vazio passou (`201`/`200`). Vencer o combate **não rodado**: o laboratório não tem como forçar a carta de combate numa partida.
- Cenário 3 — passou. Texto vazio com passo → `400 CONTENT_INVALID`, `badOutcome.text` e `goodOutcome.text`, «Texto obrigatório quando há passos.». Na tela, o erro aparece no campo "Coisa ruim" (passo "Comprar recompensas" adicionado pelo diálogo).
- Cenário 4 — passou. Import com desfecho vazio → `201` (`cardCount: 1`); com texto vazio e passos → `400`, `cards.0.card.badOutcome.text`.
- Cenário 5 (nocaute) — **não rodado**: pede uma partida conduzida até o nocaute com buff ativo; sem atalho no laboratório.
- Cenário 6 — passou. Evento aleatório com `badOutcome` `{ "text": "", "steps": [] }` → `400 CONTENT_INVALID` (`badOutcome`, «Entrada inválida»); o controle com desfecho preenchido → `201`.
- `GET /health` respondeu `contractVersion: "1.89"`, não 1.94 (o retorno colado dizia 1.94).

Seção não marcada `validado`: faltam os cenários 2 (vitória) e 5.

Retorno 2026-12-16 (SPEC-BACKEND T-196, spec BE 1.78): vitória com `goodOutcome` vazio e nocaute (combate e `loseLife` de evento; Tônico de Força removido, debuff e Armadura do Guardião mantidos) cobertos por testes do caso de uso `take-party-action`, sem mudar código de produção. Por decisão do autor, não se validam pelo frontend. Aditivo `validado` no CONTRATO 1.95.

Retorno 2026-12-16: o "1.89" vinha de um backend antigo no ar (o código estava em 1.94 desde o commit BE `ebaa3f6`). Conferido aqui: `GET http://localhost:3333/health` → `{"status":"ok","contractVersion":"1.95"}`. Nada pendente.
