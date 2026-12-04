# 242 — Zona e formulários de serviços

- **Data** 2026-12-04 · **T-191** · **FEAT-37** · **REQ-193**
- **Retomada** [Planejamento no devlog 237](237-planejamento-ajustes-laboratorio-editor.md) e [T-190 no devlog 241](241-t-190-formulario-arte-miniaturas.md)
- **Horas da sessão** `null`

O formulário reúne título, tipo, local e identificador na primeira seção. Em Setas de conexão, quatro botões de direção operáveis pelo teclado cercam a representação da carta. Uma Zona nova parte de uma seta. O sorteio é uma sugestão local de autoria com uma a quatro setas. A Urbana apresenta quatro setas fixas, inclusive após trocar o tipo ou acionar o sorteio. O salvamento usa a quantidade e, para duas setas, a forma oposta ou vizinha. Ao reabrir a Zona, o editor representa essa forma em uma orientação equivalente.

O editor mostra as ações obrigatórias marcadas e bloqueadas. A ajuda de Movimentar remete às travessias e à autorização da API. As ações automáticas de missão têm ajuda contextual, incluindo Abandonar missão em qualquer zona na própria vez, fora de combate, com missão em aberto.

Ir ao Mercado e Ir ao Ferreiro controlam a visibilidade e a gravação de seus dados. Desmarcar descarta o conteúdo do serviço e salva `null`. Remarcar abre uma configuração vazia. As listas mostram o resumo e a arte disponível ao lado dos campos de edição, com inclusão, remoção e reordenação. A validação de elegibilidade e o cadastro em contexto usam as referências existentes. Vende singles fica junto ao título do Mercado. O Estábulo fica habilitado em zonas Rurais e Habitadas.

`CardForm.tsx`, `cardFormValues.ts`, `ZoneReference.tsx` e `EditorPage.css` concentram as mudanças. O MSW em `handlers.ts` passou a guardar as Zonas criadas e editadas para permitir reabertura nos testes. A cobertura nova está em `CardForm.test.tsx` e `card-form.spec.ts`.

## Verificação

- No Chromium, abrir o Bosque Sussurrante e usar Espaço nos botões de direção para passar de duas setas opostas a duas vizinhas. Salvar e reabrir deve exibir a mesma forma. Ao tentar remover a última seta, ela deve continuar marcada. Em Urbana, conferir as quatro direções marcadas e bloqueadas após trocar o tipo e clicar em Sortear setas.
- No Porto Cinzento, reordenar o Estoque e conferir a ordem após salvar e reabrir. Desmarcar e remarcar as duas ações de visita deve mostrar listas vazias e Vende singles desmarcado. Salvar e reabrir deve conservar as configurações vazias. Com as ações desmarcadas, a gravação deve enviar os dois serviços como `null`.
- Focar Movimentar e passar o mouse em Vende singles. A ajuda deve aparecer em ambos os casos. Conferir que Esc fecha a ajuda aberta pelo foco.
- Passaram 208 testes em cinco suítes do Vitest. No Chromium com MSW, 40 dos 41 cenários passaram na execução conjunta. A atualização do Vite durante a execução interrompeu o cenário de Item em 2560×1440, que passou na repetição isolada. Typecheck, ESLint, Prettier e `git diff --check` passaram. As instâncias do Vite usadas na verificação foram encerradas e a porta 5173 foi liberada.
- A revisão integrada no navegador com API real segue na T-193.
