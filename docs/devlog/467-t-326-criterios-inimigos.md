# 467 — T-326: critérios extras dos inimigos no cliente (FEAT-46)

2026-12-23 · T-326 · REQ-60, REQ-161, REQ-162 · D-169 · SPEC 2.137 · CONTRATO 1.143 · ROADMAP 1.109 · status: aguardando revisão

## Objetivo

Ler e regravar `combatRules.targetPriority` sem apagar, aceitar `area` e `finisher`, editar `enemyTargetPriorities` no laboratório e preparar a validação integrada (T-327).

## Decisões

- Quadro "Prioridades de alvo dos inimigos" na aba "Comportamento", com listas por vírgula como as de habilidade, e rótulos "Alvo: …" para não repetir nomes (D-169).
- `enemyTargetPriorities` é opcional no schema, sem padrão inventado: numa API anterior à v1.143 o quadro some (D-169).
- As ajudas de habilidade deixam de citar o alvo, que agora é configurável. O alvo padrão está na ajuda dos campos de alvo.
- O Editor não mudou: o campo JSON já preservava a lista; quem a descartava era o schema de leitura.

## Passos

1. CONTRATO v1.143 e ROADMAP v1.108 copiados de `D:\Github\Misadventure_Backend_V3\docs`, só leitura lá. Os anexos do autor eram as versões 1.142 e 1.107.
2. Spec: REQ-60, REQ-161 e REQ-162 alinhados, D-169, T-326 e T-327.
3. Testes escritos e vistos falhando; depois schemas, fixture, handler, ajuda e quadro.
4. ROADMAP v1.109: FE da FEAT-46 `em andamento`.

## Arquivos

`src/api/catalog.ts`, `src/api/labConfig.ts`, `src/mocks/fixtures.ts`, `src/mocks/handlers.ts`, `src/lab/configHelp.ts`, `src/lab/LabPage.tsx`, testes de `labConfig`, `LabPage`, `CardForm` e `cardFormValues`, `tests/e2e/lab/lab.spec.ts` e `docs/`.

## Como verificar

`npm run dev` com `VITE_USE_MOCKS=true`, em `/lab/configuracoes?aba=comportamento`: em "Alvo: Agressivo", salvar `knockoutChance, healer, lowestDefense`; tentar vazio, `healer, healer` e `nope`; restaurar os padrões.

## Problemas

- A API em `http://localhost:3333` responde `contractVersion: 1.139`: o contêiner foi criado às 10:42, antes do commit da FEAT-46 no backend (11:39). Nenhum cenário foi validado.
- Com cinco processos do Vitest juntos, um teste do REQ-56 em `LabPage.test.tsx` passou do limite de 40 s. Isolado passou, e a metade do arquivo em que ele está passou inteira ao repetir em três partes.
- `tests/e2e/editor/collections.spec.ts:135` (REQ-164 e REQ-170) falha sempre: espera três abas no Editor e a tela tem quatro, com "Habilidades". A tela e o teste não mudaram nesta tarefa. Fica para uma tarefa própria.

## Checks

Tipos, lint, guarda e build de release sem erro. Unitários: a suíte inteira passa, contando a repetição acima (1 ignorado). E2E: suíte inteira com MSW, 368 passaram e 1 falhou, sem relação com esta tarefa (veja Problemas).

## Backend

Aviso de backend dado: recriar a imagem com a FEAT-46 e devolver a API na v1.143. Depois, T-327 com os oito cenários.

## Commit sugerido

`feat/t-326 enemy target and ability criteria in the client`
