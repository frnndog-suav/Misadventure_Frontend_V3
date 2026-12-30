# 598 — T-421 a T-423: modo de jogo, configurações e regras

**Data:** 2026-12-30 · **Spec:** 2.245 (D-208) · Horas `null` · aguardando o teste do autor

## O que mudou

- **Modo de jogo (T-421).** Cabeçalho mais baixo, com "Configurações" e "Regras" como botões. Explicação em três parágrafos. A ordem da campanha tem uma faixa própria no centro; as artes ficam alinhadas mesmo com nomes longos.
- **Configurações (T-422).** Prévia do fundo atual e galeria de miniaturas iguais. A opção ativa diz "Em uso". Cada mensagem fica junto do controle que a causou.
- **Regras (T-423).** Sumário ao lado, fixo, e texto no centro. Em tela estreita, o sumário começa recolhido. "Voltar" leva à tela de origem.

## Problemas

- As regras rolavam na horizontal por causa dos blocos de código, não só das tabelas. Agora eles quebram linha.
- Os diagramas do README aparecem como código (`flowchart LR…`) nas regras. Já era assim e ficou fora do escopo.

## Como verificar

`npx vitest run src/features/play src/features/rules src/features/settings src/ui/rules src/lab/designSystem` e `npx playwright test tests/e2e/app/game-mode.spec.ts tests/e2e/rules tests/e2e/settings`.

## Dependência do backend

Nenhuma.
