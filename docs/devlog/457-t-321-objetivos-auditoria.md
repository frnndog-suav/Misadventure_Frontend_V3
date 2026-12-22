# 457 — T-321: auditoria dos objetivos da coleção

2026-12-22 · FEAT-19 · T-321 · proposta aprovada pelo autor, aguardando o backend · REQ-301 · D-166 · SPEC 2.124 · CONTRATO 1.133 · horas: null

## Objetivo

Conferir de onde viriam a sequência e o histórico do popover "Objetivos" antes de implementar.

## Achados

- Há: `completion` da Carta de Dimensão atual, `completionItems` por membro e `lastDimensionCompletion` (só a última).
- Falta: histórico das concluídas e situação de cada passo. Calcular "um único jogador tem tudo" seria regra no frontend (README 3.2).
- O modal atual (`DimensionCompletion` em `PartySession.tsx`) mostra zona, requisito e chefe de uma vez.

## Decisões

D-166 (etapas e contagem por membro).

## Arquivos

`docs/CONTRATO.md` (aditivo FEAT-19, §2.18, §5), `docs/SPEC-FRONTEND.md` (REQ-301, D-166), `docs/ROADMAP.md` (v1.96). Nenhum código.

## Verificação e checks

Só documentos; nenhum teste rodado.

## Backend

Depende de `Party.objectives` e do histórico de conclusões. A confirmar: recuperação de conclusões anteriores à última em saves antigos.

## Commit sugerido

`docs/t-321 collection objectives contract proposal`
