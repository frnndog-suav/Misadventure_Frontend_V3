# 212 — T-168 — Ações rápidas e ampliação no visualizador

- **Data** 2026-12-03 · **Spec** REQ-173, REQ-167, REQ-168 e D-82 · **Retomada** T-167 no registro 211

## Alterações

- `CardTable.tsx` e `EditorPage.css` posicionam o menu junto do ponteiro ou da carta pelo teclado. A ação “Editar carta” usa a rota existente de edição e apresenta o nome da carta em negrito. Esc, clique fora e um novo botão direito devolvem o foco à carta da mesa.
- `CardViewer.tsx`, `CardEnlargement.tsx`, `CollectionsSection.tsx` e `CardsSection.tsx` abrem o diálogo a partir da carta focável do visualizador. A arte ocupa a mesa sem corte e o diálogo devolve o foco à carta do visualizador.
- `CardTable.tsx`, `CardsSection.tsx`, `CollectionsSection.tsx` e `EditorSplit.tsx` encaminham a roda sem Ctrl ao painel do visualizador enquanto houver carta fixada. Ctrl com a roda mantém o zoom da mesa.
- `CardTable.test.tsx` e `card-enlarge.spec.ts` atualizam os cenários do REQ-168 e cobrem o menu e o encaminhamento da roda do REQ-173.

## Verificações executadas

- Antes da implementação, o unitário do menu falhou porque a mesa ainda abria o diálogo e o e2e do REQ-168 falhou porque a carta do visualizador ainda não era focável.
- Passaram os 312 testes unitários do editor e do cliente do editor, a checagem de tipos e o lint dos arquivos TypeScript alterados.
- Ao fechar a ampliação com o ponteiro sobre a mesa, o navegador disparava a entrada do ponteiro na carta que estava sob o diálogo. A prévia da mesa agora acompanha o movimento do ponteiro para que esse evento de entrada não troque a carta que recebe o foco.
- Na execução final dos 39 e2e do editor no Chromium com MSW, 37 passaram na primeira tentativa e dois passaram na repetição. As instabilidades foram a seleção da coleção no cenário `CONTENT_INVALID` (REQ-21) e a confirmação ao voltar com alterações na coleção (REQ-24). Os cenários da T-168 passaram na primeira tentativa dessa execução.

## Roteiro de verificação

**🖥️ FRONTEND — VERIFIQUE NO CHROMIUM COM MSW**

1. Abra `/lab/editor?colecao=fixture`. Use o botão direito numa carta da mesa. Confira que aparece junto do ponteiro a única opção “Editar carta”, com o nome em negrito. Repita com Shift+F10 ou a tecla de menu e confira que o menu aparece junto da carta.
2. Feche o menu uma vez com Esc, outra com clique fora e outra com o botão direito. Confira o foco na carta da mesa após cada fechamento. Reabra o menu e escolha a opção. Confira que a página de edição corresponde à carta.
3. Volte à coleção e clique numa carta para fixá-la. Use o botão direito na carta do visualizador. Confira que o diálogo cobre a mesa e mostra a arte inteira. Feche com Esc, clique ou botão direito sobre o diálogo. Confira que a carta permanece fixada, recebe o foco e abre novamente com Shift+F10 ou a tecla de menu.
4. Com o ponteiro na mesa e uma carta fixada, gire a roda e observe a rolagem do visualizador. Reduza a altura da janela se a carta couber inteira no painel. Gire a roda com Ctrl e confira o zoom da mesa. Solte a carta com Esc na mesa. Caso de borda, gire a roda sem Ctrl e confira que nenhum painel e nem a página rolam.
5. Caso de borda, fixe uma carta sem arte e amplie a partir do visualizador. Confira que o diálogo usa a arte padrão.

## Pendências

- A T-169 trata a investigação da imagem enviada que não aparece.
