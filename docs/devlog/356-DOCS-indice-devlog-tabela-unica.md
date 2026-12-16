# DOCS — Índice do devlog numa tabela só

- ID: DOCS (fora das tarefas)
- FEAT: nenhuma
- Data: 2026-12-16
- Status: aguardando revisão
- Spec e contrato: sem mudança

## Objetivo

Corrigir os 2 testes REQ-179 de `src/lab/LabHub.test.tsx`, que falhavam desde o commit `65da9c7`.

## Causa

Desde a fundação, a tabela do índice estava partida. As entradas 000 a 018 ficavam em "## Índice", e as 019 em diante foram coladas logo depois do item 5 da lista de "## Como replicar", sem linha em branco.

Enquanto essas linhas começavam em `|`, a linha do tempo do laboratório (`src/lab/LabTimeline.tsx`, regex `^\| (\d+) \|`) lia todas. No `65da9c7`, o Prettier tratou as linhas como continuação do item 5 da lista e as recuou com 3 espaços. A partir daí, a linha do tempo só mostrava as 19 primeiras entradas, e a 220 ("Modais de efeitos e habilidades"), que o teste procura, sumiu.

## Decisão

Corrigir a origem, o índice, e não afrouxar a regex. Aceitar recuo na regex esconderia o índice quebrado.

## Passos

- Um script de uso único (no scratchpad, não versionado) moveu as linhas de volta para a tabela de "## Índice", sem recuo e sem mudar o conteúdo: 357 linhas antes e depois.
- `npx prettier --write docs/devlog/README.md`
- A skill `/registrar-etapa` (passo 6) agora diz que a linha nova vai no fim da tabela, antes de "## Como replicar".

## Arquivos

- `docs/devlog/README.md`
- `.claude/skills/registrar-etapa/SKILL.md`

## Checks

- `npx vitest run src/lab/LabHub.test.tsx`: 3 de 3 passam.
- `npx vitest run src/lab`: 524 de 525 passam. A falha foi em `EditorPage.test.tsx` (REQ-19, "criar coleção"), por tempo, com a suíte inteira em paralelo. O arquivo sozinho passou duas vezes, 55 de 55.

## Backend

Nenhuma dependência.

## Commit sugerido

`docs/fix devlog index split table`
