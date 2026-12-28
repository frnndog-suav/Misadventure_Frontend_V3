# 513 — Avatar na API real e fechamento da FIXES

2026-12-28 · T-355 · REQ-328 · D-180 · FEAT-34 · horas: 0,5

Retomada de 512. Ao conferir os oito pontos contra as imagens e os quadros dos três vídeos, o avatar do ponto 8 continuava sem correção comprovada. Em FIXES/ponto5.mp4 a partida e3b86753 mostra o Guerreiro e em FIXES/ponto8.mp4, na mesma partida, a letra G. A T-355 (503) só preservou o avatar no MSW. Os testes com MSW não detectavam a perda.

## Diagnóstico

- O `POST /parties` da tela Novo jogo leva o `avatarId` escolhido (corpo capturado no navegador). Com `avatarId: null` a mesa mostra a letra da classe, conforme REQ-155. Trocando só esse campo na resposta, a imagem carrega.
- Nas 850 partidas do banco, nenhuma das 474 com revisão 3 ou maior tinha avatar no host. As 6 com avatar estavam na revisão 1 ou 2.
- Causa confirmada pelo backend: o membro era reconstruído durante as ações sem preservar `avatarId`. Corrigido lá, com o contrato inalterado. Nenhuma mudança no código do frontend.

## Validação

Chromium sem MSW, API em localhost:3333 e imagens em localhost:8080, 1280×720. API e tela conferidas em cada etapa.

- Partida 8fdec0a0 (guerreiro, revisão 4): imagem ao abrir e ao recarregar.
- Partida nova 8eafabae, "Validação avatar" (monge): imagem ao criar e abrir (2), mover (3), iniciar evento (4), revelar carta (5) e recarregar (5). Ficou salva no banco, em combate.

Com MSW, 27/27 cenários Playwright de REQ-299, REQ-317 e REQ-321 a REQ-329. Na etapa Classe, 12 classes com os textos de docs/CONTEUDO-CLASSES.md injetados no navegador couberam sem rolagem em 1280×720, 1440×900 e 1920×1080, o que cobre a limitação de quantidade de classes registrada em 505. Os oito pontos estão resolvidos.

## Fechamento

Por decisão do autor, FIXES foi apagada inteira (cinco imagens, três vídeos e dois ZIPs de fontes) em vez de arquivada. D-180 ajustada na spec v2.175. Os arquivos dos ZIPs são idênticos por SHA-256 aos de src/ui/fonts. Para consultar as referências, usar o histórico do Git: `git show f19af46:FIXES/ponto4.png > ponto4.png`.

## Pendências fora da FIXES

- Combate em 1280×720: o nome "Cavaleiro do Bracelete" quebra no meio das palavras na carta. Relação com a troca de fontes (497) não verificada.
- Combate: o tipo do inimigo aparece em inglês ("spiritual").
- A partida e3b86753 segue com `avatarId: null`. O backend informou que o valor é recuperável.

Commit sugerido: `docs/close solo review and remove fixes folder`
