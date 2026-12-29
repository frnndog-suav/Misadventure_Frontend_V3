# 563 — T-408 e T-386 — Barra da classe sempre visível

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.219 · D-189 · Item 19 da revisão de voz · Tarefas abertas

Num evento aleatório, o autor só podia avançar com cartas que não tinha e quis usar a Técnica de classe. Ela estava dentro do resumo aberto pelo avatar, e o autor não gostou do lugar. Os critérios estão na [T-408](../SPEC-FRONTEND.md#critérios-da-t-408).

## Decisões aprovadas pelo autor

- Barra sempre visível, com um botão por Técnica: ícone, nome e custo.
- Posição logo acima da mão, igual no mapa e no evento.
- No combate, a barra some, e a Técnica fica no menu do próprio avatar na arena, como a T-386 já previa.
- Tarefa separada, porque a barra não depende do backend.

As alternativas rejeitadas estão na D-189.

## Mudança na T-386

A T-386 previa um atalho "Técnicas" junto ao contador da mão. A barra o substitui. A T-386 fica com o uso em combate e o limite de um uso por classe, e a T-408, com o mapa, o evento e o resumo só informativo.

## Achados na leitura do código

- Causa confirmada: a única tela que oferece o uso da Técnica é o resumo, em `HostSummary.tsx`.
- O uso durante o encontro já é permitido (README 8.9 e FEAT-53).
- `RandomEventPanel.tsx` guarda cartas escolhidas e ainda não pagas. A Técnica pode descartar uma delas, então a T-408 tem um critério para isso.

A tela não foi aberta nesta etapa. A altura livre em 1280×720 precisa ser medida na execução.

## Backend

Nenhuma dependência na T-408. A T-386 continua dependendo do acordo de contrato descrito no plano dela.

Somente planejamento e documentação. Sem implementação nem testes automatizados.

## Commit sugerido

`docs/t-408 plan always visible class bar`
