# 457 — T-321: auditoria dos objetivos da coleção

2026-12-22 · FEAT-19 · T-321 · contrato acordado · REQ-301 · D-166 · SPEC 2.125 · CONTRATO 1.134 · horas: null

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

Depende de `Party.objectives` e do histórico de conclusões. Acordado no CONTRATO v1.134 (ROADMAP v1.97): em saves antigos, conclusões anteriores à última só voltam pelos recibos preservados, e o histórico pode ter lacunas. T-321 liberada com MSW; implementação do backend e validação integrada pendentes.

## Commit sugerido

`docs/t-321 collection objectives contract proposal`
