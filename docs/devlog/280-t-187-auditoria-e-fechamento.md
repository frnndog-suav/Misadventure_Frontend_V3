# 280 — T-187 — Auditoria e fechamento (Requisitos e resultados de evento)

- **Data** 2026-12-07 · **Spec** v1.82, REQ-190 · **Contrato** sem mudança.
- **Retomada** Devlog 235 (implementação de 2026-12-04).
- **Horas da sessão** `null`.

## Por quê

A T-187 estava `[ ]` na spec, embora implementada no devlog 235 com três testes do REQ-190. A auditoria conferiu cada critério com teste e código.

## Achado

Os testes existentes cobriam requisitos descritivos, composição com reordenação e ida e volta de um evento executável, mas não a ajuda de todos os seletores. Um teste novo percorre cada tipo de requisito e de passo (coisa boa e coisa ruim) e exige `aria-describedby` em todos os seletores. Falhou pelo motivo certo, em três lugares:

- “Estatística” do requisito de mínimo (união sem discriminador, ainda sem valor);
- “Duração” do passo de efeito (só havia ajuda para a duração de zona e de combate);
- “Tipo de requisito” e “Tipo de passo” antes de escolher uma opção.

## Mudança

- `eventRuleControls.tsx`: a ajuda de união não depende mais de haver opção atual para a estatística e a duração; a duração de evento ganha uma explicação própria; os seletores de tipo sem escolha mostram “Escolha uma opção para ver o que ela faz e quais campos ela pede.”
- `CardForm.test.tsx`: `REQ-190: todo seletor das regras executáveis explica seu efeito`.

## Verificação

- Vitest em `src/lab/editor`: 11 arquivos, 337 de 337 passaram.
- TypeScript, ESLint, Prettier e `client-guard --all` passaram.
- Nota de ambiente: no Git Bash, rode o Vitest a partir de `/D/...`.

## Commit sugerido

`feat/t-187 explain every executable event selector`
