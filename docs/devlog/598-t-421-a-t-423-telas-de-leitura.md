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

## Integração e suíte inteira (597 e 598)

- **API real** (health 1.191), sem MSW, no Chromium: menu, modo de jogo, campanha, Novo jogo (201), partida, encerrar sessão, volta aos saves, retomar pela campanha com filtro e abandonar. O grupo temporário foi apagado e os outros saves não foram abertos.
- Abrir a campanha fez um único pedido: 4 linhas em 1280×720 e 8 em 2560×1440, com 896 saves e sem rolagem interna. A tabela Habilidades não some ao trocar de página.
- **Suíte inteira**, uma vez: 5 e2e e 6 unitários falharam. Uma falha era real: a página anterior mantida na busca de habilidades deixava clicar num resultado antigo; ficou só na tabela. As outras vieram da máquina carregada e passaram repetidas em separado.
- A integração achou outro problema: com nome de coleção longo, o modo de jogo passava 28 px em 1280×720. A arte ficou mais baixa nas telas baixas.
- Não verificado na API real: trocar o fundo do mapa, para não mexer na preferência do autor, e o giro do material, que tem e2e com MSW (T-426).

## Dependência do backend

Nenhuma.
