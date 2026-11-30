# 166 — Acabamento das métricas no laboratório

- **Data** 2026-11-30
- **Status** T-127 aguardando revisão · REQ-135 · D-76
- **Documentos** spec v1.23 (T-127 `[x]`, D-76, histórico). Contrato sem mudança (v1.33).

## Objetivo

Deixar a seção "Métricas da IA" do `/lab` legível em 1280×720 e 2560×1440, sem mudar textos nem comportamentos dos REQ-125 a REQ-127.

## Decisões

Ver D-76. Tabela de execuções num bloco `lab-ai-runs` com `overflow-x: auto`; metas com ✓/✗ por `::before` (texto alternativo vazio, o texto "Atingida"/"Não atingida" segue sendo o rótulo); status com altura mínima; linha do erro junto do campo reservada (`lab-ai-form`). Nenhuma lib nova.

## Arquivos

- `src/lab/AiSimulationSection.tsx` (só classes e o bloco da tabela), `src/lab/LabPage.css`.
- `tests/e2e/lab/lab.spec.ts`: REQ-135 em 1280×720 e 2560×1440.

## Problemas

- O `.env.development.local` do autor tem `VITE_USE_MOCKS=false`; os e2e do lab rodaram com `VITE_USE_MOCKS=true` na variável de ambiente (o arquivo não foi tocado).
- Primeira versão do teste mostrou que o deslocamento vinha do erro junto do campo, não do status; resolvido reservando a linha.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- `vitest related` de `AiSimulationSection.tsx`: ok.
- e2e `lab` (MSW): 23 passaram (inclui os 2 novos).
- `npm run test:build`: ok.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/lab` → "Métricas da IA": Dimensão de Teste, 2, 3, semente 1 → Simular; depois Ajudantes de IA 0 → Simular.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-127 ai metrics lab polish`
