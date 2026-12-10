# 329 — T-235: origem da arte com MSW

**Data:** 2026-12-10 · **Spec:** v2.21 · **Requisito:** REQ-241 · **Horas:** `null`

Retomada do devlog 328 após o aceite do backend. O `docs/CONTRATO.md` v1.88 foi sincronizado integralmente e conferido por hash com o arquivo do backend. O §3 contém o aditivo acordado e o §5 registra o aceite.

O cliente em `src/api/editor.ts` envia `originAlias` e `originId` juntos quando os dois valores estão preenchidos e interpreta campos legados ausentes como nulos. Os formulários em `CardForm.tsx`, `ClassForm.tsx` e `CollectionPage.tsx` usam o identificador exibido ou escolhido durante a edição. A classe ganhou envio de imagem pelo formulário. `AssetPicker.tsx` e `assetPickerOption.ts` compartilham o rótulo e os termos de busca. O vínculo usa o ID da imagem selecionada.

Os handlers e fixtures do MSW apresentam a origem histórica em listagem, upload e PATCH de apelido. A fixture `arte-com-origem.png` devolve o mesmo par mesmo quando o pedido leva outra origem. Os testes em `editorAssets.test.tsx` e `CardForm.test.tsx` cobrem o multipart, a leitura da origem devolvida, reenvio, par incompleto e seleção preservada após recusa. O teste inicial falhou porque o schema descartava os campos de origem. Os pedidos concorrentes exercitam o tratamento das respostas no cliente com uma origem persistida simulada.

No Chromium com MSW passaram três cenários em `tests/e2e/editor/classes.spec.ts` e `collections.spec.ts`, com o observador de multipart em `helpers.ts`. Conferiram o envio de classe e coleção ainda não salvas, busca por alias sem acento, ID de origem e ID da imagem, seleção da origem devolvida e a regressão do upload de capa da T-234. As instâncias Vite usadas nos testes foram encerradas.

Passaram os 332 testes dos quatro arquivos de Vitest afetados, o typecheck, o ESLint e o Prettier dos arquivos de código alterados e `git diff --check`.

O frontend está pronto com MSW. Após a entrega do backend, validar os cenários do aditivo com MSW desligado. O caso de borda é enviar em paralelo os mesmos bytes inéditos com um pedido sem origem e outro com origem. Ambos devem receber o mesmo ID e o mesmo par persistido, inclusive quando o pedido sem origem vence. Conferir também rejeição multipart, importação, reutilização e persistência após reinício.

Na retomada para integração, o CONTRATO v1.89 foi copiado integralmente e conferido por hash com o arquivo do backend. O `/health` recusou conexão na porta 3334, por IPv4 e IPv6. Na porta 3333 o `/health` respondeu v1.89, mas a biblioteca consultada não contém o asset legado do devlog BE 198, e o nginx devolveu 404 para esse arquivo. A validação aguarda a instância descartável na porta 3334. As verificações enviaram somente consultas de leitura.

Na nova tentativa, a porta 3334 respondeu `health` v1.89 com o conteúdo descartável. Passaram as duas listagens e o reenvio do legado com origem nula, a leitura da imagem no nginx, as seis recusas multipart (três entradas inválidas para hash novo e legado) e os dois pares de uploads concorrentes. O WebP conservou `Bosque / bosque`; no PNG grande venceu o pedido só com arquivo, com origem nula. Em ambos os pares houve dois `201` e uma entrada na lista por hash.

No Chromium com MSW desligado, o upload de `red-4x2.png` antes de salvar a carta retornou `201` com `Bosque de Origem / fixture.bosque-de-origem`. As duas listagens e o reenvio com outro par devolveram a mesma origem. A busca por alias, ID de origem e ID da imagem passou. O Vite de teste foi encerrado. A imagem ficou no ambiente descartável para a conferência após reinício do Nest (PID anterior 22384), seguida dos cenários de vínculo, alteração de apelido e importação.

Após o reinício (PID 21436, health v1.89), o seletor de capa no Chromium e as duas listagens confirmaram `Bosque de Origem / fixture.bosque-de-origem`. O Editor vinculou o PNG como capa de `t235-origem-mxi0drya` e alterou o apelido para `Apelido de validação T-235`, preservando a origem em ambas as operações. O export v2 embutiu o PNG com `id`, `contentType` e `base64`. A importação com `replace=true` retornou `201` e preservou o vínculo e a origem.

A coleção de teste foi removida (`204`). A exclusão do asset, esperada em `204` no cenário sem referências, respondeu `409 CONTENT_IN_USE` («Este conteúdo é usado por algum save e não pode ser apagado.»). O hash também aparece em um avatar enviado no catálogo e em um fundo enviado pelo jogador. Os registros preexistentes foram preservados. A recriação com origem nula aguarda um PostgreSQL de teste isolado, sem essas referências. A T-235 permanece aberta e o Vite de teste foi encerrado.

Com PostgreSQL isolado e API real v1.89 em `localhost:3334`, o cenário restante passou por HTTP. A coleção de teste `t235-origem-mxi0j7ox` usou `red-4x2.png` como capa e foi exportada em v2. A exclusão da coleção e a exclusão do asset devolveram `204`. A ausência do hash foi confirmada na lista antes da importação do mesmo export, que devolveu `201`. Ambas as listagens devolveram uma única entrada com ID `b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png`, `originAlias: null` e `originId: null`. A coleção recriada ficou no banco isolado com a capa vinculada. A SPEC-FRONTEND v2.22 fecha a T-235 e o CONTRATO v1.90 registra o aceite da validação.
