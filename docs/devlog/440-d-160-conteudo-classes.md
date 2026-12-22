# 440 — D-160 — Conteúdo padrão das classes e especializações (planejamento)

2026-12-21 · FEAT-39 · REQ-289 · D-160 · planejada, aguardando o backend

O autor mandou um print da etapa Classe: o Guerreiro aparecia sem parágrafo de mecânica e sem especializações. Pediu as especializações com os ícones de atributo e um parágrafo com exemplos para cada uma.

## Diagnóstico

- O frontend já desenha tudo (REQ-288, `NewGameClass.tsx`): parágrafo da classe, especializações com `description` e ícones "Reforça:"/"Adiciona:". Com o MSW, o Guerreiro aparece completo.
- No backend real (`GET http://localhost:3333/catalog/classes`), as 12 classes da coleção `base` vêm com `description: null`, `flavorText: null`, `strengths: []` e `specializations: []`. O componente esconde as seções vazias, como o REQ-288 manda.

## Decisões do autor (D-160)

Textos das 12 classes e das 48 especializações; conteúdo de fábrica no backend, editável no Editor; o agente escreve os textos; nome do atributo embaixo dos ícones da especialização.

## O que foi feito

- `docs/CONTEUDO-CLASSES.md` v1.0 (arquivo compartilhado novo): `description` das 12 classes e, para cada uma das 48 especializações do README 8.6, id, nome, adicionais, reforçados e `description`. Os textos partem do README 8.7 e 8.8, sem números de regra. Termos dos exemplos conferidos no README: "Raio" virou "Elétrico", e a "taverna" saiu.
- CONTRATO v1.125: Aditivo FEAT-39 "Conteúdo padrão das classes" `proposto (FE)`, sem mudança de formato, com 3 cenários.
- SPEC v2.105: REQ-289, D-160, T-307 (nome nos ícones, só MSW) e T-308 (validação real).
- ROADMAP v1.88. CLAUDE.md: o arquivo novo entrou na tabela das fontes da verdade.

Nenhum código mudou nesta etapa.

## Pendências

- Backend: carregar o conteúdo na coleção `base` (Aviso de backend).
- T-307 espera a autorização do autor; T-308 espera o backend.

Commit sugerido: `docs/plan default class and specialization content`

## 2026-12-21 — Retorno do backend

O backend marcou o aditivo como `acordado` no CONTRATO v1.126, sem mudança de formato. Ele conferiu que todos os textos ficam abaixo de 600 caracteres e que as travas estão válidas. O banco existente é `content/base/class.json`, e o backend só preenche a `description` nula e as `specializations` vazias. ROADMAP v1.89 recebido. A T-307 está liberada com MSW. A T-308 aguarda `implementado (BE)`. Fixtures e tipos não mudam.
