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

## T-305 — Validação parcial em 2026-12-21 · horas: null

Após a T-214 do backend, Chromium via Playwright em /novo, MSW desligado, API localhost:3333 e imagens localhost:8080/assets/. A galeria exibiu os 12 nomes na ordem da T-303, sem Avatar A ou Avatar B. Os 12 WebP retornaram 200 e eram idênticos aos originais. Para cada opção, o clique fechou o modal, o círculo exibiu a imagem decodificada e a reabertura confirmou o ID marcado.

Depois dos 12 apareceram três “Imagem enviada”. A verificação de decodificação parou na primeira (upload-bb0587df-3409-41cd-9b1b-2eec3b6af75a), com ERR_BLOCKED_BY_ORB e EncodingError. GET direto do PNG retornou 404 text/html. Os outros dois GET retornaram 200 (PNG e WebP). Investigação do backend na T-215. Nenhum dado alterado.

Pendentes a troca de classe, criação de grupo, cabeçalho e ficha, além dos cenários abaixo.

Executar os critérios do REQ-287 com conteúdo novo e existente, incluindo os três formatos aceitos e um arquivo inválido. Verificar que uma segunda inicialização preserva edições e não duplica avatares. Nenhuma execução da aplicação, alteração de dados ou correção nesta etapa.

## T-305 — Revalidação após T-215 em 2026-12-21 · horas: null

Chromium via Playwright, localhost:5173, API real localhost:3333, MSW desligado. A tentativa em 5195 falhou por origem não permitida. Na origem configurada, os três uploads anteriores (1×1, 4×2 e 237×260) e suas miniaturas retornaram 200 e decodificaram sem 404, ERR_BLOCKED_BY_ORB ou EncodingError. O primeiro PNG vermelho apareceu no círculo e ficou marcado ao reabrir.

Após troca para Artífice, o retrato persistiu. A Build visível foi igual com o PNG e com Alquimista. POST /parties retornou 201 para Galeria T305 (3bac8864-ffe0-4648-84b4-4c9d41dffe73). Lia manteve o avatarId restaurado na requisição e na resposta. Ao reabrir o grupo, o mesmo PNG decodificou no cabeçalho e na ficha.

PNG inválido retornou 400 ASSET_INVALID. O modal permaneceu aberto com “Envie uma imagem PNG, JPEG ou WebP.” na seção de envio e 15 opções. Três imagens de torre 128×128 (PNG 1622 bytes, JPEG 1986, WebP 1094) retornaram 201. Em cada envio o modal fechou, o círculo carregou, a seleção foi confirmada ao reabrir e a imagem decodificou também após recarga e nova consulta ao catálogo. Ficaram 18 opções e o grupo de validação. Nenhuma exclusão.

O Editor listou só os 12 padrões e abriu Alquimista para edição, sem salvar. Sem divergência no catálogo existente.

## T-305 — Encerramento da FEAT-39 em 2026-12-21 · horas: null

O backend confirmou no devlog 254 que os dois testes da T-214 passaram em processo isolado, sem banco de dados. O conteúdo limpo extraído do commit `3a347d4` continha exatamente os 12 retratos padrão na ordem prevista. A segunda inicialização do `ContentModule` não duplicou registros e preservou integralmente as alterações de nome e imagem feitas pelo caso de uso do Editor.

O backend concluiu a T-215 após receber a revalidação do frontend descrita acima. Com essas evidências e a validação no navegador com API real e MSW desligado, a T-305 está concluída sem pendências do REQ-287. O CONTRATO permanece na v1.124, sem mudanças em documentos compartilhados.

## T-303 e T-304 — Conferência em 2026-12-21 · horas: null

Revisão documental a partir de `e8359d8`. Ambas concluídas na spec 2.101, sem mudança de critérios, código ou contrato.

**T-303.** O devlog 253 do backend (T-214) confirma IDs, ordem, nomes, origem e URLs dos 12 padrões em `GET /catalog/avatars` e os bytes dos 12 originais e das 12 miniaturas. A T-305 conferiu os originais com a API real e MSW desligado. Avatar A/B ficaram nas fixtures isoladas. A inicialização limpa e a repetição após edição estão documentadas no devlog 254 e no encerramento acima.

Na T-215 (devlog 254), cada PNG de teste tinha vínculo com um grupo. O backend preservou ambos e manteve também o WebP 237×260, cuja presença nas fixtures não comprovava a finalidade do envio. Os três continuaram depois dos padrões, sem exclusão ou alteração no banco.

**T-304.** A primeira divergência reproduzida foi o GET 404 do PNG 1×1 já cadastrado. A T-215 confirmou o arquivo ausente, verificou o hash e restaurou o original, a entrada de assets e a miniatura. O GET passou a 200 image/png e a T-305 confirmou a decodificação. Não foi possível atribuir a esse 404 o modal aberto do relato inicial.

Na revalidação acima, o cliente selecionou cada envio aceito (201), fechou o modal e exibiu o retrato. A galeria confirmou a seleção e a nova consulta após recarga confirmou a imagem. A recusa (400) manteve o modal aberto com erro e sem opção extra. A troca de classe, a comparação da Build e o avatarId do grupo confirmaram a escolha livre. Os corpos completos dos três POSTs e os IDs individuais não foram transcritos. Não houve falha reproduzida no frontend que exigisse correção ou teste de regressão. Sem pendência funcional do REQ-287.
