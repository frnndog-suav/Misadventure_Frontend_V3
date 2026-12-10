# 321 — Guia de geração de cartas: lados das setas

**Data:** 2026-12-09 · **Contrato:** v1.86

## Objetivo
Alinhar `docs/PROMPT-GERACAO-DE-CARTAS.md` (baseado no contrato v1.82) com o aditivo `ZoneCard.arrowSides` (v1.83 a v1.86, T-228). Uma zona sem o campo era recusada no lote de cartas.

## O que foi feito
- Base e §8.4 passam a citar o contrato v1.86.
- §6.1: a ficha de Zona pede os lados das setas; Urbana com os quatro lados.
- §8 Regras gerais: `arrowSides` obrigatório (ordem, tamanho = `connectionArrows`), com `arrowLayout` derivado dele.
- §8.3: a zona `cidade` do exemplo ganha `arrowSides`.
- §8.4: `type Direction` e `ZoneCard.arrowSides`.

## Como verificar
- Os dois blocos JSON do guia passam pelos schemas do frontend (`collectionExportSchema`; cada carta do lote convertida em `Card` passa no `cardSchema`; o lote convertido em coleção passa também). Antes da correção, a zona `cidade` era recusada.
- Os tipos da §8.4 foram comparados com o contrato v1.86: a única divergência era `arrowSides`.

## Dependência do backend
Nenhuma (o contrato não muda).

## Commit sugerido
`docs/card generation guide arrow sides`
