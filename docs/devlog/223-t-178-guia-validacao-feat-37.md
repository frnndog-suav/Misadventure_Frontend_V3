# 223 — T-178 — Guia de geração e validação real da FEAT-37

- **Data** 2026-12-03 · **FEAT-37** · **Spec** REQ-175 a REQ-181 · **Contrato** v1.52
- **Retomada** Registro 222 do frontend e registro 159 (T-155) do backend.
- **Horas da sessão** `null`.

## Ambiente e arquivos

- Chromium com MSW desligado, API em `http://localhost:3333`, laboratório habilitado e `GET /health` com `contractVersion: "1.52"`. Imagens em `http://localhost:8080/assets`. Dados da cópia descartável `t155-Sdohqc` e coleção inicial `t155-seed`.
- Cópias integrais de `docs/CONTRATO.md` v1.52 e `docs/ROADMAP.md` v1.44 conferidas por SHA-256 com o backend.
- `docs/PROMPT-GERACAO-DE-CARTAS.md` descreve importação de uma coleção e os dois modos de lote. Os exemplos de cartas e coleções passaram pela prévia e gravação na API real. O export v2 do exemplo também passou pela rota de coleção única. As gravações dos três exemplos foram removidas e o conteúdo em disco voltou ao estado anterior.

## Cenários da API real

| Cenário | Resultado |
| --- | --- |
| Arte legada | O seletor encontrou o mesmo PNG pelo nome da carta publicada, pelo nome do rascunho, pelo apelido, pelo ID e pela URL. O PNG servido pelo nginx tem os mesmos bytes do arquivo de entrada. |
| Apelido e reenvio | O Editor salvou `Arte de Verificação` e o catálogo em disco manteve o valor. Após o reinício pelo autor com o mesmo `CONTENT_DIR`, a busca no Editor encontrou o apelido e o reenvio de `red-4x2.png` devolveu `201` com o mesmo ID e apelido. O catálogo continuou com uma única imagem. |
| Lote de cartas | Prévia `rejected / accepted / rejected`. A criação de `livre` via API entre prévia e confirmação causou `CONTENT_ID_TAKEN / CONTENT_ID_TAKEN / CONTENT_INVALID`. O Editor enviou o lote integral e exibiu o recibo efetivo na ordem do arquivo. |
| 501 posições | Prévia pelo Editor e gravação direta pela API devolveram `400 CONTENT_INVALID` com campos. A interface exibiu o erro sem oferecer confirmação. |
| Falha recuperável | Antes do lote misto de coleções, a prévia aceitou quatro unidades. Com o diretório de destino obstruído, a confirmação retornou `imported / rejected / rejected / imported`. A segunda retornou `CONTENT_WRITE_FAILED` com `fields: []`. A terceira perdeu a referência em `collections.2.cards.0.card.boosterCollectionId`. A imagem exclusiva desapareceu do catálogo e do disco, e a compartilhada permaneceu. O diretório de obstrução foi removido. |
| Lote de coleções | Prévia `rejected / accepted / rejected`, sem imagem nova. Confirmação `rejected / imported / rejected`. A coleção existente ficou intacta, a imagem inédita apareceu no nginx com os bytes esperados e apelido nulo, e a recusa interna apontou `collections.2.cards.0`. |
| Hash conhecido em export v2 | A importação preservou o ID e o apelido do PNG e adicionou o vínculo `t155-conhecida.arte`, Arte importada. |
| Ordem de referências | Prévia `rejected / accepted / accepted`; confirmação `rejected / imported / imported`. Só a posição que apontava para uma coleção futura foi recusada. |

Todas as prévias verificadas mantiveram os arquivos do ambiente pelos hashes. O Editor mostrou o aviso sobre a prévia informativa e a revalidação, além do recibo por posição com ID, estado e campos de erro quando presentes.

## Restauração e retorno ao backend

- As coleções, a carta concorrente, a imagem de teste e a obstrução foram removidas. Após verificar a persistência, o Editor enviou `PATCH` com `{ "nickname": null }` e recebeu `200`. O catálogo ficou com uma única imagem, apelido nulo e os dois vínculos originais, `t155-seed.publicada` e `t155-seed.rascunho`.
- A validação real da T-178 foi concluída sem divergências. As cópias integrais do CONTRATO v1.53 e do ROADMAP v1.45 foram sincronizadas e conferidas por SHA-256 contra os originais do backend. A FEAT-37 consta como `validado` no CONTRATO §3 e nas colunas de backend e frontend do ROADMAP §3.
- A instância do Vite usada pela validação foi encerrada e a porta 5173 ficou livre. Prettier e `git diff --check` passaram para a documentação alterada no frontend.
