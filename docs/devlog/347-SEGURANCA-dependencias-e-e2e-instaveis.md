# SEGURANÇA e TESTES — dependências indiretas e e2e instáveis

- ID: SEGURANCA, TESTES (fora das tarefas; pendências da [341](341-SEGURANCA-vite-cve-2026-140097.md))
- FEAT: nenhuma
- Data: 2026-12-15
- Status: concluída (revisão do autor em 2026-12-15)
- Spec e contrato: sem mudança

## Objetivo

Fechar as pendências deixadas pela 341 e pela 335:

1. `cross-spawn` 7.0.6 (crítico, injeção de comando no Windows) e `minimatch` 11.0.8 (baixo), dependências indiretas do ESLint.
2. Testes e2e instáveis `app.spec.ts` (T-03) e `visual.spec.ts` (REQ-02).
3. Revisar a 335 e a 341, que estavam "aguardando revisão".

## Causa da instabilidade

Reproduzida com `--repeat-each=8 --workers=6`: os 6 primeiros testes falharam com a tela em branco ("element(s) not found" no `h1`). Logo depois de subir, o servidor de dev do Vite ainda compila o app no primeiro acesso. Com vários processos abrindo a página ao mesmo tempo, a montagem passava dos 5 s de espera padrão do Playwright. Só os testes que rodam primeiro sofriam com isso, e ao rodar de novo passavam. O caso do REQ-155 (commit `54c0702`) provavelmente tem a mesma origem.

## Decisões

- Dependências: `npm audit fix`, que mexe só no `package-lock.json` (`cross-spawn` 7.1.2, `minimatch` 11.0.13). Nenhuma dependência direta mudou.
- E2E: um `globalSetup` do Playwright abre `/` uma vez e espera o título antes dos testes, para aquecer o servidor. Foi a escolha do autor, entre três opções:
  - aquecer o servidor (escolhida): resolve a causa para toda a suíte, com um arquivo novo, e a suíte começa alguns segundos depois;
  - `expect.timeout` global maior (descartada): esconderia lentidão real em todos os testes;
  - 15 s em cada teste afetado (descartada): o mesmo problema voltaria no próximo teste que rodasse primeiro.
- A espera de 15 s do REQ-155 (`54c0702`) foi mantida: não atrapalha, e tirá-la está fora do escopo.

## Arquivos

- `package-lock.json`
- `playwright.config.ts`: `globalSetup`.
- `tests/e2e/global-setup.ts` (novo).
- Devlog: 335 e 341 marcadas como concluídas, e esta entrada.

## Checks

```
npm audit                                   # 0 vulnerabilidades
npx vitest run src/lab/editor               # 426 passaram (revisão da 335)
VITE_USE_MOCKS=true npx playwright test tests/e2e/app/app.spec.ts tests/e2e/app/visual.spec.ts --repeat-each=8 --workers=6
                                            # antes: 6 falhas; depois: 104 de 104
VITE_USE_MOCKS=true npx playwright test tests/e2e/app --repeat-each=4 --workers=6   # 52 de 52
npm run typecheck && npm run lint           # limpos
```

- `format:check` acusa 6 arquivos fora do padrão, vindos da T-241 à T-244 (`src/ui/ResourceIcon*.tsx`, `src/ui/resourceIcons.ts`, `PartySession.test.tsx`, `hud.spec.ts`, `resource-icons.spec.ts`). Eles não fazem parte desta etapa e não foram alterados. Era só a quebra de linha (CRLF); resolvido na [348](348-CONFIG-gitattributes-lf.md).

## Como verificar

1. `npm audit`: 0 vulnerabilidades.
2. Feche qualquer `npm run dev` aberto e rode `VITE_USE_MOCKS=true npx playwright test tests/e2e/app --repeat-each=8 --workers=6`: tudo passa.

## Backend

Nenhuma dependência.

## Commit sugerido

`chore/fix indirect dependency vulnerabilities and warm up e2e dev server`
