# 279 — T-186 — Auditoria e fechamento (Atributos, equipamento e fluxo de efeitos)

- **Data** 2026-12-07 · **Spec** v1.81, REQ-189 · **Contrato** sem mudança.
- **Retomada** Devlog 234 (implementação de 2026-12-04).
- **Horas da sessão** `null`.

## Por quê

A T-186 estava `[ ]` na spec, embora implementada no devlog 234 com quatro testes do REQ-189. A auditoria conferiu cada critério com teste e código.

## Achado

O teste existente dos seletores do fluxo de efeito só cobria o tipo “Alterar modificador”. Um teste novo percorre os seletores com gatilho, custo e duração “Por turnos próprios” e exigiu `aria-describedby` em todos. Falhou pelo motivo certo: “Custo · quantidade” (seletor de valor fixo, fórmula ou sem valor, em `UnionControl`) não tinha ajuda.

## Mudança

- `eventRuleControls.tsx`: uniões sem discriminador ganham a ajuda “Escolha como o valor é definido: valor fixo, fórmula ou sem valor, conforme as opções oferecidas.” quando não há ajuda específica.
- `CardForm.test.tsx`: `REQ-189: explica os seletores condicionais de gatilho, custo e duração do efeito`.

## Verificação

- Vitest em `src/lab/editor`: 11 arquivos, 336 de 336 passaram.
- TypeScript, Prettier e `client-guard --all` passaram.
- Nota de ambiente: no Git Bash, rode o Vitest a partir de `/D/...` (drive maiúsculo), como diz o `vitest.config.ts`.

## Commit sugerido

`test/t-186 cover conditional effect selector help`
