# 213 — T-169 — Imagem enviada que não aparece

- **Data** 2026-12-03 · **Spec** REQ-156 e REQ-157 · **Retomada** registro 212

## Reprodução com MSW

- Os dois cenários Playwright existentes dos REQ-156 e REQ-157 passaram no Chromium.
- Uma verificação adicional no Chromium enviou `red.png`. O editor anunciou o sucesso, repetiu o GET da lista e recebeu HTTP 200 com o ID da imagem. A miniatura usou a URL recebida, mas o GET de `/test-assets/<id>.png` respondeu HTTP 200 com `Content-Type: text/html`. O navegador terminou o carregamento com `naturalWidth = 0`. A fixture já apontava para um arquivo ausente, conforme o registro 191.
- Como controle, um PNG temporário foi servido na mesma URL. O navegador decodificou a imagem na lista após o envio, na miniatura do campo Arte e na pré-visualização da carta. Os arquivos temporários foram removidos após as verificações.

## API real

- Com os serviços ativos, a API em `localhost:3333` respondeu a `/health` com `contractVersion: 1.47`. O servidor de imagens em `localhost:8080` entregou os dois assets existentes com HTTP 200, tipos `image/webp` e `image/png` e os tamanhos declarados pela API.
- O Chromium, com MSW desligado, enviou um PNG de teste de 89 bytes e 4×2 px pelo editor. O POST retornou 201, a nova consulta retornou 200 com o mesmo asset e o GET da URL retornou 200, `image/png` e os mesmos 89 bytes enviados. O navegador decodificou os três assets na lista e, em `mesa.espada`, na miniatura de Arte e na pré-visualização. A carta não foi salva e a imagem de teste foi removida com HTTP 204.
- A instância de desenvolvimento já aberta em :5173 estava servindo o frontend com MSW ligado, embora o arquivo local indique `false`. O teste serviu o código de uma segunda instância, com MSW desligado, na origem aceita pela API (:5173). O Chromium automatizado bloqueou o acesso ao loopback nessa montagem. Na repetição, foi desativada apenas essa checagem no processo de teste. Os pedidos à API e às imagens foram diretos, e a resposta inicial da API foi conferida como externa ao service worker.

## Conclusão

- Com MSW, a miniatura quebra porque a URL da fixture responde com HTML. No cenário anterior do registro 208, o servidor de imagens estava fora do ar. Com a API real e o servidor de imagens disponíveis, o fluxo passou. A investigação não encontrou falha no código do editor ou divergência de contrato que justificasse correção ou Aviso de backend.
