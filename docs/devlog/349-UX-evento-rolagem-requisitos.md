# UX — Carta de evento aleatório: rolagem da coisa ruim e requisitos maiores

- ID: UX (via `/visual`, fora das tarefas)
- FEAT: nenhuma
- Data: 2026-12-15
- Status: aguardando revisão (autor conferiu no navegador em 2026-12-15)
- Spec e contrato: sem mudança (só estilo; REQ-245 e D-125 continuam valendo)

## Objetivo

Dois pontos de melhoria apontados pelo autor na carta "Armadilha de Caça Enferrujada":

1. O bloco "Coisa ruim" mostrava uma barra de rolagem vertical, mesmo havendo espaço para o bloco crescer.
2. Os ícones e os números dos requisitos estavam pequenos demais.

## Decisões

- **Rolagem:** a lista `.event-rewards` usa `overflow-x: auto` para as miniaturas rolarem na horizontal (decisão de `f500ad6`). Pela especificação do CSS, quando um eixo está com `overflow: auto`, o outro eixo, se ficar `visible`, passa a ser calculado como `auto`. Os ícones de efeito, com as setas de tendência, eram um pouco mais altos que a lista e geravam a barra vertical. Solução: `overflow-y: hidden` e `padding-block: 0.25em`, para as setas não serem cortadas. A lista continua rolando na horizontal e o bloco cresce na vertical.
- **Requisitos:** `font-size: 1.35em` em `.event-symbol` (o ícone de 2.2em e o "× N" crescem juntos) e em `.event-requirement .any-symbol-icon`. A regra fica restrita à carta: o `AnySymbolIcon` compartilhado não mudou, e o formulário do editor continua igual.
- A mudança é pequena e foi feita direto, sem delegar ao `ux-designer`.

## Arquivos

- `src/ui/cards/RandomEventFace.css`.
- Devlog: esta entrada, o índice e `tempo.html`.

## Comandos e checks

```
npx prettier --write src/ui/cards/RandomEventFace.css
npx vitest related --run src/ui/cards/RandomEventFace.tsx   # 25 arquivos, 999 de 999 testes
```

A `/checar` completa e a `/revisar-visual` não foram rodadas nesta etapa.

## Como verificar

No editor, abra a carta "Armadilha de Caça Enferrujada":

- O bloco "Coisa ruim" aparece sem barra de rolagem vertical, com os ícones −6 e −2 inteiros (setas vermelhas visíveis).
- Os ícones e o "× 1" dos requisitos aparecem maiores. O tooltip (mouse e Tab) e o contorno de foco continuam funcionando.

## Backend

Nenhuma dependência.

## Commit sugerido

`style/fix random event bad outcome scroll and enlarge requirements`
