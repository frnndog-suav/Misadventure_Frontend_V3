# 331 — T-237: revisão visual e roteiro da campanha com IA

**Data:** 2026-12-10 · **Spec:** v2.24 · **Contrato:** v1.90 · **Horas:** `null`

Revisão do frontend `83cd995` com as alterações desta entrada, retomada do devlog 330. Em Chromium com MSW, foram conferidos em 1280×720 e 2560×1440 a criação por teclado, a identificação do humano e do ajudante da vez, o avanço e a opção de pular a apresentação, a mesa e o HUD, a negociação, o combate e as métricas da IA no laboratório. Os cenários de conclusão com sucessora, com chefe e com save congelado também passaram com MSW. A campanha integrada já passou na T-128 (devlog 167), e a origem das artes na API real foi validada na T-235 (devlog 329). Nesta etapa, a nova rodada com a API real fica a cargo do autor durante a pausa.

## Comparação visual

| Referência | Conferência |
| --- | --- |
| Prints 001, 002, 004 e 005 | Arte padrão do atributo e ícones sobrepostos, tipo junto ao título, custo de Vigor no nome da habilidade, termos destacados e ajuda do Pico. |
| Print 003 | Formulário à esquerda com as tabelas de habilidades e efeitos e prévia centralizada à direita em desktop. A prévia usa a altura disponível e mantém a proporção do frame. |
| Prints 006 e 007 | Ampliação sobre a mesa com alternância entre carta e arte, menu em coluna com os três atalhos e retorno de foco após Esc. |
| Print 008 e 009 | Avisos em toast, upload que seleciona a capa e busca pelos três componentes de origem e identificação da imagem. |
| Vídeo 008 | A lista exibida em letreiro no vídeo foi substituída por uma ação por linha, na ordem recebida e com rolagem dentro do texto da carta. |
| Print 010 e fundos WebP | Os oito fundos carregam e mudam conforme a categoria nas duas resoluções. O foco alcança Preço de estoque, Lote e Coleção do booster, com os exemplos visíveis e nas descrições acessíveis. A composição da arte transparente e opaca foi conferida no Chromium no devlog 330. |

Os 10 prints, o vídeo e os 17 WebPs foram movidos de `FIXES/` para [correcoes-2026-12-10](../visual-references/correcoes-2026-12-10/). Os 28 arquivos conservam os nomes e os hashes SHA-256. Os WebPs também correspondem aos arquivos usados pelo frontend em `src/assets/card-types/` e `src/assets/item-backgrounds/`.

## Verificações

Em `tests/e2e/editor/card-form-review.spec.ts`, a prévia de 390 px agora é verificada abaixo dos campos e em posição estática, conforme a composição vigente. Em `tests/e2e/party/table.spec.ts`, o cenário de atributo sem arte verifica o fundo e o ícone correspondente na mão e no detalhe. Em `tests/e2e/party/trade-combat-finish.spec.ts`, o cenário de aceite e recusa fecha o popover da zona manualmente antes de revisar a oferta. Os cenários que falharam na revisão inicial passaram nas novas execuções. A aplicação mantém o mesmo código após essas correções dos testes.

Passaram 257 testes de Vitest em `CardFrame.test.tsx` e `CardForm.test.tsx`, a checagem de release `npm run test:build` e os cenários de Playwright selecionados para criação, turno de IA, Editor, mesa, HUD, negociação, combate e conclusão. As duas verificações de navegador do REQ-242 rodaram em um cenário local de revisão. As instâncias Vite de teste foram encerradas e foi confirmada a liberação das portas 5237 a 5241.

## Roteiro da campanha com IA

**🖥️ FRONTEND — TESTE NO CHROME COM A APLICAÇÃO FRONTEND E A API REAL**

O autor executa este roteiro na revisão acima. Use o Vite em modo de desenvolvimento para acessar também o Editor e a ferramenta de Doação. Na raiz `D:\Github\Misadventure_Frontend_V3`, configure `VITE_API_URL` para a API do ambiente de teste e `VITE_USE_MOCKS=false` em `.env.development.local`. Com a API real disponível, laboratório habilitado e a coleção `fixture` preparada conforme o devlog 167, inicie o frontend com `npm run dev` nessa raiz. Abra no Chrome o endereço que o Vite exibir, normalmente `http://localhost:5173`. Use área útil de 1280×720 e de 2560×1440, com zoom de 100%.

1. Abra **Novo jogo**, escolha Guerreiro, crie a personagem Lia com três ajudantes e prossiga pelo fluxo até **Criar grupo**. Espere quatro membros na ordem do grupo, com o humano e as IAs identificados por texto. Confira foco visível e ausência de rolagem horizontal nas duas resoluções.
2. Abra a sessão e encerre uma vez de Lia. Observe os passos das IAs e use **Pular apresentação** em outra vez. Espere a interface voltar à vez esperada com mapa, HUD e mão operáveis. Teste uma oferta de negociação e um convite de combate quando aparecerem. Ao responder, confira o resultado e o membro da vez.
3. Saia da sessão e use **Continuar** no menu inicial. Confirme que o grupo, a zona e o progresso correspondem ao estado salvo.
4. Para conferir o Editor no mesmo ambiente, abra `/lab/editor`, selecione a coleção de teste e abra um item. Alterne a categoria e confira a prévia. Sem arte, espere o fundo da categoria. Com arte transparente, confira o fundo nas áreas vazadas. Com arte opaca na proporção da área de arte, espere cobertura completa. Percorra os três campos de mercado com Tab e confira os exemplos sem salvar o rascunho.
5. Obtenha três Fragmentos. Para encurtar a campanha de teste, use **Laboratório → Doação**, escolha o grupo de Lia, selecione **Fragmento · item de conclusão**, informe quantidade 3 e doe. Volte ao grupo, confirme os três Fragmentos em **Objetivo**, mova Lia até a Mina Velha e use **Concluir dimensão (1 PA)**. Com a sucessora publicada, espere o recibo de recompensa e Pico e a passagem para a Segunda Dimensão. Recarregue e confirme a persistência.
6. Caso de borda em outro save, conclua com a sucessora em rascunho. Espere o recibo e o save marcado como **Congelado** no menu. Após publicar a sucessora no Editor do ambiente de teste, confirme que **Continuar** abre a Segunda Dimensão.

Devolva o resultado da campanha, indicando a resolução e o passo de qualquer divergência. A pausa do Momento 2 vale para os dois repositórios. Após o teste e eventuais ajustes, o início do Momento 3 depende de autorização explícita do autor.

## Retorno do autor

Em 2026-12-10, o autor informou que o teste no Chrome com a API real passou durante a pausa do Momento 2. O próximo passo previsto no roadmap §3 é a autorização explícita do autor para iniciar o Momento 3.
