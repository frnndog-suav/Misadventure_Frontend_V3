---
name: testar
description: Roda só os testes afetados pelo que mudou, uma vez, em segundo plano e em paralelo - unitários dos arquivos alterados e os arquivos e2e da tela tocada. A suíte inteira só roda com "tudo", pedida pelo autor. Use no fim de cada tarefa (a /tarefa e a /checar chamam) ou quando o autor pedir para rodar os testes.
argument-hint: (vazio) | <área> | tudo
---

# /testar

Pedido: **$ARGUMENTS** (vazio = o que mudou; nome de área = só ela; `tudo` = suíte inteira).

## Regras (decisão do autor, 2026-12-29)

1. **Só o afetado.** Rode o menor conjunto que prova que a mudança funciona e não quebrou quem depende dela. Mudança pequena, poucos testes.
2. **Uma vez, no fim.** Não rode testes a cada edição. Durante a implementação, só o teste novo ou o que falhou (`-t "<nome>"`).
3. **Não repita.** Um resultado verde vale até mudar um arquivo que ele cobre. `/checar`, revisão, subagentes e commit reaproveitam o resultado. Depois de uma correção, rode só o que falhou e o que a correção tocou.
4. **A suíte inteira só roda quando o autor pede.** Se achar que ela é necessária, diga por quê e pergunte.
5. **Sem pedir e sem travar.** Os testes afetados rodam sem aprovação, em segundo plano (§4).
6. **Saída curta.** Mostre o total e as falhas, nunca a lista do que passou.

## 1. O que mudou

`git diff --name-only HEAD` e `git ls-files --others --exclude-standard`, só com os arquivos desta tarefa.

**Não rodam nada:** `docs/**`, `*.md`, `.claude/**`, comentários e formatação. Exceção: mudança na **estrutura** (títulos, tabelas) do `docs/README.md` roda `src/ui/rules/rulesDocument.test.ts`; na do `docs/DESIGN-SYSTEM.md`, `src/lab/designSystem`. Se só sobrou isso, diga "nenhum teste afetado" e pare.

## 2. Unitários

| Mudou                                                                | Rode                                                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Só um teste                                                          | ele mesmo                                                                                         |
| Um componente ou módulo                                              | o teste vizinho (`x.test.ts`, `x.*.test.ts`) e o de quem o usa diretamente, se o que ele vê mudou |
| Módulo compartilhado (`src/ui/`, `src/api/`, `src/mocks/`, rótulos)  | o teste vizinho e os que citam o que mudou (Grep pelo nome); o `typecheck` cobre os outros usos   |
| Configuração ou dependência (`package.json`, `vite.config.ts`, …)    | `typecheck`, build e um teste de cada tipo; ofereça a suíte inteira ao autor                      |

- `npx vitest run <arquivos> --reporter=dot`. Em arquivo grande, limite aos casos com `-t`.
- `npx vitest related --run` só quando poucos arquivos dependem do alterado: num módulo compartilhado ele puxa quase a suíte inteira.
- No Windows, a pasta atual precisa ter a letra do drive maiúscula (`D:\`), senão nenhum teste roda.

## 3. E2E

Só quando muda o que o jogador **vê ou faz** numa tela. Lógica já coberta por unitário não roda e2e. Escolha o **arquivo** do fluxo tocado, não a pasta:

| Área (`tests/e2e/`) | Arquivos que a afetam                                                     |
| ------------------- | ------------------------------------------------------------------------- |
| `app`               | `src/App.tsx`, `src/main.tsx`, `src/features/home/`, `src/features/play/` |
| `party`             | `src/features/party/`                                                     |
| `editor`            | `src/lab/editor/`                                                         |
| `lab`               | o resto de `src/lab/`                                                     |
| `rules`             | `src/features/rules/`, `src/ui/rules/`                                    |
| `settings`          | `src/features/settings/`                                                  |

- `npx playwright test tests/e2e/<área>/<arquivo>.spec.ts --reporter=line`. Exemplo: mudou a arena → `party/arena.spec.ts`. Num arquivo grande (`party-session`, `new-game`), use `-g "<nome ou REQ>"`.
- Para achar o arquivo, Grep pelo `REQ-xx` ou pelo texto da tela.
- Componente compartilhado, estilo global ou fixture: um e2e de **uma** tela que o usa. Nunca todas as áreas.
- **Arquivo fora da tabela:** acrescente-o à tabela. Não rode todas as áreas por isso.
- E2E rodam com o MSW, salvo na validação contra o backend real (`/retorno-backend`).

## 4. Em segundo plano e em paralelo

- Dispare unitários e e2e **na mesma resposta**, cada um com `run_in_background`. Só um processo do Playwright por vez, porque eles dividem a porta do Vite.
- Grave a saída em `test-results/`, que é ignorada pelo git: `npx vitest run <arquivos> --reporter=dot > test-results/unit.log 2>&1` (e `e2e.log`). A guarda de escopo bloqueia a leitura da saída que fica fora do projeto. Não use `|`: ele esconde o código de saída. Leia só o fim do arquivo e apague-o depois.
- Enquanto rodam, continue: devlog, spec, revisão do diff ou outra parte já autorizada. Não edite os arquivos em teste e não fique consultando a saída; o aviso chega sozinho.
- **O resultado decide o fechamento:** não marque `[x]`, não diga "verde" e não faça commit antes de ele chegar. Se falhar, pare o que estiver fazendo e corrija primeiro.
- Rodar em segundo plano não autoriza começar a próxima tarefa: isso continua dependendo do autor.
- Passou de 2 minutos: divida em partes. Se um teste sozinho for lento, diga qual e por quê.

## 5. `tudo`

Só a pedido do autor: `npm test` e `npm run test:e2e`, em segundo plano.

## Saída

| Suíte | O que rodou | Resultado |
| ----- | ----------- | --------- |

Abaixo, a saída de cada falha. Não corrija nada: quem chamou decide. Diga o que **não** foi rodado quando isso importar.
