# 493 — Validação da FEAT-48 na API real

2026-12-27 · FEAT-48 · T-347 · SPEC 2.163 → 2.164 · CONTRATO 1.160 (cópia do backend) · ROADMAP 1.128 · status: aguardando revisão

## Objetivo

Rodar os doze cenários da FEAT-48 contra o backend real, com o MSW desligado.

## Decisões

- `playTimeSeconds` da conclusão passa a ser obrigatório no schema. A tolerância à ausência era provisória (D-179 item 2).
- A FEAT-48 continua `implementado (BE)`, e a T-347, aberta, até passarem o cenário 11 e a parte do 1 com `fixture-next` em rascunho.
- ROADMAP: os dois lados escreveram uma versão 1.127. A 1.128 junta as duas; o backend precisa copiá-la.

## Passos

1. Cópia do CONTRATO v1.160 e junção do ROADMAP.
2. Cenários por HTTP com um script de Node, com as esperas reais do contrato, nas campanhas indicadas pelo backend.
3. Telas com um script do Playwright, em 1280×720, numa campanha criada para isso (`16c3170f-11b3-4318-971b-d5fbdb6cec28`, com um Fragmento doado pelo laboratório). Os e2e do projeto não rodam nesse modo, porque dependem das fixtures do MSW.
4. Teste do campo obrigatório, visto falhar, e mudança do schema.

## Resultado por cenário

Backend em `http://localhost:3333`, health 1.160.

| # | Resultado |
| --- | --- |
| 1 | Passou com as duas dimensões publicadas. Falta com `fixture-next` em rascunho. |
| 2 | Passou. |
| 3 | Passou: 40 s, com `savedAt` e `revision` iguais. |
| 4 | Passou: continua 40 depois de 5 min sem avisos. |
| 5 | Passou: 61 s entre avisos não somam. |
| 6 | Passou: 60 s ao encerrar; o `active` seguinte recebe 409 `PARTY_SESSION_NOT_ACTIVE`. |
| 7 | Passou: 400 `PLAY_TIME_INVALID` e 404 `PARTY_NOT_FOUND`. |
| 8 | Passou: 40 s no resumo, no POST e no GET; "Segunda Dimensão" com 0 s. |
| 9 | Passou: dois 204; o resto do resumo não muda. |
| 10 | Passou: recibo igual, com 5 s antes e `null` depois. |
| 11 | Falta: exige o backend com `fixture-next` em rascunho. Campanha `28182509-cf50-446b-b3c0-a80841d078d2`, ainda intacta. |
| 12 | Passou. |

Nas telas:

- `/jogar` mostra a ordem da campanha; `/jogar/campanha`, as dez colunas, sem rolagem horizontal.
- A partida envia `active` depois da abertura e a cada 30 s, e `paused` ao ficar oculta: 65 s contados.
- O painel mostra "Tempo na dimensão: 1 min". "Continuar" envia `acknowledge`, e a API passa a `null`. Ao recarregar, o painel volta sem a linha do tempo.
- "Encerrar sessão" volta à tela da campanha. O `paused` da saída recebe 409 e nada aparece, como previsto na D-182 item 4.

## Arquivos

- `src/api/parties.ts`, `src/api/gameMode.test.ts`, `src/api/dimensionCompletion.test.ts`, `src/features/party/TurnOverlay.test.tsx`.
- `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md`, `docs/devlog/`.

## Como verificar

```powershell
$env:VITE_USE_MOCKS='false'; $env:VITE_API_URL='http://localhost:3333'; npm run dev
```

## Problemas

- Um save antigo ("sdasd") aparece em sessão com "—" na dimensão. Ele usa a coleção `base`, que não está no conteúdo que o backend carregou agora.
- As campanhas `7096f788…`, `95103938…` e `0185ee3d…` foram consumidas. A `16c3170f…` ficou no servidor.

## Checks

- Tipos, lint de `src/api` e guarda: ok. Build não rodou.
- Unitários ligados aos arquivos alterados: 1773 de 1782 na rodada junto com os e2e. Duas falhas vinham do campo agora obrigatório, em dados de teste sem ele (corrigidas). As outras sete, em `LabPage` e `CardForm`, foram estouros de tempo e passaram ao repetir sem os e2e: 111 de 111 em quatro arquivos e 32 de 32 em `CardForm` (só REQ-194 e REQ-312). O `LabPage` é lento: essa repetição levou 7 min.
- E2E de todas as áreas, com MSW: 406 de 410. Três falhas são as já descritas no devlog 489 (REQ-49, REQ-164 e REQ-257, no editor) e se repetem isoladas. A quarta, `party-session.spec.ts:775` (REQ-307), passou nas três repetições isoladas; a causa não foi investigada.

## Backend

Depende do backend: reiniciar com `fixture-next` em rascunho para o cenário 11 e o resto do 1.

## Commit sugerido

`feat/t-347 feat-48 validation against real backend`

## Revisão 2026-12-27 — sucessora em rascunho

SPEC 2.165 · CONTRATO 1.161 · ROADMAP 1.129. O backend voltou no mesmo banco, com `fixture-next` em rascunho (health 1.160). Com isso, os doze cenários passaram e a FEAT-48 está `validado`.

| # | Resultado |
| --- | --- |
| 1, rascunho | Passou: 200 só com `fixture.test-dimension`. |
| 11 | Passou na campanha `28182509…`: save `frozen`, `currentDimension: null`, `completedDimensionCount: 1` e 20 s no resumo, iguais no POST e no GET. Dois `acknowledge` com 204; depois, `null`. |

Na tela, com a campanha `4ee4be0b-d0c4-4f20-8e21-3c1ea770a2fa`, criada para isso e que ficou no servidor: o painel diz que o save ficou congelado; "Continuar" apaga o tempo e volta a `/jogar/campanha` com "Save congelado."; a linha mostra "—" nas três colunas da dimensão, sem "Continuar". `/jogar` lista só a "Dimensão de Teste".

Nenhum código mudou nesta revisão. O build de release, que faltava, passou, com o laboratório ausente do `dist/`.

Commit sugerido: `docs/t-347 feat-48 validated against real backend`
