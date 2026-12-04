# 236 — T-188 — Revisão transversal dos formulários de cartas

- **Data** 2026-12-04 · **Spec** v1.75, REQ-185 a REQ-190 · D-19 e REQ-153 para resoluções e teclado.
- **Retomada** Devlog 235 e planejamento 230.
- **Horas da sessão** `null`.

## Roteiro

Use o Editor no Chromium com MSW e selecione a Coleção de Teste. Repita em 1280×720 e 2560×1440.

1. Abra Nova carta e escolha cada um dos nove tipos. Confira identificador vazio, foco visível e avanço com Tab dentro do formulário. Confira as ajudas de Salvar rascunho e Publicar ao focar os controles, inclusive quando a ação estiver indisponível. Abra a carta correspondente da mesa com Enter e confira os mesmos padrões com dados carregados. A página deve caber na largura da janela.
2. Nos formulários com arte vinculada, escolha uma arte. Deve aparecer uma miniatura. Abra a ampliação com Shift+F10 e feche com Escape. A arte deve caber inteira na sobreposição e o foco deve voltar ao botão. Para Atributo, a seleção de arte depende do tipo e da classificação, cobertos pelos cenários específicos.
3. Em Item, Dimensão e Montaria, abra Adicionar em Efeitos com Enter, preencha a descrição e avance. Escolha a ativação de modificador fixo e confira a ajuda do seletor condicional. Cancele pelo teclado. O formulário deve voltar sem acrescentar o efeito.
4. Preencha uma Missão de zona com etapa de evento aleatório, usando Porto e `fixture.wounded-traveler`. Salve com Enter. A coleção deve continuar selecionada e a missão deve abrir da mesa como rascunho. Os cenários específicos também exercitam retorno após publicação, erro associado ao campo, toast, seletores de Zona e preservação de regras de evento.

## Verificações

- REQ-185. Uma checagem temporária leu os três exemplos JSON do guia, validou os envelopes de coleção e conferiu os nove tipos do lote de cartas, convertidos para o schema de exportação. Passou também o schema do evento aleatório executável. A orientação de arte para os dois eventos exige ilustração sem texto e interface.
- REQ-186 a REQ-190. Passaram 292 testes em 11 suítes de `src/lab/editor`, incluindo importação, notificações, preservação após falha, ações e vínculos de Zona, atributos, equipamento, efeitos e edição de eventos. O caso de borda de Carroça na estrada mantém o pagamento em atributos, os desfechos executáveis vazios e o limiar padrão ao editar e salvar.
- `tests/e2e/editor/card-form-review.spec.ts` acrescenta 18 cenários, com os nove tipos nas duas resoluções. A execução conjunta com `card-form.spec.ts`, `card-enlarge.spec.ts` e `editor-visual.spec.ts` teve 54 aprovações em 55 cenários. A abertura de Poção de Cura em 1280×720 exibiu “Carta não encontrada.” uma vez. Duas repetições isoladas em cada resolução passaram, completando a cobertura dos 55 cenários. A causa do erro isolado segue indeterminada.
- A configuração local iniciava com MSW desligado. A repetição ligou MSW por variável de ambiente do processo, com a API na mesma origem. A reabertura da missão passou nas duas resoluções após o cenário aguardar a carta na lista e abrir com Enter, sem recarregar a página do MSW. As instâncias do Vite iniciadas para a revisão foram encerradas e a porta 5173 foi liberada.
- TypeScript, ESLint e Prettier do teste novo e `git diff --check` passaram. A etapa adicionou cobertura e registros da revisão.

## Pendências

- A revisão transversal no Chromium foi feita com MSW. A validação com API real desta rodada permanece pendente. O devlog 233 registra a validação anterior do cadastro de missões em contexto.
- Se a abertura de Poção de Cura voltar a exibir “Carta não encontrada.”, coletar a URL e a resposta da consulta de detalhe no momento da falha.
