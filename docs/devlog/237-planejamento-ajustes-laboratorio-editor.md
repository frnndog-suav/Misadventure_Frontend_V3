# 237 — Planejamento dos ajustes do Laboratório e Editor

- **Data** 2026-12-04 · **Spec** v1.76, REQ-191 a REQ-195 · **Contrato de referência** v1.58.
- **Retomada** Revisão transversal T-188, devlog 236, e retorno do autor sobre os formulários e a mesa.
- **Horas da sessão** `null`.

Os critérios aprovados estão na SPEC-FRONTEND. A sequência começa pelas notificações e importação, segue por formulário e mesa, Zona e serviços, modal e cobertura de efeitos, e termina com a revisão integrada do ajuste de interface. A restrição de pagamentos é uma entrega separada que depende de acordo com o backend.

A revisão encontrou a lista de problemas no fluxo de importação, a validação por campo no REQ-186, os controles independentes de habilitação de Mercado e Ferreiro, e um seletor de efeitos que oferece quatro ativações além de “Sem ativação”. O contrato já vincula os dados de serviço às respectivas ações de visita e já representa a duração `whileInThisZone`. A inspeção não encontrou uma ativação contratada para impedir pagamentos por custo ou atributo. O acordo precisa cobrir a modelagem e a aplicação em todas as rotas de pagamento, incluindo cartas com vários atributos.

## Verificação prevista

- No Laboratório, provocar falha de consulta e importar JSON inválido pelos dois controles. O toast apresenta o resumo e o modal de importação preserva todos os caminhos e mensagens. Repetir a consulta após recuperação e conferir a volta das cartas.
- Fazer criação e edição com e sem arte em 1280×720 e 2560×1440, incluindo teclado e confirmação ao sair com alterações. Em largura estreita, conferir o empilhamento. Na mesa, abrir uma carta já posicionada e conferir a centralização da imagem dentro da miniatura antes e depois de arrastar e reabrir a coleção.
- Configurar uma Zona com Mercado e Ferreiro, inserir dados e depois desmarcar cada ação. Remarcar deve abrir a seção vazia. Conferir setas vizinhas e opostas, alternância de tipo e sorteio em zona Urbana. A Urbana permanece com quatro setas.
- Conferir as opções de efeito com execução comprovada e editar um efeito existente com múltiplas entradas. Depois do acordo sobre pagamentos, verificar que uma carta com Sanidade e outro atributo é recusada por inteiro enquanto a restrição de Sanidade se aplica e volta a ser elegível ao sair da zona, quando os demais requisitos estiverem satisfeitos.

Esta etapa alterou a SPEC-FRONTEND e o índice do devlog. A verificação documental usa `git diff --check`. Os testes de aplicação ficam nas tarefas de implementação.
