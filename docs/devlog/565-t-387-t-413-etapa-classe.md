# 565 — T-387 e T-413 — Etapa Classe: arranjo, textos e travas

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.221 · D-191 · Item 21 da revisão de voz · Tarefas abertas

O autor pediu um complemento à T-387: outro arranjo na etapa Classe do Novo jogo, mais espaço em volta dos quadros e textos novos em todas as classes e especializações. Os critérios estão na [T-387](../SPEC-FRONTEND.md#critérios-da-t-387) e na [T-413](../SPEC-FRONTEND.md#critérios-da-t-413).

## Decisões do autor

- Textos úteis, rápidos e diretos, sem exemplo nem ambientação, citando a trava.
- Técnica de classe embaixo dos atributos principais, e especializações no lado direito inteiro.
- Mais espaço entre os elementos fora do quadro, como o título "Novo jogo".
- Aprovou duas propostas do agente: citar só o que já funciona e mostrar a trava em linha própria, com números do backend.

## Achados na leitura

- Os textos são de `docs/CONTEUDO-CLASSES.md` v1.0 e vêm do backend. O REQ-289 e a D-160 pediam o exemplo que agora sai.
- O contrato registra `effects: []` nas 48 especializações de fábrica. Os textos descrevem o conceito do README 8.8, que pode não funcionar na partida. **Não confirmado no backend.**
- Os valores da trava são configuráveis. `lockMinimums` só existe na conferência da build e só traz a trava da classe.
- O backend só preenche descrição vazia, então trocar os textos de um banco existente precisa de acordo.

A tela não foi aberta nem medida nesta etapa.

## Separação

A T-387 cuida do arranjo e dos espaços e não depende do backend. A T-413 cuida dos textos e das travas e depende.

## Backend

A T-413 depende do levantamento dos efeitos, do contrato e do conteúdo novo. Nenhum Aviso de backend foi dado: ele sai na execução.

Somente planejamento e documentação. `CONTEUDO-CLASSES.md` e o contrato não mudaram. Sem implementação nem testes automatizados.

## Commit sugerido

`docs/t-387 and t-413 plan class step layout and texts`
