# 244 — T-193 — Revisão integrada do Laboratório e Editor

- **Data** 2026-12-04 · **FEAT-37** · **REQ-191 a REQ-194**.
- **Retomada** Devlogs 236, 237 e 243, com os cenários de implementação dos devlogs 240 a 242.
- **Horas da sessão** `null`.

## MSW

Passaram 305 testes em 12 suítes do Vitest, abrangendo `src/lab/editor` e o hub do Laboratório. O REQ-191 verificou um toast por ocorrência, dispensa sem repetição, recuperação da lista e novo aviso em falha posterior. Os casos de coleção e lote verificaram os caminhos e mensagens do retorno, a região rolável, o ciclo de Tab e a restauração do foco.

No Chromium com MSW, passaram 54 de 56 cenários na rodada inicial. Os dois testes de importação ainda procuravam a lista de problemas na seção da coleção enquanto o modal da T-189 estava aberto. Foram ajustados `collections.spec.ts` e `import-export-assets.spec.ts` para ler os erros no modal, conferir o fechamento por Esc e o retorno do foco, e verificar a lista persistente na seção após fechar. Os nove cenários dos dois arquivos passaram na repetição, completando a cobertura dos 56 cenários.

O Chromium verificou os nove tipos de carta em 1280×720 e 2560×1440, o formulário e a arte também em 390×720, descarte de alterações, ampliação, arrasto e posição reaberta na mesa. Também passou pelos serviços da Zona, pelas ajudas, pelas setas via teclado e pelos efeitos estruturados, incluindo o modal em 360 px. O Vitest complementou os casos de sorteio por tipo, descarte ao desmarcar serviços e preservação de múltiplas entradas de efeito.

Prettier e ESLint nos testes alterados e `git diff --check` passaram. A revisão alterou os dois testes e o devlog com seu índice.

## API real

Chromium com `VITE_USE_MOCKS=false` e `VITE_API_URL=http://localhost:3333`, coleção descartável `teste123`. A ausência de service worker controlador foi conferida nos cenários. `GET /health` retornou 200 e `contractVersion: "1.62"`, conforme o histórico do CONTRATO v1.63. A imagem de Arcana, a Torre dos Magos, retornou 200 do servidor em `localhost:8080`.

| Requisito | Resultado observado |
| --- | --- |
| REQ-191 | Importar coleção e lote com `{}` retornou HTTP 400 `CONTENT_INVALID`. A coleção trouxe `formatVersion`, `collection` e `cards`. O lote trouxe `formatVersion`. Os modais exibiram os caminhos e as mensagens exatos; Esc fechou cada modal e restaurou o foco. A falha induzida na consulta de cartas pelo Chromium mostrou um toast e a lista vazia. Após dispensar o aviso e restabelecer a rota, “Tentar novamente” trouxe as cartas reais de volta. |
| REQ-192 | Criação e edição em 1280×720 e 2560×1440 mostraram as duas colunas de mesma largura. Em 390×720 o formulário empilhou sem rolagem horizontal. A Zona exibiu a imagem carregada e a ampliação por Shift+F10 com foco restaurado por Esc. O item sem arte exibiu o texto previsto. A confirmação do cabeçalho preservou o rascunho ao continuar e voltou à coleção ao descartar. A miniatura manteve a arte centralizada e a posição depois de arrastar e recarregar. |
| REQ-193 | Arcana abriu com os dois serviços ativos. A ordenação colocou Poção Rubra antes de Tônico Azul no Estoque e `t193-gelo` antes de `t193-fio` nos encantamentos, com materiais reordenados e quantidades preservadas. O PUT retornou 200 e a reabertura manteve as ordens verificadas. A Urbana manteve quatro setas marcadas e bloqueadas ao sortear. Em Rural, foi possível sortear e então marcar Norte e Leste pelo teclado. O PUT aceitou `connectionArrows: 2`, `arrowLayout: "corner"`, `market: null` e `blacksmith: null`; a reabertura mostrou a forma vizinha e serviços inativos. Remarcar abriu os dois serviços vazios. A ajuda de Vende singles apareceu por hover na API real; as ajudas por foco passaram com MSW. |
| REQ-194 | O modal abriu por teclado no desktop, coube em 360 px, levou o foco ao gatilho na segunda etapa e retornou a Editar com Esc. Os PUTs do item `teste123.efeito-composto-t193` retornaram 200 com a concessão de ouro alterada de 1 para 3 e depois de 3 para 1. O payload, o GET e a reabertura confirmaram 2 de vida e a preservação das demais propriedades do efeito. |

Os sete cenários da rodada final com API real passaram. Os dados originais usados em Arcana e no item composto foram restaurados e conferidos por GET. O teste temporário foi removido e a instância do Vite foi encerrada com a porta 5173 liberada.

## Pendências

A T-193 está validada. A matriz de execução de efeitos embutidos em habilidades e desfechos continua registrada no devlog 243. A falha de consulta da rodada real foi induzida no navegador e não foi observada divergência atribuível à API.
