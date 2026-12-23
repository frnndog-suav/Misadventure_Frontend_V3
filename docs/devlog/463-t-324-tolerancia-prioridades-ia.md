# 463 — T-324: tolerância das prioridades no laboratório (FEAT-45)

2026-12-23 · T-324 · REQ-106, REQ-161, REQ-162 · D-168 · SPEC 2.134 · CONTRATO 1.139 · status: aguardando revisão

## Objetivo

Consultar, alterar e restaurar `aiPriorityTolerancePercent` no laboratório, conforme o contrato entregue pelo backend (T-227 do BE), e preparar a validação integrada (T-325).

## Decisões

- O campo "Tolerância entre prioridades (%)" fica no quadro "Prioridades dos ajudantes" da aba "Comportamento" (D-168). A aba "IA" guarda só limites e metas da simulação.
- O schema usa `.default()`, como as demais chaves (D-69). Num backend anterior à v1.139 a tela mostraria 5 sem a chave existir; a T-325 confere também o corpo HTTP.
- O frontend não valida a faixa nem compara notas: envia o valor e mostra o erro do backend.

## Passos

1. CONTRATO v1.139 e ROADMAP v1.103 copiados do backend (idênticos aos anexos).
2. Spec: REQ-106 e REQ-161 alinhados, D-168, T-324 e T-325.
3. Testes escritos e vistos falhando; depois schema, fixture, handler, ajuda e campo.

## Arquivos

`src/api/labConfig.ts`, `src/mocks/fixtures.ts`, `src/mocks/handlers.ts`, `src/lab/configHelp.ts`, `src/lab/LabPage.tsx`, seus testes, `tests/e2e/lab/lab.spec.ts` e `docs/`.

## Como verificar

`npm run dev` com `VITE_USE_MOCKS=true`, em `/lab/configuracoes?aba=comportamento`: salvar 0 e 50; tentar 2.5, -1 e 51; restaurar os padrões.

## Problemas

- A API em `http://localhost:3333` responde `contractVersion: 1.135` e não traz a chave: o container foi criado em 2026-12-22, antes da T-227. A validação real ficou para a T-325.
- `LabPage.test.tsx` inteiro passa de 2 minutos num processo só; foi rodado em partes, cobrindo os 62 testes.

## Checks

Tipos, lint, formatação, guarda e build de release sem erro. Unitários: 62 do `LabPage` e 618 de `src/api`, `src/mocks` e do resto do laboratório (1 ignorado). E2E: 24 de `lab.spec.ts`. Não rodados: as demais áreas, que não mudaram.

## Backend

Aviso de backend dado: recriar a imagem com a T-227 e devolver a API na v1.139. Depois, T-325 com os quatro cenários.

## Commit sugerido

`feat/t-324 ai priority tolerance in the lab`
