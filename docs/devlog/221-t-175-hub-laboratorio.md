# 221 — T-175 — Hub e navegação do laboratório

- **Data** 2026-12-03 · **FEAT-37** · **Spec** REQ-179 · **Contrato** v1.51
- **Retomada** T-174 concluída no registro 220.

## Implementação

- `LabHub.tsx` lê a versão entregue por `GET /health`. Soma `publishedCount` e `draftCount` da lista completa de coleções do Editor e conta as coleções e os itens da lista de imagens. As consultas têm estados de carregamento e falha independentes. Zero só aparece com uma resposta válida. O contrato vigente fornece todos os dados, sem lacuna para a T-176.
- `LabTimeline.tsx` combina o índice e os registros numerados do devlog com as notas de `tempo.html`. Usa a data registrada, ordena pelo dia e pelo número do registro, alterna os cartões e permite consultar um tópico por vez. Uma entrada sem data conhecida mostra essa condição no final da lista.
- `LabLayout.tsx`, `LabHub.css` e `Modal.tsx` apresentam um menu lateral com sobreposição e página inerte. Esc e Fechar devolvem o foco ao acionador. As ligações passam pelo roteador e pela guarda do Editor. `labRoute.tsx` oferece Configurações em `/lab/configuracoes` e Doação em `/lab/ferramentas/doacao`. Os atalhos anteriores para abas de configuração e Doação redirecionam aos destinos novos.
- `LabPage.tsx` e seu CSS ficaram com as abas de configuração. A inspeção de cartas publicadas usa a mesa e o visualizador do Editor. Os cenários de carta dos antigos testes de navegador passaram para esse visualizador. Os testes de catálogo HTTP, Term, CardCategory e camadas sobrepostas cobrem os componentes e clientes compartilhados. A Doação e as Métricas da IA continuam usando as consultas do catálogo público.

## Roteiro

- No Chromium com MSW, abra o Laboratório. Confira a versão retornada por `/health`, os totais da biblioteca e a ordem das datas em Linha do tempo. Selecione FEAT-37 para ver as etapas do tópico em sequência.
- Abra o menu. Tab e Shift+Tab devem ficar no diálogo. Esc devolve o foco ao acionador. Visite Configurações, Editor e Doação pelo menu. Com uma edição pendente no Editor, tente abrir Configurações e confirme que a guarda aparece.
- Caso de borda dos indicadores. Quando a consulta de imagens falha, os outros totais continuam visíveis e a área informa o erro. Quando a API devolve uma lista de imagens vazia, o valor confirmado é zero.

## Resultados

- Os dois testes iniciais do REQ-179 falharam antes da implementação. A rodada final focada em indicadores, catálogo HTTP e componentes compartilhados aprovou 58 testes em seis arquivos.
- A rodada ampla do Vitest aprovou 458 de 459 testes. O único teste falhou por esperar o título anterior na rota de configuração. A repetição focada passou com o título atualizado.
- O Playwright aprovou 38 cenários no Chromium com MSW, em um worker e sem tentativas extras, incluindo a guarda do Editor, foco e sobreposição do menu, inspeção de cartas publicadas, Doação e tamanho da mesa. A instância Vite foi encerrada e a porta 5173 recusou conexão.
- ESLint, Prettier nos arquivos de código afetados e `git diff --check` passaram. `npm run test:build` passou com TypeScript e Vite. A busca no artefato confirmou a ausência das rotas do laboratório, do menu e de um título do devlog. O Vite avisou sobre um chunk acima de 500 kB.

## Revisão posterior das instruções

- A pedido do autor, `AGENTS.md` passou a orientar buscas por caminho, ID e símbolo, leituras por trecho e verificação da sugestão de commit antes da resposta final. O prompt de referência foi adaptado ao Codex e as referências antigas nos documentos foram removidas.
- Vitest seleciona testes em `src/`. ESLint e Prettier ignoram a pasta de configuração do outro assistente. As regras de arquitetura da D-08 seguem verificadas pelo ESLint.

## Pendências

- A validação da FEAT-37 com a API real segue na T-178. Esta etapa usa o contrato vigente sem mudanças no backend.
