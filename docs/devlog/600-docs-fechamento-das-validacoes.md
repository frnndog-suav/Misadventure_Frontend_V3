# 600 — DOCS: fechamento das validações da revisão de voz

**Data:** 2026-12-30 · **Spec:** 2.246 · Horas `null` · concluída

## Decisão do autor

As entradas que esperavam o teste ou a revisão do autor passam a `concluída`. O autor vai testar jogando, e qualquer ajuste entra como pedido novo.

## O que mudou

- **Índice do devlog:** fechadas 573 a 579, 581 a 589 e 592 a 599. Os textos dos registros não mudaram.
- **Spec:** o texto das T-389, T-412 e T-419 ainda dizia que faltava corrigir, validar ou implementar. Agora aponta para os devlogs em que isso foi feito. Nenhum comportamento mudou.

## Não conferido na API real

Fechado por decisão do autor, sem nova verificação:

- avisos repetidos na partida (T-389), corrigidos e cobertos por teste, sem reprodução do problema original;
- prévia do Reforço recusada e troca de turno durante a escolha das cartas (T-410);
- busca no descarte com limite de cartas na mão ativo (FEAT-57);
- troca do fundo do mapa (T-422) e giro do fundo do material (T-426).

## Continua aberto

- Modelos 3D (T-427 a T-432, FEAT-55), adiados.
- Arte do ícone da Pasta TCG, fornecida pelo autor.

## Dependência do backend

Nenhuma.
