# 466 — CONTRATO: critérios extras dos inimigos (FEAT-46)

2026-12-23 · FEAT-46 · CONTRATO · SPEC 2.135 (sem mudança) · CONTRATO 1.142 · ROADMAP 1.107 · status: aguardando revisão

## Objetivo

Revisar a proposta do backend (CONTRATO v1.141, T-228 do BE) para `enemyTargetPriorities`, `combatRules.targetPriority` e os critérios `area` e `finisher`, e registrar o acordo.

## Decisões

- FEAT-46 `acordado`, sem mudança de formato nem dos oito cenários. A regra está no README B.30 (b). O backend escolhe alvo e habilidade; o frontend só edita e exibe as listas.
- O cliente de hoje ainda não suporta os campos novos. A correção é do frontend e não muda o contrato:
  - `enemySchema.combatRules` (`src/api/catalog.ts`) é um `z.object` com três campos e descarta `targetPriority` na leitura. O Editor abre a carta sem ele e, ao salvar, apaga a lista.
  - `enemyAbilityPrioritySchema` não conhece `area` nem `finisher`. Uma carta ou configuração com um deles faz a leitura inteira falhar.
  - A chave `enemyTargetPriorities` sozinha é ignorada sem erro, mas ainda não há campo para ela no laboratório.
- Por isso o contrato registra a ordem: ninguém grava os critérios novos antes do alinhamento do frontend.

## Passos

1. `diff` das cópias locais contra os arquivos enviados pelo autor: CONTRATO local na v1.140 e README sem a B.30 (b); ROADMAP igual.
2. CONTRATO v1.141 e README trazidos dos arquivos enviados. As diferenças eram só a FEAT-46 e a B.30 (b).
3. Leitura da edição atual: `src/lab/LabPage.tsx` (listas por vírgula, PATCH com os quatro perfis) e `src/lab/editor/` ("Regras de combate" em JSON, com erros dos campos filhos).
4. Teste temporário no Vitest, já apagado, com os campos novos nos schemas e no caminho ler → formulário → salvar.
5. Seção marcada `acordado` (CONTRATO v1.142) e linha da FEAT-46 atualizada (ROADMAP v1.107).

## Arquivos

`docs/CONTRATO.md`, `docs/README.md`, `docs/ROADMAP.md`, `docs/devlog/`.

## Como verificar

Em `docs/CONTRATO.md`, a seção FEAT-46 está `acordado` e o histórico termina na v1.142. Nada muda no produto.

## Problemas

O pedido dizia que CONTRATO e README já estavam copiados, mas as cópias do repositório eram as anteriores. Resolvido no passo 2.

## Checks

Teste temporário: `targetPriority` some na leitura e no salvamento; carta e configuração com `finisher` são recusadas; `enemyTargetPriorities` é ignorada sem erro. O formulário em si preserva a lista quando a recebe. A suíte não rodou: não houve mudança de código.

## Backend

Aviso de backend dado: levar CONTRATO v1.142 e ROADMAP v1.107. Falta no frontend, a planejar com `/mudar-spec FEAT-46`: REQ, schemas, fixture e handler do MSW, listas de alvo e critérios novos no laboratório, preservação no Editor e testes. Depois, validar os oito cenários contra a API real. O cenário 4 (perfil extra) só dá para rodar por HTTP, porque a tela não envia outros perfis.

## Commit sugerido

`docs/feat-46 agree on enemy target criteria contract`
