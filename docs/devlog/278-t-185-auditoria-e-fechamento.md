# 278 — T-185 — Auditoria e fechamento (Zona, vínculos e serviços)

- **Data** 2026-12-07 · **Spec** v1.80, REQ-188 · **Contrato** FEAT-15, FEAT-16, FEAT-18 (sem mudança).
- **Retomada** Devlogs 233 (implementação de 2026-12-04), 236 (revisão transversal) e 244.
- **Horas da sessão** `null`.

## Por quê

A T-185 estava `[ ]` na spec, embora implementada no commit `4d1bace` (devlog 233) e revisada na T-188. A auditoria classificou cada critério do REQ-188 com teste e código. Três pontos tinham só evidência de código ou devlog.

## Filtros comparados com o contrato

`CardForm.tsx` (`eligible`, linhas 1070-1091):

- **Missões:** só da própria coleção. Numa zona publicada, só missões publicadas e ainda livres (FEAT-15).
- **Estoque:** itens com `stockPrice`, de qualquer coleção (FEAT-16). O filtro por categoria repete a validação do backend (“Só consumíveis, materiais e ferramentas têm preço de estoque.”, README F25).
- **Estábulo:** montarias.
- **Materiais:** itens da categoria material.

Nenhuma divergência. A pendência do destino de missão não gravado foi resolvida no devlog 233: a zona é gravada antes.

## Testes acrescentados

Ficam em `src/lab/editor/CardForm.test.tsx`, no `describe('REQ-188: …')`. Não houve mudança no código de produção. Os testes cobrem comportamento já existente e por isso passaram de primeira; não houve passo “red”.

- `REQ-188: ações obrigatórias de Urbana e Habitada ficam marcadas e bloqueadas`.
  - **Urbana:** Iniciar evento, Usar cofre, Salvar ponto de respawn e Treinar com mentor ficam marcadas e desabilitadas em “Ações obrigatórias”.
  - **Habitada:** só Treinar com mentor fica obrigatória; Usar cofre fica livre e Salvar ponto de respawn some.
- `REQ-188: reordena o deck de missões, explica a ordem e envia a sequência`.
  - A ajuda “A ordem define a sequência inicial do deck desta zona.” aparece por foco.
  - “Subir” na Missão 2 inverte a lista, e o PUT envia `questDeck: ['fixture.segunda', 'fixture.primeira']`.

## Verificação

- Vitest em `src/lab/editor`: 11 arquivos, 335 de 335 testes passaram.
- Playwright no Chromium com MSW (`card-form.spec.ts` e `card-form-review.spec.ts`): 42 de 42 cenários passaram, rodados antes da inclusão dos testes unitários.
- TypeScript, ESLint, Prettier, `client-guard --all` e `git diff --check` passaram.
- Não houve validação contra a API real nesta etapa: o comportamento já foi validado no devlog 233 e o contrato não mudou.

## Commit sugerido

`test/t-185 cover zone mandatory actions and quest deck order`
