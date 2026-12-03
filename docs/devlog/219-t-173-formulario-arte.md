# 219 — T-173 — Formulário de carta e arte

- **Data** 2026-12-03 · **FEAT-37** · **Spec** REQ-177 · **Contrato** v1.51
- **Retomada** T-172 validada no registro 218.

## Implementação

- `CardForm.tsx` e `EditorPage.css` exibem a imagem original inteira no painel de arte. Em telas largas, o painel fica ao lado dos campos, acima da pré-visualização da carta.
- O formulário envia PNG, JPEG ou WebP pela mutação existente de `POST /lab/content/assets` e seleciona o asset devolvido. O envio grava a imagem na biblioteca independentemente do salvamento da carta. A falha exibe o erro junto ao controle e preserva a arte selecionada e os demais campos.
- A ajuda de Criatura cobre os campos de inimigo e montaria. `CardPage.tsx` mantém a barra de tipos durante a criação e usa a guarda existente para descartar o formulário na troca de tipo. A mesma guarda protege a troca de aba e a saída.

## Verificação

- Antes da implementação, os três testes focados falharam pela ausência do painel, da barra durante a edição e do controle de upload.
- Vitest executou os testes do Editor e do cliente de imagens, com 294 testes aprovados em 12 arquivos. A cobertura inclui seleção de um ID recém-devolvido, falha no segundo envio e cancelamento da troca de tipo.
- No Chromium com MSW, `card-form.spec.ts` verifica a imagem carregada com sua URL e proporção, o painel ao lado dos campos, a pré-visualização, o salvamento, a ajuda de Criatura e as guardas de tipo, aba e saída. O cenário de borda envia uma imagem recusada com 413 depois de um upload aceito e confere que a arte anterior segue selecionada.
- `EditorPage.test.tsx` e `cards.spec.ts` passaram a esperar a barra com o tipo selecionado. `helpers.ts` identifica a região “Cartas” pelo nome exato para evitar ambiguidade com “Mesa de cartas”.
- A execução final aprovou os 41 cenários do Editor no Chromium com MSW, em um worker e sem usar a tentativa extra. As falhas iniciais de REQ-24 e REQ-169 não se repetiram. O teste do painel passou após fornecer ao navegador um PNG válido para a URL da fixture.
- TypeScript, ESLint, Prettier nos arquivos de código alterados e `git diff --check` passaram. A instância do Vite dos testes foi encerrada e a porta 5173 ficou livre.

## Pendências

- A busca completa de arte segue na T-177. A validação da FEAT-37 contra a API real está planejada para a T-178.
