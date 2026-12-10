# 322 — T-229: ícones das cartas com frame

**Data:** 2026-12-10 · **Spec:** v2.21 · **Requisito:** REQ-235 · **Horas:** `null`

O frame completo usa um dos nove ícones de `src/assets/card-types/` à esquerda do título, com tooltip ao focar ou passar o ponteiro. A arte de cada ícone conserva sua proporção dentro da base. A linha inferior conserva os detalhes próprios da carta, e os ícones de atributo sobre a arte são maiores e sem base. A miniatura compacta da mesa segue exibindo a arte e o frame.

Arquivos da etapa: spec, índice do devlog, `CardFrame.tsx`, `CardFrame.css`, `FramedCard.tsx`, `cardFace.ts`, testes do frame e do adaptador, e os nove WebP.

Verificação: 75 testes passaram nos arquivos do frame, adaptador, visualizador e mesa do editor. A revisão visual conjunta fica na T-237. Na prévia, conferir um equipamento com título longo, uma carta de atributo com dois ícones laterais e um evento sem subtítulo. Esperado: ícone de tipo inteiro, tooltip acessível, título no espaço restante e ausência de faixa vazia no evento sem raridade.

Retomada: T-230 (REQ-236). O material de referência permanece em `FIXES` para as etapas seguintes e será arquivado na T-237.
