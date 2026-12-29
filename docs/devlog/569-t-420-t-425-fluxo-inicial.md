# 569 — T-420 a T-425 — Fluxo inicial e estabilidade das tabelas

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.225 · D-195 · Item 25 da revisão de voz · Seis tarefas abertas

Os [critérios por tela](../SPEC-FRONTEND.md#item-25-da-revisão-de-voz--entrada-do-jogo-e-tabelas-d-195) preservam as operações existentes. A T-420 trata da entrada e a T-424 da escolha entre criar e continuar na campanha. As duas usam `SavedGames` com configurações diferentes. Investigar a T-425 antes de mudar esses contêineres para conservar uma referência do problema original.

## T-425 — Diagnóstico por leitura

O autor relata piscadas e mudanças de conteúdo ao entrar em tabelas de várias telas. Dez linhas seguidas de quatro são um exemplo. A causa transversal permanece em aberto.

### Evidência no código

- `src/features/home/SavedGames.tsx`, funções `campaignCapacity` e `SavedGames`. Só em campanha a capacidade inicial usa a altura da janela menos 500 px, dividida por 88, arredondada para baixo e limitada a 1–10. Um redimensionamento repõe essa estimativa.
- Com resposta atual, o `ResizeObserver` observa o painel, mas compara a altura do `main` inteiro com a janela mais 1 px. Se ultrapassar, reduz a capacidade em uma unidade. O efeito depende da capacidade e da página recebida. A proteção contra medições antigas não impede uma nova redução depois de chegar a resposta seguinte. O processo pode se repetir até caber ou alcançar uma linha.
- A capacidade alimenta `view.pageSize`. `toQuery` omite o tamanho padrão 10 e envia os demais. Em `src/api/parties.ts`, `useParties` inclui a consulta na chave e usa `keepPreviousData`. Cada tamanho pode disparar outra consulta, mantendo os dados anteriores provisoriamente. A medição aguarda a saída desse estado provisório. Isso explica como uma sequência de resultados intermediários pode se tornar visível.
- Esse ajuste não escreve filtros. Outro efeito corrige a página na URL quando a resposta atual vem vazia com total positivo. Os testes do REQ-281 em `SavedGames.test.tsx` cobrem página além do fim e abandono do último save da última página. Preservar esses casos.
- `src/App.tsx` usa `SavedGames` sem o ajuste de campanha. `src/features/play/Campaign.tsx` ativa o ajuste. A inicial tem tamanhos selecionáveis de 10, 25 e 50. Logo, o observador sozinho não explica relatos na inicial.
- `src/ui/ListTable.tsx` percorre os itens recebidos de consumidores como `GuidedList` e `CardForm`. A tabela de saves usa marcação própria. No editor, `AbilitiesSection` consulta por página e filtros e corrige páginas excedentes, enquanto `DeckTable` mantém navegação local. Não foi identificado um paginador único em todos esses caminhos.

### Hipóteses a separar

Na campanha, conteúdo externo à tabela e quebras nas células podem fazer a estimativa exceder a área útil. Comparar a altura disponível antes e depois da chegada dos dados. Avaliar calcular a capacidade diretamente no contêiner efetivo e evitar publicar etapas intermediárias, mantendo a paginação responsiva do REQ-323. Em outras telas, comparar dados antigos e atuais, correção de página e alterações de parâmetros por consumidor antes de propor correção comum. Nenhum filtro automático foi demonstrado.

## Observações das telas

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
| T-425 | `docs/t-425 investigate table flicker and pagination changes` |

Investigação estática e planejamento. Sem reprodução em navegador, consulta à API, execução de testes ou implementação.
