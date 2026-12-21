# 438 — Galeria padrão e upload no Novo jogo

2026-12-21 · REQ-287 · D-158 · planejamento · horas: null

O print de /novo mostra Avatar A e Avatar B, nomes das fixtures do contrato, e duas opções “Imagem enviada”. O autor relatou que, ao enviar uma imagem, o modal permaneceu aberto e a miniatura apareceu vazia. Formato, ambiente, respostas HTTP e origem desses dois registros ainda são desconhecidos. Preservá-los enquanto houver dúvida.

## T-303 — Conteúdo

Originais conferidos em `assets-src/avatars/`, todos com extensão `.webp`: alquimista, artifice, bardo, bruxo, clerigo, druida, feiticeira, guerreiro, ladino, mago, monge e patrulheiro. A lista identifica arquivos. Os IDs e a ordem vêm de `GET /catalog/avatars`.

Retomar identificando o catálogo ativo. Coordenar a entrega dos originais ao backend e conferir a separação entre conteúdo padrão e fixtures. Verificar referências de grupos e conflitos com conteúdo editado antes da atualização. O contrato atual cobre catálogo, imagens, Editor e envio. Nenhuma alteração de API proposta.

## T-304 — Diagnóstico

Em `NewGameIdentity.tsx`, o sucesso aciona a escolha e a miniatura usa `RemoteImage` com substituto vazio. O teste REQ-212 em `NewGame.test.tsx` já cobre seleção e fechamento. Verificar também se o navegador decodifica a imagem.

1. Reproduzir com arquivo válido conhecido e registrar formato, tamanho, ambiente e estado do modal. Comparar com o arquivo original do relato se disponível.
2. Conferir o status e o corpo de `POST /player/avatars` (esperado 201), o tratamento da resposta pelo cliente, a atualização da galeria e o ID selecionado. Comparar com nova leitura de `GET /catalog/avatars`.
3. Conferir a requisição de `imageUrl`, tipo de conteúdo, decodificação e dimensões naturais da imagem visível. Distinguir erro de envio, falha de atualização e falha de exibição. Registrar separadamente o fechamento do modal e a renderização.

## T-305 — Validação pendente

Executar os critérios do REQ-287 com conteúdo novo e existente, incluindo os três formatos aceitos e um arquivo inválido. Verificar que uma segunda inicialização preserva edições e não duplica avatares. Nenhuma execução da aplicação, alteração de dados ou correção nesta etapa.
