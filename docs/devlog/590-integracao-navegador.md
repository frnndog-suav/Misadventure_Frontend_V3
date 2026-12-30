# 590 — Validação parcial no Chromium com a API real

2026-12-29 · SPEC-FRONTEND 2.241 · API 1.188 · Horas `null` · aguardando cenários

## Ambiente e escopo

Chromium via Playwright, 1600 × 900, Vite local com VITE_USE_MOCKS=false e VITE_API_URL=http://localhost:3333. Service workers bloqueados. Respostas reais de sessão e ações. Quatro novas campanhas de teste criadas pelo preparador do backend. As campanhas anteriores foram preservadas. O grupo temporário do Novo jogo foi removido. Vite temporário encerrado.

## Evidências e reprodução

- FEAT-39. Em Novo jogo, selecionar Ladino, depois Guerreiro. A tela mostrou 18 de Destreza e 10 de Força e Resistência. Assassino mostrou 22/6/6 e Bárbaro 14/14/6. Com apenas 59 básicas de Destreza, Criar grupo ficou desabilitado. Com 60, apareceu o aviso da trava e foi possível criar o grupo (201). A Técnica ficou desabilitada inclusive após recarregar. A configuração 12/12 foi verificada antes pela API e restaurada para 10/10.
- FEAT-56. Na campanha de duas classes, usar Força desabilitou só a Técnica do Guerreiro. Destreza continuou disponível. Na arena, abrir o avatar e descartar duas Forças pela Técnica. A resposta trouxe 6 cartas, 9 de Vigor e um ataque restante.
- FEAT-57. Abrir Descarte após a Técnica. A arena exibiu duas Forças com identificadores diferentes na resposta. No mapa, Força e Resistência apareceram nessa ordem, com a navegação na última carta.
- FEAT-58. Abrir a campanha de avisos do ajudante. O navegador exibiu “Ajudante 1 entrou no mercado.” e “Ajudante 1 recuperou vida.” na mesma sessão.
- FEAT-59. Na arena mista, o primeiro inimigo ofereceu apenas Atacar e o segundo ofereceu também Reforçar ataque. O Rei das Catacumbas ofereceu apenas Atacar.

## Limites

Sem divergência observada. Validação por interação e leitura da árvore de acessibilidade, sem revisão visual por captura. Permanecem sem reprodução integrada os cenários 1, 5 e 7 da FEAT-56, 4 da FEAT-57, recuperação sem cura e ferreiro da FEAT-58 e 5 da FEAT-59. Os testes pontuais do backend não substituem esses cenários. A cópia local do contrato é 1.185 e a do roadmap é 1.159. Referência recebida do backend 1.188 e 1.161. Nenhuma mudança de contrato ou fechamento de FEAT nesta rodada.
