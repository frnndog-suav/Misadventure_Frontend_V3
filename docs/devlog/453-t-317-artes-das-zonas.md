# 453 — T-317: artes das zonas

2026-12-22 · T-317 · concluída, sem mudança de código · REQ-294 · D-164 · SPEC 2.120 · CONTRATO 1.132 · horas: null

## Causa

O jogo do vídeo usa a coleção `base` (Costa Velha), não a `123-123-123`. Só 1 das 22 zonas da `base` tem arte cadastrada. Sem arte, o REQ-294 pede a textura de madeira e o título, que é o que a tela mostra. Não foi encontrado defeito no frontend.

## Evidências (arquivos de conteúdo do backend e servidor de imagens)

| Caso | Resultado |
|---|---|
| Zona com arte visível | `base.ashen-caldera` (Caldeira de Cinzas): imagem registrada, `200 image/webp` |
| Zona sem arte | `base.harbor-town` (Vila do Porto) e outras 20 da `base`: sem `artAssetId` |
| Arte cadastrada que falha | Nenhuma nas duas coleções. As 40 zonas da `123-123-123` também respondem `200 image/webp` |
| Publicação | As 618 cartas da `123-123-123` estão em rascunho e não entram em jogos novos. A dimensão dela tem `releaseOrder` 2. A da Costa Velha tem 1 |

## Decisão do autor (2026-12-22)

Colocar arte nas 21 zonas da `base`, podendo reaproveitar as imagens da `123-123-123`. Rejeitados: publicar a `123-123-123` e deixar como está. O contrato permite editar carta publicada sem mudar o identificador (FEAT-31).

## Artes aplicadas

Pares escolhidos pelo tipo e pelo nome das zonas e aceitos pelo autor.

| Zona da `base` | Arte da zona da `123-123-123` |
|---|---|
| Abadia Aureliana | Templo do Sol Dourado |
| Bosque dos Sussurros | Bosque dos Sussurros |
| Cidade da Coroa | Valoria, a Capital Real |
| Clareira do Carvalho Ancião | Clareira da Árvore-Mãe |
| Cripta Submersa | Abismo dos Ecos Esquecidos |
| Distrito das Fundições | Forja Arcana dos Golems |
| Estepe Dourada | Planície dos Ventos Livres |
| Fazendas de Campocinza | Fazenda da Colina Verde |
| Floresta Nebulosa | Floresta Negra de Espinhos |
| Forte de Ferro | Fortaleza da Muralha de Ferro |
| Lago Vítreo | Lago do Espelho Sombrio |
| Lodaçal de Águaturva | Brejo das Raízes Retorcidas |
| Mar de Dunas | Dunas do Sol Escaldante |
| Penhascos Quebra-Tormenta | Falésias do Vento Salgado |
| Pico Gélido | Pico da Coroa Gelada |
| Porto de Salmar | Aldeia dos Pescadores de Bruma |
| Profundezas Anãs | Minas Abandonadas de Ferro-Fundo |
| Rio de Prata | Rio Prateado de Vau-Fundo |
| Ruínas da Torre de Vigia | Castelo das Torres Quebradas |
| Vila de Vale-Oco | Vila do Carvalho Dourado |
| Vila do Porto | Porto de Maré-Alta |

## Verificação e pendências

- As 21 cartas foram gravadas por `PUT /lab/content/cards/:cardId`, com autorização do autor. No `content/base/zone.json` do backend só `artAssetId` mudou.
- As 22 zonas respondem no catálogo com a arte. Imagem e miniatura abrem.
- Mapa conferido no navegador com a API real, em 1920 × 1080 e 1366 × 768, num grupo já existente: as 22 peças carregam a arte, opaca. A abertura da sessão foi respondida pelo teste, para não gravar no save.
- Sem e2e, lint, typecheck ou build, porque só documentos mudaram neste repositório.
- Pendente: commit do conteúdo no backend (autor). Próxima tarefa: T-318, com autorização do autor.
