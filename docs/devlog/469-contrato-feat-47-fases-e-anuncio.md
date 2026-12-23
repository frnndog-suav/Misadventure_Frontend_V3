# 469 — CONTRATO: fases e ataque anunciado (FEAT-47)

2026-12-23 · FEAT-47 · CONTRATO · SPEC 2.138 (sem mudança) · CONTRATO 1.146 · ROADMAP 1.111 · status: aguardando revisão

## Objetivo

Revisar a proposta do backend (CONTRATO v1.145, T-232 do BE) para fases por vida e ataque anunciado dos inimigos, responder às quatro perguntas dele e registrar o acordo.

## Decisões

- FEAT-47 `acordado`, sem mudança de formato nem dos oito cenários. A regra está no README B.30 (c). Só foi corrigida a referência de `domainEvents`, que é da FEAT-21.
- **Comportamento atual e habilidades bloqueadas:** o frontend não pede os campos. Durante o combate, a face da carta mostra comportamento, modificadores e habilidades **impressos**, como já faz com os modificadores, que podem diferir dos efetivos. A tela vai mostrar a fase, o anúncio e o texto das fases, sem calcular o comportamento vigente. Vantagem: nenhum campo a mais. Desvantagem: depois de uma troca, o ícone da face continua com o comportamento impresso. Se o autor quiser o valor vigente na tela, o backend precisa enviá-lo pronto.
- **Restrições confirmadas:** `telegraphed` só com `holder: "enemy"`; Passiva e Canalizada não podem ser anunciadas; listas de critérios da fase recusam vazio e repetição.
- **Ordem de entrega:** ninguém grava `phases` nem `telegraphed: true` em conteúdo antes do alinhamento do frontend.

## Passos

1. `git diff --no-index` das cópias locais contra os arquivos enviados pelo autor: CONTRATO e README só com a FEAT-47 e a B.30 (c); ROADMAP igual.
2. CONTRATO v1.145 e README copiados dos arquivos enviados.
3. Leitura de `src/api/` (`catalog.ts`, `combat.ts`, `parties.ts`, `editor.ts`), `src/lab/editor/cardFormValues.ts`, `src/features/party/` e `src/ui/cards/`.
4. Teste temporário no Vitest, já apagado, com os campos novos nos schemas e no formulário do Editor.
5. Seção marcada `acordado` (CONTRATO v1.146) e linha da FEAT-47 atualizada (ROADMAP v1.111).

## Arquivos

`docs/CONTRATO.md`, `docs/README.md`, `docs/ROADMAP.md`, `docs/devlog/`.

## Como verificar

Em `docs/CONTRATO.md`, a seção FEAT-47 está `acordado` e o histórico termina na v1.146. Nada muda no produto.

## Problemas

Nenhum.

## Checks

Resultado do teste temporário:

- `phase` e `announcement` em `CombatState.enemies[]`: resposta aceita, campos descartados.
- `telegraphed` na habilidade: aceito e descartado, inclusive na lista global.
- `CombatUpdate` de tipo novo: a resposta inteira é recusada, tanto em `combatUpdates` quanto em `domainEvents`.
- `phases`: descartado na leitura da carta e também pelo formulário de inimigo, mesmo quando chega a ele.
- Exportação pela tela: o arquivo baixado sai sem `phases` e sem `telegraphed`.

A suíte não rodou: não houve mudança de código.

## Backend

Aviso de backend dado: levar CONTRATO v1.146 e ROADMAP v1.111. Falta no frontend, a planejar com `/mudar-spec FEAT-47`: schemas (`phases`, `telegraphed`, `phase`, `announcement` e os três `CombatUpdate`, com ausência aceita em recibos antigos), textos das transições, fase e anúncio no painel de combate, fases e habilidade anunciada na carta e no Editor, fixtures do MSW e testes. Depois, validar os oito cenários contra a API real.

## Commit sugerido

`docs/feat-47 agree on enemy phases and telegraphed attack contract`
