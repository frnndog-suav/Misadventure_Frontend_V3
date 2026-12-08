# 300 — Validação da FEAT-40 contra o backend real

**Data:** 2026-12-08 · **Contrato:** v1.82 · **Roadmap:** v1.56

## Objetivo
Rodar o cenário da FEAT-40 (miniaturas) contra a API real, depois que o backend corrigiu o 404 da miniatura no servidor de imagens.

## Como foi verificado
Backend em `http://localhost:3333` (health `1.81`), imagens em `http://localhost:8080`:
- `POST /lab/content/assets` com um PNG 848×1264 gerado na hora → resposta com `thumbnailUrl` = `…/assets/thumbs/<id>.png.webp`.
- `GET` na miniatura → `200`, `Content-Type: image/webp`, 258×384, `Cache-Control: public, max-age=31536000, immutable`.
- Respostas reais de `/catalog/collections`, `/lab/content/assets` e `/player/map-backgrounds` validadas com os schemas de `src/api/` (teste temporário, apagado).
- Imagem de teste apagada (`204`); a miniatura passa a dar `404`.

## Observações
- Uploads antigos de fundo do mapa trazem `thumbnailUrl` igual a `imageUrl` (previsto no contrato enquanto a migração `assets:thumbnails` não rodar).
- O e2e `tests/e2e/party/images.spec.ts` (REQ-217) é só com MSW: depende de uma carta com arte na fixture; com o backend real (conteúdo `base` sem arte) não se aplica.

## Commit sugerido
`chore/feat-40 validada contra o backend real`
