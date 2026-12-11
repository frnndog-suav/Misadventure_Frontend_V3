# 332 — T-238, revisão visual das cartas

**Data** — 2026-12-11 · **Spec** — v2.25 · **Contrato** — v1.90 · **Horas** — `null`

Retomada da revisão do Momento 2 a partir do devlog 331. O autor aprovou o REQ-243, incluindo o popover nos contextos que usam a face resumida, o zoom em toda a mesa e o Vigor no custo estruturado da habilidade.

## Alterações

- O frame compartilhado resume as habilidades, acrescenta o ícone de momento de uso quando há restrição, ajusta o tamanho do ícone de tipo ao medalhão de Pico e aplica o vidro à caixa de título. A categoria tem destaque e tooltip. A faixa redundante das cartas de item foi removida.
- O Editor permite arrastar pela arte, usa a roda para zoom sobre toda a mesa e reserva a rolagem do painel do visualizador para uma seleção fixada. A arte ampliada cabe no painel e o seletor de coleção fica acessível. O menu, o visualizador, a prévia e o jogo usam o popover compartilhado com a apresentação completa.
- O stepper compartilhado por equipamentos, montarias e inimigos apresenta **Vigor a pagar** em **Números e custo** quando a habilidade pode ter custo. O campo usa `Cost.spendVigor`; a edição de fórmula permanece disponível. O contrato e as chamadas à API continuam usando o custo existente.
- O botão global **Voltar ao topo** acompanha a rolagem da página e respeita a preferência de movimento reduzido.

## Referências e verificações

Os oito prints, dois vídeos e dois ícones foram movidos para [correcoes-2026-12-11](../visual-references/correcoes-2026-12-11/), com SHA-256 conferido. Os ícones usados na aplicação são `in-combat.png` e `outside-combat.png` em `src/assets/abilities/`. A pasta `FIXES` foi removida.

Passaram 20 cenários Playwright no Chromium com MSW, os testes unitários afetados e a checagem do build de release. Os cenários incluem formulário e prévia a 390 px, Editor e detalhe na mão nas duas resoluções de desktop. As instâncias Vite iniciadas para os testes foram encerradas e as portas 5173, 5263 e 5265 foram liberadas.

## Roteiro de revisão

Roteiro em Chromium com MSW, no Editor com a coleção de teste, a 1280×720 e 2560×1440. Clique numa carta e abra **Ver informações da carta** pelo menu. Feche com Esc e confirme o retorno de foco à carta. Abra também pelo visualizador. Amplie a arte, confira que cabe inteira e abra a lista de coleções. Arraste a partir da imagem e use a roda sobre a carta. Espere deslocamento da carta e zoom da mesa. Com a carta fixada, role sobre o visualizador.

Em um formulário de equipamento, informe 12 em **Vigor a pagar**, conclua a habilidade e reabra sua edição. Espere o mesmo valor. Role a página e use **Voltar ao topo**. Como caso de borda, uma habilidade disponível a qualquer momento fica sem ícone de momento de uso. O teste da face cobre também recarga zero e Vigor variável.

A aprovação da campanha com API real está registrada no devlog 331. A revisão complementar usa MSW e a pausa do Momento 2 segue vigente.

## Retomada do retorno ao topo

**Data** — 2026-12-11 · **Horas** — `null`

Em Novo jogo, o painel **Detalhes da classe** rolava sem acionar o botão. O novo cenário do REQ-243 reproduziu a falha no Chromium com MSW, enquanto o cenário da página de Regras passou.

`src/features/party/NewGameClass.tsx` identifica o painel como área principal de rolagem. `src/ui/ScrollToTop.tsx` considera essa área, limita o limiar à metade do percurso disponível quando ele é curto e atualiza o destino ao navegar. O botão desaparece se a etapa for fechada enquanto o painel estiver rolado.

Em `tests/e2e/rules/rules.spec.ts` e `tests/e2e/party/new-game.spec.ts`, os cenários verificam que o botão começa oculto, aparece ao rolar, zera a posição da área correta e volta a ficar oculto. Em Novo jogo, o teste usa movimento reduzido, confere que a posição da página é preservada e volta à etapa Identidade com o painel ainda rolado para verificar que o botão desaparece.

Passaram os 15 cenários dos dois arquivos no Chromium com MSW e, após acrescentar o caso de troca de etapa, os dois cenários do REQ-243 passaram novamente. A checagem de tipos e o ESLint dos quatro arquivos TypeScript alterados passaram. As instâncias Vite iniciadas nesta retomada foram encerradas e a porta 5173 foi liberada. A pausa do Momento 2 segue vigente.
