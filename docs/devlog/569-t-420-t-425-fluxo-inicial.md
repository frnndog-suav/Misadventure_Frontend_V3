# 569 — T-420 a T-424 — Fluxo inicial

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.225 · D-195 · Item 25 da revisão de voz · Planejamento em andamento

Escopo registrado até aqui: menu inicial, modo de jogo, configurações, regras, criação de grupo. Preservar operações e regras existentes.

- Em `play.css`, a largura da tela tem limite de 90rem. A sequência usa grupos centralizados verticalmente, com coluna de 10rem e arte de altura 12rem. Uma legenda quebrada pode mudar a altura do grupo e deslocar a arte mesmo com moldura constante. Confirmar visualmente na T-421.
- A configuração atual usa rádios, imagens remotas e envio de PNG, JPEG ou WebP até 2 MB. A T-422 mantém essas regras e aproxima a prévia e os estados do controle correspondente.
- Em `rules.css`, o artigo tem limite de 72ch e as tabelas usam bordas colapsadas. Investigar largura mínima da grade, conteúdo longo e tabelas antes de atribuir a origem do transbordamento. Manter o limite de leitura e aproveitar a largura restante para navegação na T-423.

## Mensagens individuais para o histórico

| Tarefa | Mensagem sugerida |
| --- | --- |
| T-420 | `docs/t-420 plan illustrated main menu and save access` |
| T-421 | `docs/t-421 plan game mode layout and aligned dimension artwork` |
| T-422 | `docs/t-422 plan map background settings and previews` |
| T-423 | `docs/t-423 plan responsive rules navigation and reading` |
| T-424 | `docs/t-424 prioritize new campaign creation and saved groups` |

Investigação estática e planejamento. Sem reprodução em navegador, consulta à API, execução de testes ou implementação.
