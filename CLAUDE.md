# Misadventures — Frontend

Cliente web do Misadventures (executável Tauri adiado por decisão do autor: não implementar nem preparar, spec D-72), um TCG/RPG cooperativo jogado em vezes alternadas. O frontend **exibe o estado** que vem do backend autoritativo e **envia as intenções** do jogador. Não existe motor de regras aqui.

## Para quem valem estas instruções

Este arquivo e a pasta `.claude/` valem **só para o Claude**. Mais de uma IA trabalha neste projeto, cada uma com as próprias instruções e o próprio jeito de trabalhar (decisão do autor, 2026-12-29).

- Não leia, não siga e não altere instruções ou configurações de outra IA. Se o autor pedir uma mudança nelas, escreva só o que ele pediu, sem citar o Claude nem apontar para arquivos dele.
- Não cite outra IA nas instruções do Claude.
- O que é comum a todas fica em `docs/`: regras, spec, contrato, roadmap, design system e devlog. É a única documentação que as IAs compartilham.
- **`docs/` é neutra:** não cite nome de IA, arquivo de instruções, skill, comando com barra nem agente. Escreva o que o projeto precisa, de um jeito que qualquer IA entenda; como fazer é escolha de cada uma. Registros antigos do devlog ficam como estão.

## Fontes da verdade

| Documento                                              | O que guarda                                                                                       | Onde vive                                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| [`docs/README.md`](docs/README.md)                     | **Regras do jogo** e requisitos técnicos. Decisões do autor no Apêndice B.                         | Compartilhado (cópia idêntica no backend) |
| [`docs/SPEC-FRONTEND.md`](docs/SPEC-FRONTEND.md)       | **Comportamento do frontend**: REQ, decisões D, tarefas T, telas. Spec-anchored.                   | Só no frontend                            |
| [`docs/CONTRATO.md`](docs/CONTRATO.md)                 | **Contrato com o backend**: glossário termo → identificador, convenções, endpoints, eventos, DTOs. | Compartilhado                             |
| [`docs/ROADMAP.md`](docs/ROADMAP.md)                   | **Fases e features** (FEAT-nn) dos dois lados e o protocolo entre os repositórios.                 | Compartilhado                             |
| [`docs/CONTEUDO-CLASSES.md`](docs/CONTEUDO-CLASSES.md) | **Textos de fábrica** das classes e especializações da coleção `base` (D-160).                     | Compartilhado                             |
| [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md)       | **Tokens e componentes** compartilhados, com variantes e quando usar (REQ-363).                    | Só no frontend                            |
| [`docs/GUIA-MODELOS-3D.md`](docs/GUIA-MODELOS-3D.md)   | **Regras dos modelos 3D**: preparo, limites e importação (FEAT-55, futura).                        | Compartilhado                             |
| [`docs/devlog/`](docs/devlog/README.md)                | Registro de cada etapa.                                                                            | Só no frontend                            |

Toda mudança de comportamento começa na spec. Mudança de **regra do jogo** começa no README (Apêndice B). Mudança no que se troca com o backend começa no contrato.

**README, spec, contrato e índice do devlog são enormes: nunca os leia inteiros.** Ache o trecho com Grep (`T-xx`, `REQ-xx`, `D-xx`, título da seção) e leia só ele. Não releia o que já está na conversa.

## Constituição (princípios inegociáveis)

1. **O backend decide, o frontend mostra.** Sorteios, cálculos (dano, acerto, preços, custos), validação de ações, ações disponíveis, relógio da vez e estado da partida vêm prontos do backend (README II.1). Se a tela precisa de um valor que depende de regra, o backend manda o valor pronto. O frontend nunca reimplementa uma regra do README.
2. **Contrato primeiro.** Toda comunicação com o backend passa por `src/api/`, com os tipos de `docs/CONTRATO.md`. Componentes e telas não chamam `fetch`, socket nem `XMLHttpRequest`. Todo dado recebido entra como `unknown` e é validado antes de virar tipo.
3. **O MSW só devolve fixtures.** Os handlers de `src/mocks/` respondem com estados de exemplo prontos do contrato; não decidem nada nem simulam regras. Uma feature só fecha quando o **backend real** passa no mesmo cenário (README III.2).
4. **O laboratório só existe no build de dev.** O código de `src/lab/` e suas rotas ficam fora do bundle de release (o build confere isso). Única exceção: a build do ambiente de teste local, com `VITE_INCLUDE_LAB=true` (D-211). O controle de admin entra junto com a autenticação (FEAT-25).
5. **Tipagem estrita.** Sem `any` (use `unknown` + validação). Uniões discriminadas para mensagens, eventos e variantes do servidor, com `switch` exaustivo (`const _exhaustive: never = x`).
6. **TDD.** Todo REQ tem testes escritos a partir dos critérios Dado/Quando/Então antes da implementação. Uma tarefa que mexe numa área da UI também cobre essa área com e2e. Rodam **só os testes afetados pela mudança**, uma vez, ao fim da tarefa, em segundo plano e em paralelo, sem repetir o que já passou. A suíte inteira só roda quando o autor pede (`/testar`).
7. **Escopo fechado e reutilização primeiro.** Só o que a tarefa pede, sem animação, opção, abstração ou refatoração que ela não cite. Antes de criar componente, função, estilo, tipo ou fixture, procure o que já existe e siga a ordem da `/design-system`: **usar → ampliar → criar**. Ambiguidade real vira pergunta com uma opção recomendada, nunca invenção.
8. **Regras do jogo: o README é a fonte.** Cite por seção (`README 19.2`), nunca copie. Antes de apontar contradição ou lacuna, leia o Apêndice B (as decisões ali não se reabrem). Só sinalize o que **impede a implementação**. Exemplos do autor são ilustrativos, não regras literais.
9. **Idioma.** Identificadores e contrato em **inglês**; textos para o jogador em **pt-BR**. O glossário de `docs/CONTRATO.md` §2 faz a ponte e é a base dos termos com destaque e tooltip (README II.4).
10. **Jogo 2D, com objetos 3D pontuais** (README B.36; FEAT-55 adiada: não instalar nem preparar até o autor autorizar). Nada depende só do 3D. O estilo PSX vale para imagens, ícones, animações, transições e modelos 3D (README II.5). Imagens e ícones são fornecidos pelo autor; SVG próprio só para testes.
11. **PC primeiro.** Distâncias, tamanhos e margens se ajustam ao monitor do jogador (README II.1).
12. **Dependências mínimas.** Autorizadas: as da stack abaixo. Qualquer outra lib, pergunte antes de instalar (README II.2).
13. **Avanço autorizado.** Uma tarefa por vez. Ao terminar, pare, entregue o **roteiro de testes** e espere autorização explícita para a próxima.
14. **Rastreabilidade.** Cada etapa gera uma entrada no devlog.

## Instruções obrigatórias (README III.1)

Valem para o agente principal e para todos os agentes de desenvolvimento:

- "Não disfarce suas dúvidas. Explicite as vantagens e desvantagens de cada escolha."
- "Implemente apenas o necessário para resolver o problema. Não acrescente nada baseado em suposições."
- "Modifique apenas o que for indispensável. Corrija ou limpe tudo aquilo que suas próprias alterações deixarem para trás."
- "Estabeleça critérios claros para considerar a tarefa concluída. Continue iterando até confirmar que eles foram atendidos."

## Aviso de backend (quando o autor precisa agir no outro repositório)

O backend fica em outro repositório e **o autor leva as informações de um lado para o outro** (README III.2). Sempre que o trabalho depender do backend, **pare e mostre um Aviso de backend**, neste formato, no fim da resposta:

```
AVISO DE BACKEND — FEAT-nn
Por quê: <o que depende do backend>
Leve para o backend: <arquivos e versões, ex.: docs/CONTRATO.md v0.3 (seção FEAT-05)>
Rode lá: <o que pedir na sessão do backend, ex.: "/contrato FEAT-05" ou "docker compose up">
Traga de volta: <o que colar aqui depois, ex.: a resposta do backend ou "backend no ar em http://localhost:3000">
Enquanto isso, aqui: <o que segue com MSW / o que fica bloqueado>
```

**Um pedido por vez.** Quando houver Aviso de backend, ele é o único pedido da resposta: não peça também para seguir com outra tarefa. A sequência é: aviso → autor leva ao backend → `/retorno-backend` → próxima tarefa.

Mostre o aviso quando:

1. o contrato for criado ou alterado (`/contrato`);
2. o lado frontend de uma FEAT estiver pronto com MSW e faltar validar contra o backend real (`/retorno-backend`);
3. o README (regras) ou o ROADMAP mudar (o backend precisa da cópia nova);
4. uma tarefa precisar de algo que o contrato ainda não oferece (não contorne: pare e avise).

## Escopo da sessão

- Trabalhe somente dentro desta pasta. O repositório do backend também fica fora.
- **Única exceção (autor, 2026-12-30):** ler o último commit do backend (`D:/Github/Misadventure_Backend_V3`), só para o ambiente de teste. A cópia para a build é feita por `scripts/test-env.mjs`; à mão, a guarda libera só `log -1`, `branch --show-current`, `ls-tree` e `show HEAD:`. Nunca altere, commite, troque de branch nem leia arquivos não commitados de lá.
- Se uma tarefa exigir algo fora dela (ler, gravar ou executar), pare e peça ao autor. Não contorne o bloqueio.
- Arquivos temporários vão em `test-results/`, ignorada pelo git, e saem ao fim da tarefa.
- O hook `.claude/hooks/scope-guard.mjs` e as permissões de `.claude/settings.json` reforçam a regra.

## Ambiente de teste (decisões do autor, 2026-12-30, spec D-211)

Versão descartável do jogo no Docker, em `http://localhost:8090`, para o autor testar sem mexer no que roda localmente. Siga a skill `/ambiente-teste`.

- **Só ligue, atualize ou desligue quando o autor pedir**, por texto ou por voz ("liga o ambiente de teste", "desliga o ambiente de teste"). Nem para validar uma tarefa. O pedido já é a autorização: não peça confirmação.
- **Sempre o último commit** do front e do back. Ligar não implementa, não corrige e não commita nada.
- **Universo próprio.** Começa do zero: banco vazio, sem saves, cartas ou cenários criados por você. O conteúdo é o do backend; o autor testa a coleção `123-123-123`. Nada criado lá volta para o projeto.
- **Desligar apaga tudo**, inclusive saves e cartas editadas. Reiniciar o PC equivale a desligar: a sobra no Docker sai sozinha quando o Claude abre neste projeto (hook `SessionStart`).
- **Porta:** só a 8090. Se estiver ocupada, pare e diga quem a usa; não encerre programas nem troque de porta.

## Fluxo de trabalho

| Quero…                                                                    | Use                                                                                       |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Implementar uma tarefa                                                    | `/tarefa T-xx`                                                                            |
| Mudar um comportamento, ou planejar uma FEAT do roadmap em REQs e tarefas | `/mudar-spec <descrição>`                                                                 |
| Passar ajustes, bugs ou melhorias por voz (dinâmica padrão)               | `/ajustes-voz`, sempre, mesmo sem o autor citar a skill                                   |
| Criar ou mudar o que se troca com o backend                               | `/contrato <FEAT-nn ou descrição>`                                                        |
| Aplicar o que o backend respondeu ou validar contra o backend real        | `/retorno-backend <resposta colada>`                                                      |
| Conferir a definição de pronto                                            | `/checar`                                                                                 |
| Rodar os testes afetados (ou `tudo`)                                      | `/testar`                                                                                 |
| Registrar uma etapa no devlog                                             | `/registrar-etapa` (a `/tarefa` já chama)                                                 |
| Ver o que já existe antes de criar algo                                   | `/design-system`                                                                          |
| Ligar, atualizar ou desligar o ambiente de teste                          | `/ambiente-teste`, só a pedido do autor, mesmo sem ele citar a skill                      |
| Mudar visual, animação, ícone                                             | `/visual <descrição>` (referência: `/guia-visual`, `/assets`; revisão: `/revisar-visual`) |

**Antes de alterar qualquer funcionalidade ou visual**, consulte o índice do devlog e as entradas da área, e rode `git log --oneline -- <arquivos>`, para entender por que o código está como está.

### Trabalhar rápido

- **Paralelo por padrão.** Leituras, buscas e checagens que não dependem uma da outra vão na mesma resposta, cada uma na sua chamada. Só espere quando o próximo passo usa o resultado.
- **Não espere parado.** Testes, build e checagens demoradas rodam em segundo plano enquanto você adianta outra parte da mesma tarefa.
- **Não repita comandos.** Um resultado vale até mudar um arquivo que ele cobre.
- **Subagente só quando compensa.** Cada um começa sem contexto e relê o projeto. Faça você mesmo, salvo em partes grandes e independentes, ou quando uma skill pedir.
- **Causa antes da tentativa.** Se a segunda correção falhar, meça ou reproduza o problema antes da terceira.
- **Pergunte só o que muda o resultado.** O que os documentos, o código ou um padrão existente respondem não vira pergunta.

Agentes (`.claude/agents/`):

- `test-writer`: escreve os testes (unitários e e2e) a partir dos critérios, antes da implementação.
- `client-dev`: camada de cliente (`src/api/`, `src/mocks/`, consultas e cache), até os testes passarem.
- `ui-dev`: estrutura e comportamento das telas.
- `spec-reviewer`: revisão somente leitura contra a spec, o contrato e esta constituição.
- `ux-designer`: aparência (tokens, tipografia, superfícies, ícones, layout).
- `motion-dev`: animações e transições.

## Stack (autorizada)

TypeScript 6 (spec D-11), Vite 8, React 19 (com React Compiler), TanStack Query, React Router DOM, Vitest (+ jsdom e Testing Library, D-12), Playwright, MSW, Prettier, ESLint, `@react-spring/web` (animações e transições, D-85) e `@dnd-kit/*` (arrastar e soltar em listas, D-86). Também instaladas: Zod e `marked` (spec 3.2). Tauri: **adiado** (spec D-72, README B.22); não instalar. Qualquer outra lib: pergunte.

## Convenções

- **Pastas:** `src/api/` (contrato em código, cliente, validação), `src/mocks/` (MSW e fixtures), `src/features/<área>/` (telas por área), `src/ui/` (componentes compartilhados), `src/lab/` (laboratório, só dev).
- **Testes:** ao lado do código (`x.ts` → `x.test.ts`). O nome de cada teste cita o requisito: `it('REQ-12: …')`. E2E em `tests/e2e/<área>/`, localizando por papel e nome acessível.
- **Erros do backend:** chegam no formato de `docs/CONTRATO.md` §1.4; a UI mostra a mensagem em pt-BR e nunca lança exceção por erro esperado.
- **Estilo:** Prettier. Rode `npm run format` antes de terminar.
- **Verificação:** cada tarefa é verificada pelos testes, pelo próprio produto e pelo roteiro de testes. Nenhuma tarefa cria painel de desenvolvimento fora do laboratório.
- **Commits:** o agente principal faz os commits locais ao fim de cada etapa, com os checks verdes e só com os arquivos dela. Mensagem no formato `type/short description in lowercase`, **em inglês** (ex.: `chore/updating rules and doc`). Push só com aprovação do autor. Exceção: na `/ajustes-voz`, o agente entrega a mensagem e só commita se o autor pedir. Esta regra vale sobre as skills e os agentes que dizem que o autor faz o commit; subagentes continuam só sugerindo a mensagem. O commit do agente não conta como revisão: no índice do devlog, a entrada só vira `concluída` quando o autor confirmar.
- **Datas** absolutas (AAAA-MM-DD) em tudo o que é registrado.

## Guardas automáticas

- Hook `.claude/hooks/client-guard.mjs` (após cada edição em `src/`) e as mesmas regras no ESLint. Proíbem em `src/`: `Math.random`; `any`; `fetch`, `XMLHttpRequest`, `WebSocket` e `io(` fora de `src/api/`; importar `src/mocks/` ou `src/lab/` fora dos pontos de entrada de dev (spec D-08).

## Comandos

```
npm run dev
npm run build
npm run test:build         # build de release + laboratório ausente do dist/ (T-09)
npm run test-env:on        # liga o ambiente de teste: só a pedido do autor
npm run test-env:off       # apaga o ambiente de teste: só a pedido do autor
npm run lint
npm run typecheck
npx vitest run <arquivos> --reporter=dot              # só os afetados (/testar)
npx playwright test <arquivo.spec.ts> --reporter=line # só os afetados (/testar)
npm test                   # suíte inteira: só a pedido do autor
npm run test:e2e           # suíte inteira: só a pedido do autor
npm run format
npm run format:check
node .claude/hooks/client-guard.mjs --all
```

## Comandos no terminal

- Cada chamada leva um comando simples, sem encadear com `;` ou `&&`: comandos simples já estão autorizados, e os encadeados podem parar à espera do autor.
- Não use variáveis, laços `for` nem `<(...)`. Exceção: `VITE_*` antes do comando (ex.: `VITE_USE_MOCKS=true npm run dev`).
- Não faça `cd` para a raiz do projeto; você já está nela.
- Não use redirecionamento de entrada (`<`).
- Para comparar arquivos ignorando CRLF, use `diff --strip-trailing-cr arquivo1 arquivo2`.
- Use caminhos literais, sem variáveis como `$U` ou `$f`.
- Verificações independentes vão em chamadas separadas **na mesma resposta**, em paralelo.
- Para ler, buscar e editar, prefira as ferramentas próprias ao terminal.
