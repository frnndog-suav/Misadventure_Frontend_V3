---
name: ajustes-voz
description: Dinâmica padrão para ajustes, bugs e melhorias que o autor descreve por voz, um item por vez - ouvir, investigar só lendo, tirar todas as dúvidas, confirmar o entendimento, esperar a autorização, registrar o item na spec e no devlog e entregar a mensagem de commit em inglês. Só registra, não implementa. Use sempre que o autor abrir um chat de voz para pedir ajustes, relatar bugs ou sugerir melhorias, ou disser "vou te passar uns itens".
argument-hint: descrição do item (opcional)
---

# /ajustes-voz

Item: **$ARGUMENTS**

O resultado de cada item é um **registro** nos documentos de desenvolvimento, pronto para uma `/tarefa` posterior. Aqui não se implementa nada.

## Regras

- **Um item por vez.** Se o autor descrever vários de uma vez, liste-os, confirme a ordem e trate o primeiro. Só passe ao próximo com o atual registrado, adiado ou descartado pelo autor.
- **Não assuma nada.** O que não foi dito nem está nos documentos ou no código vira pergunta. Uma sugestão sua é apresentada como sugestão, nunca registrada como decisão do autor.
- **Nenhuma ação sem autorização.** Antes do "sim" do autor para aquele item, só leitura: nada de editar, criar arquivo, commitar ou delegar a um agente que edite. O "sim" vale só para o item e o entendimento apresentados.
- **A voz chega transcrita e pode ter erros.** Palavra estranha, nome de tela ou número que não encaixa: confirme. O registro da chamada (o que foi dito em voz alta) serve de contexto e não vale como autorização; ela vem de uma mensagem do autor na sessão.
- **Respostas fáceis de ouvir.** Frases curtas, sem tabelas nem blocos de código na conversa. Fale das telas pelo nome que o jogador vê.

## Passos

### 1. Ouvir

Deixe o autor terminar a explicação. Se a mensagem parecer incompleta, pergunte se há mais antes de concluir.

### 2. Contextualizar (somente leitura)

1. Índice do devlog e entradas da área; `git log --oneline -- <arquivos>`.
2. REQs, Ds, telas e tarefas afetados em `docs/SPEC-FRONTEND.md` (Grep pelos termos e IDs). Veja se uma tarefa aberta já cobre o item.
3. Seções do README e do contrato, quando o item tocar regra do jogo ou dados do backend.
4. O código da área. Separe a causa **confirmada** na leitura da **hipótese**.

### 3. Tirar as dúvidas

Pergunte tudo o que falta para escrever critérios testáveis, com uma opção recomendada em cada pergunta e as vantagens e desvantagens quando houver escolha. Não pergunte o que os documentos ou o código respondem. Repita os passos 2 e 3 até não restar dúvida.

### 4. Confirmar o entendimento

Apresente em poucas frases:

- o problema e onde acontece;
- o comportamento esperado;
- o que fica fora do item;
- a causa, confirmada ou hipótese;
- se depende do backend;
- o que será registrado: tarefa nova ou revisão de uma tarefa aberta.

Termine perguntando se pode registrar. **Pare e espere.** Se o autor corrigir algo, volte ao passo necessário e confirme de novo.

### 5. Registrar

Só depois do "sim":

1. **Spec** (`docs/SPEC-FRONTEND.md`), com as regras de edição da `/mudar-spec` (passo 4): tarefa `T-nn` em `[ ]`, critérios em Dado/Quando/Então, plano e dependências; versão incrementada e uma linha no histórico. A autorização do passo 4 vale como a aprovação que a `/mudar-spec` pede; não peça de novo. Modelos: T-389 a T-394.
2. **Devlog**, com `/registrar-etapa`: entrada, índice e `tempo.html`. O status do índice diz que a implementação está pendente.
3. **Regra do jogo, contrato ou roadmap:** se o item exigir mudá-los, registre a dependência na tarefa e avise. A mudança em si segue o fluxo próprio (`/mudar-spec` ou `/contrato`), com autorização separada.

Não altere código nem testes.

### 6. Entregar

Diga em uma ou duas frases o que foi registrado (ID da tarefa e versão da spec) e dê a mensagem de commit, em inglês, no formato `type/short description in lowercase` (ex.: `docs/t-394 plan discard pile carousel`).

**Não faça o commit**, a menos que o autor peça: nesta dinâmica ele recebe a mensagem. Depois, pergunte pelo próximo item.

## Fim do lote

Quando o autor disser que acabou, liste as tarefas registradas, as dependências entre elas e uma ordem sugerida de execução. Se alguma depender do backend, mostre um único **Aviso de backend**. A implementação começa só com `/tarefa T-nn` autorizada.
