# 564 — T-409 a T-412 — Reforço e brilho da vez no combate

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.220 · D-190 · Item 20 da revisão de voz · Tarefas abertas

Num teste de combate, o autor não conseguiu usar o Reforço de ataque, achou o quadro dele confuso e não gostou do amarelo sólido em quem está na vez. Pediu também um efeito de inimigo que impeça o Reforço. Os critérios estão na [T-409](../SPEC-FRONTEND.md#critérios-da-t-409), na [T-410](../SPEC-FRONTEND.md#critérios-da-t-410), na [T-411](../SPEC-FRONTEND.md#critérios-da-t-411) e na [T-412](../SPEC-FRONTEND.md#critérios-da-t-412).

## Decisões do autor

- O Reforço tem de funcionar para todos os atributos e classes. A falha acontece com qualquer carta.
- Escolher as cartas na própria mão, no lugar do quadro, como proposta a testar.
- Brilho suave, pulsando, na linha do tempo e no avatar, só na vez do jogador.
- O efeito vale só contra o inimigo que o tem, sem aviso na tela, em poucos inimigos e nunca nos fracos. O nome e a escolha dos inimigos ficam com o agente, sujeitos à aprovação dele.

As propostas do agente e as desvantagens estão na D-190.

## Achados na leitura

- O README 19.3 não proíbe o Reforço no primeiro turno nem a quem joga primeiro.
- A tela só oferece cartas de `boostableCards`, que vem do backend. Se a recusa veio da prévia, o backend recusou uma carta que ofereceu. **Causa não confirmada.**
- `AttackBoost.tsx` mostra só a mensagem genérica da prévia recusada e descarta `details.reason`. Por isso o autor não viu o motivo.
- A FEAT-52 foi validada na API real (devlog 538) só com grupos temporários e solo. Combate com ajudantes não foi exercitado.
- `boostableCards` vale para todos os alvos, e a prévia não recebe o alvo. A T-412 precisa mudar o contrato.
- Já existe um efeito que proíbe uma ação, `forbidTrade`, em cartas de zona. Serve de modelo.

O jogo não foi aberto nesta etapa, e a falha não foi reproduzida.

## Backend

A T-412 depende de regra nova, contrato e conteúdo. A T-409 pode depender, conforme a causa. A T-410 e a T-411 não dependem. Nenhum Aviso de backend foi dado: ele sai na execução.

Somente planejamento e documentação. README, contrato e roadmap não mudaram. Sem implementação nem testes automatizados.

## Commit sugerido

`docs/t-409 to t-412 plan combat boost and turn glow`
