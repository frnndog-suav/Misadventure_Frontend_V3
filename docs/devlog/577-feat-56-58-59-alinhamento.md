# 577 — Acordo das FEAT-56 a 59 e alinhamento do cliente

2026-12-29 · T-386, T-405 e T-412 (só o cliente) · REQ-107, REQ-361 e REQ-362 · CONTRATO v1.185 · ROADMAP v1.158 · status: aguardando revisão

## Objetivo

Registrar o aceite do autor à revisão do backend (v1.184) e preparar o cliente para os formatos novos. Sem isso, o backend não pode pôr as FEAT-56, 58 e 59 em uso, porque o cliente recusaria respostas inteiras.

## O que mudou

- **Contrato:** FEAT-56 a 59 e os dois aditivos da FEAT-39 `acordado`. Dois esclarecimentos aguardam a confirmação do backend: quando `available` da Técnica é `true`, e o efeito que impede o Reforço fora de `statuses` e não removível.
- **FEAT-56:** `usesPerTurn` das técnicas é opcional. Sem ele, a etapa Classe mostra "1 uso por vez". O campo do laboratório já some quando o backend não o envia.
- **FEAT-58:** `marketVisited`, `blacksmithVisited` e `recovered` são aceitos e têm os textos aprovados na apresentação das vezes e no resumo dos ajudantes.
- **FEAT-59:** a ativação `forbidAttackBoost` é aceita nas cartas e nas habilidades.

## O que não mudou

As T-386, T-405 e T-412 continuam abertas: faltam o uso da Técnica no combate, os avisos no mapa, `boostTargetIds`, `boostForbidden`, a opção no Editor e a validação na API real.

## Problemas

O cenário 6 de `parties.test.tsx` buscava o fim da vez pela posição na lista. Passou a usar o último item.

## Checks

Tipos, lint, guarda, formatação e testes afetados (cliente, apresentação dos ajudantes, Novo jogo e formulário de cartas): verdes.

## Commit

`feat/accept feat-56 feat-58 and feat-59 formats`
