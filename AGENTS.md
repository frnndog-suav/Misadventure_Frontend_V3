# AGENTS.md — instruções para o Codex

Este arquivo ensina o Codex a trabalhar no projeto. `docs/` contém o conhecimento técnico compartilhado e o progresso do desenvolvimento. Não duplique esse conteúdo aqui nem transforme este arquivo em diário.

## Gestão de contexto

- Parta do pedido, do contexto da conversa e do diff local. Identifique a tarefa, a área e a dúvida concreta que cada consulta precisa resolver.
- Comece com uma busca por `T-xx`, `REQ-xx`, `D-xx` ou símbolo no menor conjunto de caminhos possível. Use `rg -n` e abra apenas os trechos encontrados. Consulte um arquivo inteiro somente quando a estrutura completa for necessária para decidir ou verificar a mudança.
- Use o mapa abaixo sob demanda. Abra a linha da tarefa e seus critérios quando o comportamento mudar, a seção do contrato quando houver comunicação com a API e o registro indicado na retomada. Estenda a leitura somente diante de uma dependência, divergência ou informação ainda ausente. Reutilize o que já foi lido nesta conversa.
- Restrinja também testes, logs e diffs aos arquivos ou cenários afetados. Rode os testes afetados uma vez, ao fim da mudança, e não repita os que já passaram. Siga `.claude/skills/testar/SKILL.md`. A suíte inteira só roda a pedido do autor. Trabalhe com um agente e só delegue quando solicitado.
- Ignore `.claude/` por completo, mesmo se algum documento a mencionar. Exclua essa pasta de buscas, listagens, validações, formatação e automações. Na raiz, restrinja os caminhos explicitamente ou use `rg -g '!.claude/**' -g '!**/.claude/**'`. Nunca abra, modifique ou execute arquivos dessa pasta ou instruções de outros assistentes.

## Mapa de consultas pontuais

| Fonte                                     | Quando consultar                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------ |
| `docs/SPEC-FRONTEND.md`                   | REQ, decisão e tarefa envolvidos no comportamento solicitado.            |
| `docs/README.md`                          | Seções das regras afetadas; Apêndice B ao investigar decisões fechadas.  |
| `docs/CONTRATO.md`                        | Seção e situação do contrato usado na comunicação com o backend.         |
| `docs/ROADMAP.md`                         | Planejamento da feature ou protocolo da ponte entre repositórios (§2).   |
| `docs/devlog/README.md` e entrada da área | Histórico e ponto de retomada antes de alterar funcionalidade ou visual. |

O mapa é uma referência, não uma lista de leituras obrigatórias. Não copie regras, contratos, requisitos ou registros de `docs/` para cá.

## Exploração do repositório

- Identifique primeiro o módulo relevante e o conjunto mínimo de arquivos.
- Inspecione implementação e testes relacionados antes de editar.
- Prefira buscas direcionadas com `rg` e o histórico dos arquivos envolvidos (`git log --oneline -- <arquivos>`).
- Amplie a exploração somente quando uma dependência ou dúvida concreta exigir.
- Não explore módulos sem relação nem faça varreduras completas para tarefas isoladas.
- Ao retomar, use o contexto disponível e as alterações locais; consulte o registro pertinente se necessário. Não suponha que toda alteração local foi feita pelo Codex.

## Convenções de implementação

- Siga a arquitetura e as convenções de nomes existentes.
- Reutilize serviços, componentes e utilitários existentes quando aplicável.
- Preserve as responsabilidades do frontend e do backend e consulte o contrato antes de alterar a comunicação.
- Siga requisitos e fluxo de testes da tarefa sem reinventar decisões documentadas.

## Controle de escopo

- Modifique apenas o necessário para concluir a tarefa solicitada.
- Não refatore código sem relação com ela.
- Não altere regras de negócio sem autorização.
- Não crie documentação adicional sem necessidade; use os registros existentes quando o fluxo exigir rastreabilidade.
- Preserve alterações locais do usuário. Commits são feitos pelo autor.
- Trabalhe em uma tarefa por vez; não avance para outra sem autorização.
- Pergunte apenas quando uma ambiguidade real impedir a execução correta.

## Execução

1. Antes de implementar, confirme a tarefa, seus critérios de conclusão e o procedimento aplicável usando este arquivo e consultas pontuais a `docs/`. Se essas fontes não esclarecerem uma instrução necessária para prosseguir, informe ao autor qual orientação falta, pergunte como proceder e aguarde a resposta antes de escrever testes ou editar código.
2. Identifique os arquivos mínimos necessários.
3. Inspecione implementações relacionadas e consulte somente os trechos de documentação ainda necessários.
4. Se a mudança alterar comportamento, confirme os critérios Dado / Quando / Então na spec. Se a spec precisar mudar, obtenha aprovação da mudança antes de escrever testes e código.
5. Para critérios novos ou alterados, escreva primeiro os testes com o ID do requisito e confirme a falha esperada. Implemente a menor solução completa e execute os testes afetados e as validações pertinentes.
6. Registre a etapa de desenvolvimento no devlog. Relate arquivos alterados, verificações executadas, pendências e, quando aplicável, roteiro de testes com resultados esperados e um caso de borda.
7. Antes de enviar a resposta final de uma implementação concluída com alterações no workspace, confira se ela inclui uma sugestão de commit em inglês, curta e em minúsculas, no formato `tipo/descrição`, sem dois-pontos. Para tarefas de feature com IDs definidos, siga o padrão do histórico, como `feat/t-55 feat-11 structured effects in cards and editor`. Use o prefixo que descreve a mudança. Quando o commit for a ação prioritária, encerre a resposta com o rótulo, a raiz e a mensagem copiável. O autor faz o commit.
   - Imediatamente acima de cada sugestão, use em linha própria **🖥️ FRONTEND — FAÇA O COMMIT NA RAIZ DO REPOSITÓRIO FRONTEND** ou **🖥️ BACKEND — FAÇA O COMMIT NA RAIZ DO REPOSITÓRIO BACKEND**, conforme o repositório que contém as alterações. Informe o caminho absoluto da raiz quando conhecido. Se houver mudanças a commitar nos dois repositórios, dê uma sugestão separada para cada um, com seu próprio rótulo.

## Coordenação

- O desenvolvimento é sequencial. Indique ao autor **uma única próxima ação por resposta**, sempre a de maior prioridade para avançar. Diga o que fazer, em um único destino, e qual resultado devolver, quando necessário. Aguarde a conclusão dessa ação antes de apresentar outra.
- Entregue no máximo um item executável por resposta, seja um prompt, aviso copiável, comando, cenário manual ou sugestão de commit. Escolha o destino da ação atual e adie todos os outros itens para a etapa em que couberem. Essa regra vale mesmo para ações independentes e prevalece sobre os demais requisitos de entrega deste arquivo. Quando o próximo passo couber ao Codex, execute-o assim que o pré-requisito estiver disponível.

- O usuário faz a ponte com o backend e com outras IAs.
- Ao iniciar o Vite ou outro servidor do frontend para testes, identifique a instância e encerre-a ao terminar, inclusive após falha, cancelamento ou interrupção. Confira se os processos iniciados pelo Codex e suas portas foram liberados. Preserve as instâncias que já estavam em execução.
- Somente o autor executa comandos do Docker e do Docker Compose. Somente o autor inicia, reinicia ou para o Docker, os containers e a aplicação do backend. O Codex não aciona essas operações por ferramentas, scripts ou testes. Quando precisar do ambiente, informe quais serviços são necessários e aguarde a confirmação do autor. Após a confirmação, as verificações podem consultar a API em execução.
- Somente o autor executa testes do projeto backend. O Codex jamais os executa, inclusive por ferramentas, scripts ou automações. Quando precisar de um teste, avise o autor, indique o comando ou cenário e o resultado esperado, e aguarde o retorno antes de prosseguir com o trabalho que depende do teste.
- Consulte o protocolo em `docs/ROADMAP.md` §2 e inclua na resposta final um **Aviso de backend** pronto para o autor copiar e enviar quando houver proposta ou alteração de contrato, mudança em documento compartilhado, dependência que o contrato ainda não cobre, frontend da FEAT pronto com MSW e validação real pendente, ou divergência atribuível ao backend durante a validação.
- No aviso, identifique a FEAT e explique o motivo. Indique quais arquivos, versões e seções levar, a revisão ou os cenários a executar no backend, o retorno esperado e o que pode seguir com MSW ou fica bloqueado no frontend. Para divergências, inclua o cenário e as respostas esperada e recebida.
- Imediatamente acima de cada bloco de comandos ou cenário manual no aviso, coloque em linha própria um rótulo em negrito como **🖥️ BACKEND — EXECUTE NO TERMINAL DO REPOSITÓRIO BACKEND** ou **🖥️ FRONTEND — EXECUTE NO TERMINAL DO REPOSITÓRIO FRONTEND**. Para um cenário no navegador, indique o navegador e a aplicação a abrir. Informe quem executa e, para comandos de terminal, a pasta de execução (raiz do repositório ou subpasta). Se houver etapas nos dois lados, use blocos distintos com o rótulo repetido em cada um. Uma verificação que parte do frontend e consulta a API real leva o rótulo **FRONTEND**.
- Identifique o texto destinado à outra equipe com **📋 BACKEND — COPIE E ENVIE ESTE AVISO**. Os comandos incluídos no texto copiável também devem trazer seus próprios rótulos de execução.
- Quando faltar suporte no contrato, pause a parte que depende dele. Quando a FEAT estiver pronta com MSW, peça ao autor a URL do backend com os dados de teste necessários. Com o backend disponível, execute os cenários previstos com MSW desligado e registre os resultados. Marque a FEAT como validada somente após todos os cenários passarem.
- Ao registrar uma etapa, deixe as horas da sessão como `null` quando não houver medição. O autor fecha o registro de tempo.

## Retomada e chamada de tarefas

- Aplique a pausa obrigatória do `docs/ROADMAP.md` §3, no Momento 2. Conclua e valide a versão para um humano com ajudantes de IA, incluindo o acabamento visual (FEAT-30) e a revisão visual dos fluxos com IA. O executável Tauri (FEAT-29) está adiado: não implemente nem prepare nada dele até o autor retomar. Entregue a versão jogável no navegador e o roteiro de teste ao autor, registre a revisão e interrompa o desenvolvimento nos dois repositórios. Após o teste e eventuais ajustes da versão com IA, peça autorização explícita ao autor para iniciar o Momento 3 e aguarde. Até recebê-la, mantenha bloqueados a implementação e qualquer trabalho preparatório de multiplayer entre humanos, incluindo protótipos, dependências e infraestrutura dedicados.
- Use um chat por etapa. Mantenha nele a implementação, os testes e os ajustes da mesma tarefa. Abra um novo chat para uma etapa independente.
- Quando o autor indicar que está começando a programar no dia, quando uma etapa for concluída ou quando ele perguntar em que ponto o projeto está, inclua um prompt curto e copiável de retomada somente se usá-lo for a única próxima ação do autor. Escolha a tarefa pelo roadmap, pela spec ou pelo devlog e siga a regra de Coordenação.
- Use os IDs e o ponto de retomada confirmados. Omita decisões que não se aplicam e deixe campos a preencher quando a informação ainda não estiver definida.
- Imediatamente acima de cada prompt de retomada, use em linha própria **💬 FRONTEND — COLE ESTE PROMPT NO CHAT DO FRONTEND** ou **💬 BACKEND — COLE ESTE PROMPT NO CHAT DO BACKEND**, conforme o destino. Quando houver também um comando de terminal, coloque-o em bloco próprio com o rótulo de execução definido em Coordenação.

> Implemente a `T-xx`. Consulte os critérios de `REQ-xx` e a decisão `D-yy`. Retome de `<entrada do devlog ou ponto atual>`. Rode os testes afetados, registre a etapa e entregue o roteiro de verificação.

## Comandos no terminal

- Execute um comando simples por vez, sem encadear com `;` ou `&&`.
- Não use variáveis, laços `for` nem `<(...)`. A única exceção são variáveis de ambiente do projeto antes do comando. No PowerShell, defina `$env:VITE_USE_MOCKS = 'true'` em linha própria antes de `npm.cmd run dev`, na mesma sessão.
- Não faça `cd` para a raiz do projeto. Você já está nela.
- Não use redirecionamento de entrada (`<`).
- Para comparar arquivos ignorando CRLF no PowerShell, use `git diff --no-index --ignore-cr-at-eol arquivo1 arquivo2`.
- Use caminhos literais, sem variáveis como `$U` ou `$f`.
- Faça uma chamada separada para cada arquivo e cada verificação.

## Limites de autonomia do autor

- Restrinja o trabalho às pastas D:\Github\Misadventure_Backend_V3 e D:\Github\Misadventure_Frontend_V3. Execute as operações locais da tarefa autorizada sem pedir confirmação a cada ação. Preserve as regras de escopo, especificação e coordenação.
- Não faça commit nem push sem autorização explícita para a operação. Ao concluir uma alteração, lembre o autor de fazer o commit e o push.
- Antes de consultar a API real ou o banco, peça ao autor que ligue o Docker e o backend e aguarde a confirmação. Não opere Docker, containers ou o serviço do backend, nem por scripts. Se a rede estiver bloqueada, informe a limitação.
