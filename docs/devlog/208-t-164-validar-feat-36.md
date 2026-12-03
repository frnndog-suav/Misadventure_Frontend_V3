# 208 — T-164: validar a FEAT-36 com a API real

- **Data:** 2026-12-03 · **Spec:** T-164 marcada (REQ-166, REQ-169) · **Contrato:** v1.48 (FEAT-36 `validado`) · **Roadmap:** v1.40

## O que foi feito
- Backend real em `http://localhost:3333` (`/health` → `contractVersion` 1.47); asset `<red>` (`b78a2826…06c1.png`) já existia no banco.
- Coleção `mesa` criada no editor por HTTP com as 4 cartas da seção (moldes da coleção `base`, campos da seção sobrepostos; nomes trocados para Força, Espada, Manto e Lobos para o cenário `q=espa`). `mesa.espada` publicada com `<red>`.
- Cenários HTTP (script Node com `fetch`, fora do repositório): 21 de 21 conferências passaram — lista completa em ordem e igual ao `GET` de cada carta, arte da espada, os 13 filtros (sozinhos e combinados), `400` com os dois `fields` e `404` `COLLECTION_NOT_FOUND`.
- Tela com o MSW desligado (`.env.development.local`, spec Playwright temporária, apagada depois): `/lab/editor?colecao=mesa` mostra as 4 cartas renderizadas; Filtros → Equipamento (2) → Slot Arma (1, Espada) → Limpar filtros (4).

## Não rodado / observações
- Laboratório desligado (`404 NOT_FOUND`): pede reiniciar o backend; fica com o e2e do backend, como nas FEATs anteriores.
- O servidor de imagens (`:8080`) não estava no ar (só o Postgres no Docker): a Espada mostrou a arte padrão "?", o comportamento esperado da REQ-155 com falha da imagem. A `imageUrl` da API está correta; a exibição da arte real já foi validada na FEAT-35.
- A coleção `mesa` ficou no conteúdo do backend (dado de teste).

## Commit sugerido
`docs/feat-36 validated against real backend`
