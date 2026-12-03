# 003 — T-02 — Guarda de `src/`

- **FEAT:** FEAT-01 (lado frontend)
- **Data:** 2026-11-13
- **Status:** aguardando revisão
- **Versões:** spec 0.4 · contrato 0.2

## Objetivo

Aplicar a D-08: guarda automática de `src/` com verificação pelo ESLint, sem plugin novo. Proibidos em `src/`: `Math.random`; `any`; `fetch`/`XMLHttpRequest`/`WebSocket`/`io(` fora de `src/api/`; importar `src/mocks/` fora do ponto de entrada de dev e dos testes; importar `src/lab/` fora da rota de dev.

## Decisões

- **D-08 detalhada (spec 0.4):** ponto de entrada de dev = `src/main.tsx` (vira a rota de dev na T-03); testes podem importar `src/mocks/`, não `src/lab/`; dentro de `src/mocks/` e `src/lab/` (ambos só de dev) os imports entre si são livres.
- **ESLint por camadas (flat config, última regra vence por regra):** bloco `src/**` com `no-restricted-properties` (Math.random), `no-restricted-globals` (fetch, XMLHttpRequest, WebSocket), `no-restricted-syntax` (`io(`) e `no-restricted-imports` (mocks, lab, socket.io-client); sobrescritas para `src/api/**` (rede liberada), `src/main.tsx` (mocks e lab liberados), testes (mocks liberados) e `src/mocks/**`+`src/lab/**`.

## Passos e comandos

1. Aplicar as restrições da D-08 no `eslint.config.js`.
2. O verificador de edição da época passou em 18 testes. Com as cinco violações no arquivo temporário, o ESLint retornou os cinco erros esperados. O arquivo foi apagado.
3. Foram executados lint, TypeScript, testes, checagem de formatação e build.

## Arquivos

Alterados: `eslint.config.js` (regras D-08), `vitest.config.ts` (aviso do drive) e `docs/SPEC-FRONTEND.md` (v0.4, T-02 concluída).

## Como verificar

Rode `npm run lint` no frontend. Um arquivo temporário com `Math.random()` em `src/` deve acusar `no-restricted-properties`. Remova o arquivo após conferir.

## Problemas

- **Nenhum teste rodava com a config da T-01** (latente, escondido pelo `passWithNoTests`): no Windows, com a letra do drive minúscula no cwd (`d:\…`, como o git bash entrega com `cd /d/...`), os módulos ESM do vitest 5.1.0 carregam em duplicata (`d:/` vs `D:/`) e toda coleta falha com `TypeError: Cannot read properties of undefined (reading 'config')`. Normalizar via `process.chdir`/`root` no `vitest.config.ts` **não** resolve (o processo principal já carregou módulos com a grafia errada). Solução: rodar com a letra maiúscula — PowerShell já normaliza sozinho; no git bash usar `cd /D/...`. Aviso em comentário no `vitest.config.ts` e na memória do agente.
- `import.meta.url` não é URL `file:` dentro do vitest → o teste usa `process.cwd()` para achar o hook.
- Teste como `.test.mjs` era externalizado pelo runner → renomeado para `.test.ts`.

## Checks

guard --all ✅ (exit 0) · lint ✅ (0 erros; 5 erros no arquivo de prova, apagado) · typecheck ✅ · test ✅ (18/18) · format:check ✅ · build ✅ (1.36s).

## Backend

Nenhuma dependência.

## Commit sugerido

`chore/adding src guard hook and eslint rules`
