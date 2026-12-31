# Misadventures (frontend) — Especificação

> **Versão da spec:** 2.261 · **Data:** 2026-12-30
>
> Spec-anchored: toda mudança de comportamento do frontend começa aqui, é aprovada pelo autor e só depois vira teste e código. As **regras do jogo** não ficam aqui: estão em [`README.md`](README.md) e são citadas por seção (D-03).

## 1. Visão

**O quê:** o cliente do Misadventures, um TCG/RPG cooperativo jogado em vezes alternadas (README 1). Roda na web, no navegador de PC, ligado a um servidor remoto. O executável Tauri (README II.2, decisão F28) está adiado por decisão do autor (D-72).

**Papel do frontend:** mostrar o estado da partida que o backend envia, com destaque para os termos do jogo, cartas legíveis e animações simples no estilo PSX, e enviar as intenções do jogador. O backend é autoritativo desde o início (README II.1).

**Para quem:** o jogador, no PC (README II.1). O autor também usa o laboratório de testes (README II.6) nos builds de dev.

**Fora do escopo do frontend:**
- qualquer regra do jogo: sorteios, cálculos, validação de ações, IA de jogador, IA dos inimigos, gerador de mapa (tudo no backend);
- modos além da Campanha, raides e exploração de zonas (README 1.4, 22, 3.6);
- autenticação até a FEAT-25 (os detalhes são decididos pelo autor na hora, decisão F29);
- a seção "Melhorias para o futuro" do Apêndice B.

**Ordem de entrega:** a do [`ROADMAP.md`](ROADMAP.md): fundação → um jogador → ajudantes de IA → online (README III.4).

## 2. Regras do domínio

- **Fonte única:** [`README.md`](README.md), Parte I (regras) e Parte II (requisitos técnicos). Esta spec cita a seção (`README 14.2`) e nunca copia a regra (D-03).
- **Decisões do autor:** Apêndice B do README. Elas não se reabrem. Em situações não cobertas, vale a ordem de desempate do início do Apêndice B.
- **O que o frontend precisa saber de uma regra:** só o necessário para **exibir** (o que aparece, em que ordem, com que texto) e para **enviar a intenção certa**. Valores, permissões e resultados vêm do backend.
- **Termos do jogo:** o glossário de [`CONTRATO.md`](CONTRATO.md) §2 liga o termo em pt-BR ao identificador. É a lista de partida dos termos com destaque e tooltip (README II.4).
- **Mudança de regra:** começa no README (nova revisão B.N no Apêndice B, com aprovação do autor) e gera um **Aviso de backend** para a cópia do README chegar ao backend.

## 3. Arquitetura

### 3.1 Glossário

Em [`CONTRATO.md`](CONTRATO.md) §2, porque os identificadores são compartilhados com o backend. Termos que só existem na interface (sem identificador no contrato) entram aqui quando surgirem:

| Termo na interface (pt-BR) | Identificador no código | Definição |
|---|---|---|
| *(nenhum ainda)* | | |

### 3.2 Stack, módulos e bibliotecas autorizadas

| Biblioteca | Situação | Uso |
|---|---|---|
| TypeScript ~6.0 (D-11), Vite ^8.3, React ^19.3 (com React Compiler via Babel) | instaladas | base |
| ESLint ^10 + typescript-eslint + react-hooks + react-refresh | instaladas | lint |
| Prettier ^3.10 | instalada (T-01, D-05) | formatação |
| Vitest ^5.1 + jsdom ^29 + @testing-library/react ^16 + @testing-library/jest-dom ^7 | instaladas (T-01, D-12) | testes unitários e de componentes |
| Playwright (@playwright/test ^1.65, Chromium) | instalada (T-01) | testes e2e |
| TanStack Query ^5.107 | instalada (T-03) | estado do servidor e cache |
| React Router DOM ^7.18 | instalada (T-03) | rotas |
| MSW ^3.0 (com o plugin `msw/vite`, D-15) | instalada (T-03) | mocks de rede no dev e nos testes |
| Zod ^4.6 | instalada (T-03, D-14) | validação dos dados recebidos em `src/api/` |
| marked ^18.4 | instalada (T-221, D-108) | a Parte I do README formatada na página de regras |
| Three.js + React Three Fiber 9 | **autorizadas para a FEAT-55** (D-198), ainda não instaladas: só na T-430, após conferir versões, dependências pares, React Compiler e peso no build | prévia de modelos 3D no editor |
| Tauri | **adiada** (D-72): não instalar nem preparar até o autor retomar a FEAT-29 | executável de PC |

Qualquer outra **só com autorização**.

**Módulos (pastas criadas na T-03):**

| Pasta | Responsabilidade | Pode importar |
|---|---|---|
| `src/api/` | contrato em código (tipos), cliente HTTP (socket na FEAT-26), validação dos dados recebidos, consultas e mutações | nada de `features`, `ui`, `lab`, `mocks` |
| `src/mocks/` | handlers do MSW e fixtures do contrato (só dev e testes) | `src/api/` (tipos) |
| `src/features/<área>/` | telas e componentes de uma área do jogo | `api`, `ui` |
| `src/ui/` | componentes visuais compartilhados (carta, termo com tooltip, botões) e tokens | nada de `features` |
| `src/lab/` | laboratório de testes (só dev, D-07) | `api`, `ui` |

### 3.3 Modelo de dados

Os tipos são os do contrato ([`CONTRATO.md`](CONTRATO.md)), transcritos em `src/api/` como uniões discriminadas. Primeiro tipo: `HealthResponse` (CONTRATO §3 FEAT-01), com schema Zod correspondente (D-14), na T-04.

### 3.4 Camada de cliente (API pública de `src/api/`)

Funções e hooks que as telas usam para ler o estado e enviar intenções. Regra: a tela nunca monta URL, nunca lê resposta crua e nunca decide uma regra; ela consome o que `src/api/` expõe.

| Função/hook | O que entrega | Tarefa |
|---|---|---|
| `useHealth()` | consulta `GET /health` e entrega o estado da ponte: carregando, `HealthResponse` validado, erro §1.4 (com `code` e `message`) ou falha de rede/validação | T-04 |
| `useLabConfig()` | consulta `GET /lab/config`: carregando, `LabConfig` validado, erro §1.4 ou falha de rede/validação | T-08 |
| `useUpdateLabConfig()` | mutação `PATCH /lab/config` com `LabConfigPatch`; sucesso atualiza o cache de `useLabConfig` com o `LabConfig` devolvido; erro §1.4 com `details` de `LAB_CONFIG_INVALID` validado | T-08 |
| `useResetLabConfig()` | mutação `POST /lab/config/reset`; sucesso atualiza o cache de `useLabConfig` | T-08 |
| `useCollections()` | consulta `GET /catalog/collections`: `CollectionSummary[]` validado (CONTRATO §3 FEAT-04) | T-11 |
| `useCards(collectionId, type?)` | consulta `GET /catalog/collections/:collectionId/cards`: `Card[]` completo (união por `type`), filtrado pelo backend; `null`: consulta parada (T-48) | T-11 |
| `useParties(query)` | consulta `GET /parties` com `PartyQuery` (filtros, ordem, página e tamanho): `PartyPage` validada; a página anterior continua visível enquanto a nova chega; `PARTY_QUERY_INVALID` como `ApiError` (CONTRATO §3 FEAT-05 e aditivo de saves paginados). Todas as consultas ficam sob `partiesKey` | T-16, T-292 |
| `useCreateParty()` | mutação `POST /parties` com `CreatePartyRequest`: `Party` validado; erro `PARTY_INVALID` com `details.fields` validado | T-16 |
| `useStartSession(partyId)` | mutação `POST /parties/:partyId/session`: `Party` validado | T-16 |
| `useEndSession(partyId)` | mutação `POST /parties/:partyId/session/end`: `Party` validado; sucesso invalida `useParties` | T-16 |
| `useAbandonParty()` | mutação `DELETE /parties/:partyId` (`204`); sucesso ou erro invalida `useParties` | T-16 |
| `useClasses()` | consulta `GET /catalog/classes`: `ClassDefinition[]` validado (CONTRATO §3 FEAT-06) | T-28 |
| `useCatalogCard(cardId)` | consulta `GET /catalog/cards/:cardId`: `Card` validado; cache por id (D-48) | T-28 |
| `useCatalogCards(cardIds)` | várias `GET /catalog/cards/:cardId`, uma por id distinto, no mesmo cache do `useCatalogCard`; devolve as cartas recebidas, `isPending` e o primeiro erro (D-51) | T-31 |
| `usePartyAction(partyId)` | mutação `POST /parties/:partyId/actions` com `PartyAction` (`MoveAction` na FEAT-07, `EndTurnAction` na FEAT-08, T-38; `RecoverAction` e `AdjustDeckAction` na FEAT-09, T-41; `PrepareAction` na FEAT-10, T-45; `UseVaultAction` e `ScavengeAction` na FEAT-32, T-49): `Party` validado; erros §1.4 como `ApiError` (CONTRATO §3 FEAT-07) | T-35 |
| `useParty(partyId \| null)` | consulta `GET /parties/:partyId`: `Party` validado (`null`: consulta parada) | T-45 |
| `useLabGrant()` | mutação `POST /lab/parties/:partyId/members/:memberId/grants` com `{ partyId, memberId, grant: LabGrantRequest }`: `Party` validado; `LAB_GRANT_INVALID` → `LabGrantInvalidError` (`fields`), `LAB_GRANT_NO_SPACE` → `LabGrantNoSpaceError` (`reason`) (CONTRATO §3 FEAT-10); o sucesso invalida `partiesKey` (T-48) | T-45 |
| `useRunAiSimulation()` | mutação `POST /lab/ai-simulations` com `AiSimulationRequest`: `AiSimulationReport` validado; `AI_SIMULATION_INVALID` → `AiSimulationInvalidError` (`fields`); demais erros §1.4 como `ApiError`; não invalida consultas (nada é gravado) (CONTRATO §3 FEAT-24, D-69) | T-121 |
| Classes no editor, em `src/api/editor.ts` | `useEditorClasses(collectionId)`, `useEditorClass(playerClass)`, `useCreateClass`, `useSaveClass`, `usePublishClass`, `useDeleteClass`, sob a chave `['editor']` (D-40, D-52) | T-32 |
| Editor de conteúdo (FEAT-31), em `src/api/editor.ts` | consultas `useEditorCollections()`, `useEditorCollection(collectionId | null)` (`null`: consulta parada, T-21), `useEditorCards(collectionId, { type?, status?, q? })`, `useEditorCard(cardId)`; mutações `useCreateCollection`, `useUpdateCollection` (`{ collectionId, patch }`), `useDeleteCollection`, `useValidateDimension`, `useExportCollection`, `useImportCollection` (`{ content, replace }`), `useCreateCard` (`{ collectionId, input }`), `useSaveCard` (`{ cardId, input }`), `usePublishCard`, `useDuplicateCard`, `useDeleteCard`. `CONTENT_INVALID` e `CONTENT_ID_TAKEN` com `details` válido viram `ContentInvalidError` (com `code` e `fields`) (D-40) | T-20 |

Base comum (T-08): `requestJson(method, path, body?)` em `src/api/http.ts` faz todo pedido; `ApiError` traz `code`, `message` e `details` (ainda `unknown`); `LAB_CONFIG_INVALID` com `details` válido vira `LabConfigInvalidError` (subclasse, com `fields`); com `details` fora do contrato vira erro genérico (falha de validação, REQ-06).

### 3.5 Telas e áreas de e2e

| Área | Rota | Telas | FEAT |
|---|---|---|---|
| app | `/` | rota inicial: menu da campanha e "Seus jogos" em tabela paginada, ordenável e com filtros guardados na URL, com o abandono e o save congelado (REQ-14, REQ-17, REQ-96, REQ-281 a REQ-283) + área de status da ponte com o servidor (REQ-01); tema e tipografia da base visual (REQ-02) | FEAT-01, FEAT-02, FEAT-19 |
| app | `/jogar`, `/jogar/campanha` | escolha do modo de jogo com a ordem da campanha (REQ-314, REQ-315); novo jogo ou continuar, com a tabela de jogos da campanha (REQ-316, REQ-317) | FEAT-48 |
| lab | `/lab` (só dev, D-07) | laboratório: configuração ajustável do jogo (REQ-05, REQ-06); vitrine de componentes em `/lab/componentes` (REQ-07, REQ-363); catálogo de cartas (REQ-08 a REQ-13); valores e cartas da FEAT-06 (REQ-27, REQ-28); valores da FEAT-09 (REQ-39); valores e doação da FEAT-10 (REQ-43, REQ-46); valores e cartas da FEAT-32 (REQ-47, REQ-48); valores e campos do mercado (REQ-71, REQ-72); valores e campos do ferreiro (REQ-77, REQ-78); valores e doação da montaria, carta de montaria (REQ-82, REQ-83); valores da conclusão, doação e carta de item de conclusão, conclusão na Carta de Dimensão (REQ-90, REQ-91); valores e métricas da IA (REQ-125 a REQ-127) | FEAT-03, FEAT-04, FEAT-06, FEAT-09, FEAT-10, FEAT-32, FEAT-16, FEAT-17, FEAT-18, FEAT-19, FEAT-24 |
| party | `/novo`, `/grupo/:partyId` | novo jogo (grupo de 1) com escolha de classe e grupo em sessão com a partida preparada, o mapa, o Movimentar, a vez, o deck de atributos, o inventário com Preparar, o cofre e o Vasculhar, Ir ao Mercado e abrir booster (REQ-15, REQ-16, REQ-29, REQ-30, REQ-34 a REQ-38, REQ-40 a REQ-42, REQ-44, REQ-45, REQ-50 a REQ-52, REQ-73 a REQ-76, REQ-79 a REQ-81), a montaria, Transferir, Movimentar até 2 zonas e o Estábulo (REQ-84 a REQ-89), itens de conclusão, Concluir dimensão, chefe final, painel de conclusão e nova dimensão (REQ-92 a REQ-95), save congelado ao abrir (REQ-96) | FEAT-05, FEAT-06, FEAT-07, FEAT-08, FEAT-09, FEAT-10, FEAT-32, FEAT-16, FEAT-17, FEAT-18, FEAT-19 |
| editor | `/lab/editor` (só dev, D-07) | editor de conteúdo: coleções, cartas, classes, imagens e avatares (REQ-18 a REQ-26, REQ-31 a REQ-33, REQ-49, REQ-72, REQ-78, REQ-83, REQ-91, REQ-156 a REQ-159); abas, páginas de edição em `/lab/editor/colecoes/…`, mesa de cartas e visualizador (REQ-164 a REQ-169); cabeçalho compacto, ajudas, organizar e ações rápidas (REQ-170 a REQ-174) | FEAT-31, FEAT-06, FEAT-32, FEAT-16, FEAT-17, FEAT-18, FEAT-19, FEAT-35, FEAT-36 |

Os componentes compartilhados da FEAT-02 (termo do jogo, categoria de carta) ainda não aparecem em nenhuma tela: são verificados por testes de componente até entrarem no laboratório (FEAT-03) e nas telas da FEAT-04.

### 3.6 Laboratório

Requisitos em README II.6. No frontend: existe só no build de dev (D-07); cada FEAT acrescenta os valores do Apêndice A que ela usa, conforme o ROADMAP. O backend aplica os valores; a tela só os edita e mostra.

## Requisitos

### REQ-01 — Estado da ponte com o servidor na rota inicial

A rota inicial mostra uma **área de status** (elemento com papel acessível `status`), discreta, abaixo do título. Os textos exatos:

- **Dado** o app aberto na rota inicial, **quando** a consulta `GET /health` está em andamento, **então** a área de status mostra "Conectando ao servidor…".
- **Dado** o backend respondendo `200` com `{ "status": "ok", "contractVersion": "0.4" }`, **quando** a rota inicial carrega, **então** a área de status mostra "Servidor conectado · contrato v0.4" (a versão vem de `contractVersion`; nunca fixa no código do frontend).
- **Dado** o backend respondendo erro no formato do CONTRATO §1.4 (ex.: `500` com `{ "error": { "code": "INTERNAL_ERROR", "message": "Erro inesperado no servidor. Tente novamente." } }`), **quando** a rota inicial carrega, **então** a área de status mostra exatamente a `message` recebida (D-01) e nenhuma exceção chega à tela.
- **Dado** o servidor inacessível (falha de rede) ou uma resposta que não passa na validação (D-14) — inclusive um erro HTTP cujo corpo não é o envelope §1.4 válido —, **quando** a rota inicial carrega, **então** a área de status mostra "Servidor indisponível. Tente novamente." e nenhuma exceção chega à tela. *(Texto do frontend: falha de conexão não é regra de jogo e não tem `message` do backend; corpo fora do contrato nunca vira texto cru na tela.)*

### REQ-02 — Base visual: tema escuro, contraste, tipografia e resoluções

- **Dado** qualquer par de tokens de texto e fundo definido no arquivo de tokens, **quando** o contraste é calculado, **então** é de pelo menos 4.5:1 (texto comum) ou 3:1 (texto grande, ícones informativos e contorno de foco) (WCAG AA).
- **Dado** a rota inicial, **quando** ela é exibida, **então** o fundo e o texto usam os tokens do tema escuro, o título "Misadventures" usa Cinzel Decorative e o texto corrido (área de status) usa IM Fell English.
- **Dado** uma janela de 1280×720 ou de 2560×1440, **quando** a rota inicial é exibida, **então** não existe rolagem horizontal.

### REQ-03 — Termo do jogo com destaque e tooltip

- **Dado** um termo do catálogo de termos (ex.: o atributo Força, id `strength`), **quando** ele aparece num texto, **então** é exibido com o estilo de destaque de termo e com o nome em pt-BR do catálogo.
- **Dado** um termo destacado, **quando** o jogador passa o mouse sobre ele **ou** o foca pelo teclado, **então** aparece um tooltip com o texto explicativo do catálogo, ligado ao termo por `aria-describedby`.
- **Dado** o tooltip aberto, **quando** o mouse sai do termo, o foco sai ou o jogador aperta Esc, **então** o tooltip some.
- **Dado** o tooltip aberto, **então** ele não cobre o termo que o abriu.
- Um id fora do catálogo é erro de tipo (não compila).

### REQ-04 — Carta com categoria visível

- **Dado** uma carta com categoria, **quando** ela é exibida, **então** mostra juntos o **ícone**, a **imagem** e o **rótulo** em pt-BR da categoria (README II.4).
- **Dado** uma categoria cuja arte o autor ainda não entregou, **quando** a carta é exibida, **então** no lugar da imagem aparece uma moldura neutra e o rótulo continua visível (a informação nunca depende só da imagem).
- **Dado** o ícone da categoria ao lado do rótulo, **então** o ícone é decorativo (`alt=""`); a imagem tem texto alternativo com o rótulo da categoria.
- **Dado** o catálogo de categorias, **quando** os testes rodam, **então** todo id do catálogo tem ícone e imagem (ou está marcado como "arte pendente").

### REQ-05 — Laboratório só no build de dev

- **Dado** o app no build de dev, **quando** o jogador abre `/lab`, **então** vê a tela com o título "Laboratório".
- **Dado** o build de release (`npm run build`), **quando** o `dist/` é inspecionado, **então** não contém código de `src/lab/` nem a rota `/lab` (teste de build, D-07).

### REQ-06 — Configuração ajustável do jogo

Valores, padrões e limites vêm prontos do backend (CONTRATO §3 FEAT-03); o frontend não valida regra, só exibe e envia. Rótulos dos campos (glossário §2.6): "Jogadores (mínimo)", "Jogadores (máximo)", "Pontos de ação por vez", "Pico inicial", "Vigor inicial", "Vida base", "Ouro inicial", "Mão inicial".

- **Dado** a consulta `GET /lab/config` em andamento, **então** a área de status da tela mostra "Carregando configuração…".
- **Dado** o backend devolvendo o `LabConfig` dos padrões, **quando** a tela carrega, **então** há um campo numérico rotulado por chave com o valor de `values`, e junto dele o texto "Padrão: {defaults} · Mín. {min} · Máx. {max}" (ex.: "Padrão: 3 · Mín. 1 · Máx. 10").
- **Dado** nenhum campo alterado, ou algum campo vazio, **então** o botão "Salvar" fica desabilitado.
- **Dado** o jogador mudou "Pontos de ação por vez" para 4, **quando** clica em "Salvar", **então** o pedido `PATCH /lab/config` leva só as chaves alteradas (`{ "actionPointsPerTurn": 4 }`); com `200`, os campos mostram o `values` devolvido e a área de status mostra "Configuração salva.".
- **Dado** o backend respondendo `400` `LAB_CONFIG_INVALID`, **quando** o jogador salva, **então** a área de status mostra a `message` recebida, os campos mantêm o que o jogador digitou e cada campo listado em `details.fields` mostra, ligado a ele por `aria-describedby`: `outOfRange` → "Use um valor entre {min} e {max}." (de `limits`); `notInteger` → "Use um número inteiro."; `minAboveMax` → "O mínimo de jogadores não pode passar do máximo.". `unknownKey` e `invalidBody` ficam só com a `message`.
- **Dado** a tela carregada, **quando** o jogador clica em "Restaurar padrões", **então** é enviado `POST /lab/config/reset`; com `200`, os campos mostram o `values` devolvido e a área de status mostra "Padrões restaurados.".
- **Dado** qualquer outro erro §1.4 (inclusive `404` `NOT_FOUND` com o laboratório desligado no backend), **então** a área de status mostra a `message` recebida; **dado** falha de rede ou resposta fora do contrato, mostra "Servidor indisponível. Tente novamente.". Nenhuma exceção chega à tela.

### REQ-07 — Vitrine dos componentes compartilhados no laboratório

- **Dado** o laboratório, **quando** abro "Componentes" no menu (`/lab/componentes`, D-187), **então** a vitrine mostra, entre os componentes do REQ-363, o termo do jogo (REQ-03) com os 9 atributos do catálogo e a categoria de carta (REQ-04) com os ids de teste, inclusive um com arte pendente; o comportamento de cada um é o do seu REQ.

### REQ-08 — Catálogo de cartas no laboratório

Tudo vem pronto do backend (CONTRATO §3 FEAT-04); o frontend não filtra por regra, só pede e exibe. Todo rótulo pt-BR de identificador vem do glossário (CONTRATO §2.3, §2.5, §2.7).

- **Dado** a tela do laboratório, **quando** ela é exibida, **então** há uma seção "Catálogo" com a lista de coleções (`name` de cada `CollectionSummary`) e um filtro de tipo de carta com as opções "Todos", "Zona", "Atributo", "Equipamento", "Item", "Evento aleatório" e "Evento de combate"; ao lado de cada opção, a quantidade de `cardCounts` da coleção escolhida ("Todos" mostra a soma).
- **Dado** a consulta das coleções ou das cartas em andamento, **então** a área de status da seção mostra "Carregando catálogo…".
- **Dado** uma coleção e um tipo escolhidos, **quando** o backend devolve a lista (`GET /catalog/collections/:collectionId/cards`, com `?type=` exceto em "Todos"), **então** cada carta aparece na ordem recebida como um item com o nome (`name`, ou `title` em zona e eventos) e o rótulo do tipo; com a lista vazia, a seção mostra "Nenhuma carta neste filtro.".
- **Dado** a lista exibida, **quando** o jogador escolhe uma carta, **então** a carta completa aparece ao lado, no formato do REQ-09 a REQ-13 conforme o `type`.
- **Dado** um erro §1.4 (ex.: `404` `COLLECTION_NOT_FOUND` "Coleção não encontrada."), **então** a área de status mostra a `message` recebida; **dado** falha de rede ou resposta fora do contrato (inclusive um `type` desconhecido), mostra "Servidor indisponível. Tente novamente.". Nenhuma exceção chega à tela.

Regras comuns às cartas (REQ-09 a REQ-13): o texto de flavor aparece só quando não é `null`; listas vazias e campos `null` não aparecem (nada de "—" ou "Nenhum"); os `RuleText` aparecem como vieram (D-27); atributos e modificadores aparecem como termo do jogo (REQ-03).

### REQ-09 — Carta de atributo

A FEAT-38 substitui a apresentação deste requisito pelos critérios do REQ-182.

- **Dado** uma carta `attribute` (README 4.3), **quando** exibida, **então** mostra nome, raridade, o tipo ("Básica", "Sinérgica" ou "Aprimorada", de `attributeKind`) e cada atributo de `attributes` (cada um vale 1, ex.: "1 Carisma", "1 Sabedoria").
- **Dado** uma carta aprimorada, **então** mostra também os efeitos.

### REQ-10 — Carta de equipamento

- **Dado** uma carta `equipment` (README 5.1), **quando** exibida, **então** mostra: nome; categoria de `slot` (REQ-04); etiquetas; raridade; modificadores na ordem recebida, com o primeiro marcado "principal" (ex.: "+12 Ataque (principal)"); ajuste de preço ("Preço ×1,2"); e, só quando presentes, "Pico {n}", restrição de classe (rótulos das classes), "Bloqueia escudo" (só quando `true`), habilidades (nome e texto), efeitos, refino e encantamento (blocos "Refino" e "Encantamento", REQ-78).

### REQ-11 — Carta de item

- **Dado** uma carta `item` (README 5.2), **quando** exibida, **então** mostra nome, categoria de `itemCategory` (REQ-04), etiquetas, raridade e efeitos.

### REQ-12 — Carta de zona

- **Dado** uma carta `zone` (README 3.4), **quando** exibida, **então** mostra título, tipo de zona, local, "Setas de conexão: {n}", as ações de zona (rótulos do glossário §2.5) e os efeitos, cada um marcado "Positivo" ou "Negativo" de `polarity` (com texto, não só cor).

### REQ-13 — Cartas de evento

- **Dado** uma carta `randomEvent` (README 14.1), **quando** exibida, **então** mostra título, requisitos de resolução, "Coisa boa", "Coisa ruim" e, só quando `noEscape` é `true`, "Sem fuga" (com rótulo, não só ícone).
- **Dado** uma carta `combatEvent` (README 14.1, 18.1), **quando** exibida, **então** mostra título, "Coisa boa", "Coisa ruim", "Sem fuga" como acima e um bloco por inimigo com: "{count}× {name}" (só o nome quando `count` é 1), flavor text, tipos, criatura, categoria, elemento (se houver), vida, os 7 modificadores, Vigor (se houver), habilidades e comportamento. *(Layout atualizado pelo REQ-252.)*

### REQ-14 — Menu inicial com os jogos salvos

A rota `/` deixa de ser placeholder: mantém o título "Misadventures" e a área de status da ponte (REQ-01) e ganha o menu da campanha (README 28.1; CONTRATO §3 FEAT-05). A lista é a de todo o servidor até a FEAT-25.

**T-420 (D-207):** a tela tem o fundo do jogo, o título e o menu no centro: "Jogar", "Carregar jogo", "Configurações" e "Regras". "Carregar jogo" abre "Seus jogos" num modal grande. Ele abre sozinho com uma consulta na URL ou ao voltar da partida. Fechar limpa a consulta.

- _Alterado na FEAT-48 (T-344): o link passa a ser "Jogar" e leva a `/jogar` (REQ-314)._ **Dado** a rota `/`, **quando** ela é exibida, **então** mostra o link "Novo jogo" (leva a `/novo`) e a seção "Seus jogos", com área de status própria (papel `status`).
- **Dado** a consulta `GET /parties` em andamento, **então** a área de status da seção mostra "Carregando jogos…".
- **Dado** a página recebida (`PartyPage`, aditivo FEAT-05 de saves paginados), **então** os saves aparecem na tabela do REQ-281, com os filtros do REQ-282. A situação é "Pausado" para `idle`, "Em sessão" para `inSession` (e a do REQ-96 para `frozen`); datas no fuso do jogador, formato pt-BR, ex.: 14/11/2026 18:30. Sem nenhum save e sem filtro ativo, a seção mostra "Nenhum jogo salvo." (alterado na v2.89: antes uma lista com "Salvo em {data}" em cada item).
- **Dado** "Continuar" num save, **quando** clicado, **então** o app vai para `/grupo/:partyId` (REQ-16).
- **Dado** um erro §1.4, **então** a área de status da seção mostra a `message`; falha de rede ou resposta fora do contrato mostra "Servidor indisponível. Tente novamente.". Nenhuma exceção chega à tela.

### REQ-15 — Novo jogo (grupo de 1)

- _Alterado na FEAT-48 (T-345): "Voltar" leva a `/jogar/campanha` (REQ-316)._ **Dado** a rota `/novo`, **quando** exibida, **então** mostra o título "Novo jogo", os campos "Nome do grupo" e "Nome do personagem", o botão "Criar grupo" e o link "Voltar" (leva a `/`).
- **Dado** os campos, **quando** o jogador clica "Criar grupo", **então** o app envia `POST /parties` com os textos como digitados (o backend remove os espaços das pontas e valida) e, durante o pedido, o botão fica desabilitado e a área de status mostra "Criando grupo…".
- **Dado** `201`, **então** o app vai para `/grupo/:partyId` do grupo criado (REQ-16).
- **Dado** `400` `PARTY_INVALID`, **então** cada campo de `details.fields` mostra o texto do seu `reason`, ligado ao campo por `aria-describedby`: `required`, `notString` ou `blank` → "Informe o nome do grupo." / "Informe o nome do personagem."; `tooLong` → "Use até 40 caracteres." (grupo) / "Use até 24 caracteres." (personagem). `members` com `belowMinPlayers` → a área de status mostra "A configuração atual não permite jogar com um grupo de 1."; `invalidBody` → a `message`. Os erros valem até o próximo envio; o que foi digitado continua nos campos.
- **Dado** outro erro §1.4, falha de rede ou resposta fora do contrato, **então** a área de status mostra a `message` ou "Servidor indisponível. Tente novamente.".

### REQ-16 — Grupo em sessão

- **Dado** a rota `/grupo/:partyId`, **quando** ela abre, **então** o app envia `POST /parties/:partyId/session` (Continuar; repetir num grupo já em sessão não muda nada, CONTRATO §3 FEAT-05) e a área de status mostra "Abrindo o grupo…".
- **Dado** `200`, **então** a tela mostra o `name` como título, a lista "Membros" com cada `characterName` (o host com " (host)" depois do nome), a situação ("Em sessão" ou "Pausado", do `status` recebido), "Salvo em {data e hora}" (como no REQ-14), o botão "Encerrar sessão" e o estado da partida do REQ-30 (FEAT-06; antes dela, o texto "A partida começa na próxima etapa do jogo.").
- **Dado** "Encerrar sessão", **quando** clicado, **então** o app envia `POST /parties/:partyId/session/end` com o botão desabilitado; com `200`, volta a `/` e a área de status de "Seus jogos" mostra "Sessão encerrada.".
- **Dado** `404` `PARTY_NOT_FOUND` (ao abrir ou ao encerrar), **então** a área de status mostra a `message` e o link "Voltar ao início"; **dado** `409` `PARTY_SESSION_NOT_ACTIVE` ou outro erro §1.4, mostra a `message`; falha de rede ou resposta fora do contrato, "Servidor indisponível. Tente novamente.".

### REQ-17 — Abandonar a partida

- **Dado** "Abandonar" num save da lista (REQ-14), **quando** clicado, **então** abre um diálogo modal (papel `dialog`) com o título "Abandonar “{name}”?", o texto "O save será apagado para sempre. Não dá para desfazer." e os botões "Abandonar" e "Cancelar"; o foco vai para "Cancelar".
- **Dado** o diálogo aberto, **quando** o jogador clica "Cancelar" ou aperta Esc, **então** o diálogo fecha sem enviar nada e o foco volta ao botão "Abandonar" do save.
- **Dado** o diálogo aberto, **quando** o jogador confirma "Abandonar", **então** o app envia `DELETE /parties/:partyId`; com `204`, o diálogo fecha, a lista é consultada de novo e a área de status de "Seus jogos" mostra "Grupo abandonado.".
- **Dado** `404` `PARTY_NOT_FOUND` ou outro erro §1.4, **então** o diálogo fecha, a lista é consultada de novo e a área de status mostra a `message`; falha de rede ou resposta fora do contrato mostra "Servidor indisponível. Tente novamente.".

### Editor de conteúdo (FEAT-31)

Ferramenta do autor para criar coleções e cartas (README 27, II.6; Apêndice B, T1). O backend grava, valida e decide tudo (CONTRATO §3 FEAT-31); o frontend só edita, envia e mostra. Regras comuns do REQ-18 ao REQ-26: rótulos pt-BR de identificadores vêm do glossário (CONTRATO §2); cada seção tem a própria área de status (papel `status`); qualquer erro §1.4 sem tratamento próprio mostra a `message`, e falha de rede ou resposta fora do contrato mostra "Servidor indisponível. Tente novamente."; nenhuma exceção chega à tela; durante um envio, o botão que o disparou fica desabilitado.

### REQ-18 — Editor só no dev

- **Dado** o build de dev, **quando** o autor abre `/lab`, **então** há um link "Editor de conteúdo" que leva a `/lab/editor`, onde a tela tem o título "Editor de conteúdo" e um link "Voltar ao laboratório".
- **Dado** o build de release, **quando** o `dist/` é inspecionado, **então** não contém o código nem a rota do editor (teste de build, D-07, D-24).

### REQ-19 — Coleções

- **Dado** a tela do editor, **quando** ela é exibida, **então** há uma seção "Coleções" com a lista recebida do backend; cada coleção aparece com `name`, o identificador e "{p} publicadas · {r} rascunhos" (contagens prontas do backend); com a lista vazia, "Nenhuma coleção ainda.". Durante a consulta, a área de status mostra "Carregando coleções…". Ao abrir a tela, nenhuma coleção vem escolhida (D-41).
- **Dado** a coleção escolhida, **então** um painel mostra as contagens prontas do backend por tipo de carta (rótulos do REQ-08) e por raridade ("Comum", "Incomum", "Rara", "Épica", "Lendária").
- **Dado** "Nova coleção", **quando** clicado, **então** aparece um formulário com "Identificador", "Nome" e "Descrição" e os botões "Criar coleção" e "Cancelar"; com sucesso, a coleção nova aparece escolhida e a área de status mostra "Coleção criada.".
- **Dado** "Editar coleção", **então** o mesmo formulário aparece com os valores atuais e o campo "Identificador" somente leitura (Apêndice B, T1), com o botão "Salvar coleção"; o envio leva `name` e `description`; com sucesso, "Coleção salva.". Criar ou salvar com sucesso fecha o formulário; "Cancelar" fecha sem enviar.
- **Dado** `CONTENT_INVALID` ou `CONTENT_ID_TAKEN`, **então** cada campo listado mostra o texto recebido (D-38), ligado ao campo por `aria-describedby`, e o que foi digitado continua nos campos.
- **Dado** "Excluir coleção", **quando** clicado, **então** abre um diálogo (como o do REQ-17) com o título "Excluir “{name}”?", o texto "A coleção e todas as cartas dela serão apagadas. Não dá para desfazer." e os botões "Excluir" e "Cancelar"; confirmado com sucesso, a lista é consultada de novo e a área de status mostra "Coleção excluída."; com `409` `CONTENT_IN_USE`, mostra a `message` e nada é apagado.

### REQ-20 — Cartas da coleção

- **Dado** uma coleção escolhida, **então** há uma seção "Cartas" com os filtros "Tipo de carta" (opções do REQ-08), "Situação" ("Todas", "Rascunho", "Publicada") e o campo de busca "Buscar por nome"; cada mudança de filtro (a busca, ao parar de digitar ou apertar Enter) consulta o backend, que filtra (D-39).
- **Dado** a lista recebida, **então** cada carta aparece na ordem recebida como um botão "{nome} · {tipo} · {Rascunho|Publicada}" (nome = `name`, ou `title` em zona e eventos); com a lista vazia, "Nenhuma carta neste filtro.". Durante a consulta, "Carregando cartas…".
- **Dado** "Nova carta", **quando** clicado, **então** o autor escolhe o tipo entre os 6 do REQ-08 e abre o formulário vazio daquele tipo (REQ-21), em rascunho e ainda não salvo.
- **Dado** uma carta da lista, **quando** escolhida, **então** abre o formulário dela com os valores recebidos (REQ-21).

### REQ-21 — Formulário de carta

Campos e formatos são os do `Card` do CONTRATO §3 FEAT-04 (mais os da FEAT-31); o formulário não aplica limite nem combinação de regra (o backend confere).

- **Dado** qualquer tipo, **então** o formulário tem "Identificador" (o slug; ao lado, "Id: {collectionId}.{slug}" só montado como texto), a situação ("Rascunho" ou "Publicada") e, conforme o tipo, os campos abaixo, com o rótulo pt-BR de cada valor:
  - **Zona:** "Título", "Tipo de zona" (seleção), "Local", "Setas de conexão" (número), "Ações de zona" (caixas de marcar, rótulos §2.5), "Efeitos" (lista; cada item com texto e "Positivo"/"Negativo").
  - **Atributo:** "Nome", "Texto de ambientação", "Raridade", "Tipo" ("Básica", "Sinérgica", "Aprimorada"), "Atributos" (lista de seleções), "Efeitos" (lista de textos).
  - **Equipamento:** "Nome", "Texto de ambientação", "Raridade", "Slot", "Etiquetas" (lista de textos, com sugestão das etiquetas já usadas na coleção, recebidas do backend), "Modificadores" (lista de modificador + valor; o primeiro marcado "principal"), "Pico mínimo" (vazio = sem requisito), "Restrição de classe" (caixas de marcar), "Bloqueia escudo", "Habilidades" (lista de nome + texto), "Efeitos", "Refino" (desligado = não refinável; ligado: "Nível máximo" e a lista "Materiais", REQ-78), "Encantamento" (desligado = não encantável; ligado: a lista "Slots", REQ-78), "Ajuste de preço" (número decimal).
  - **Item:** "Nome", "Texto de ambientação", "Raridade", "Categoria", "Etiquetas", "Efeitos".
  - **Evento aleatório:** "Título", "Texto de ambientação", "Requisitos" (lista de textos), "Coisa boa", "Coisa ruim", "Sem fuga".
  - **Evento de combate:** "Título", "Texto de ambientação", "Inimigos" (lista; cada um com "Nome", "Texto de ambientação", "Quantidade", "Tipos" (caixas de marcar), "Criatura", "Categoria", "Elemento" (vazio = sem elemento), "Vida", os 7 modificadores, "Vigor" (vazio = sem Vigor), "Habilidades", "Comportamento"), "Coisa boa", "Coisa ruim", "Sem fuga".
- **Dado** uma lista do formulário, **então** há "Adicionar" no fim e, em cada item, "Remover", "Subir" e "Descer" (a ordem é enviada como está; em "Modificadores", o primeiro é o principal).
- **Dado** um campo numérico com texto que não é número, ou um campo de texto obrigatório vazio, **então** "Salvar rascunho" fica desabilitado (formato, não regra, como a D-23).
- **Dado** "Salvar rascunho", **quando** clicado, **então** o app cria (carta nova) ou salva (carta existente) com os valores do formulário; com sucesso, a lista é consultada de novo. Para uma carta nova, vale o retorno à coleção do REQ-187. Em uma edição, o formulário mostra a carta devolvida e a área de status mostra "Rascunho salvo." (ou "Carta salva." numa carta publicada, D-39).
- **Dado** `400` `CONTENT_INVALID` ou `409` `CONTENT_ID_TAKEN`, **então** a área de status mostra a `message`, o que foi digitado continua e cada campo de `details.fields` (inclusive dentro de listas, ex.: o valor do 2º modificador) mostra o texto recebido (D-38), ligado ao campo por `aria-describedby`, até o próximo envio.
- **Dado** uma carta publicada, **então** "Identificador" fica somente leitura (Apêndice B, T1).

### REQ-22 — Pré-visualização

O REQ-187 substitui a pré-visualização da carta montada no formulário pela imagem da arte selecionada.

### REQ-23 — Publicar, duplicar e excluir carta

A publicação de uma carta nova segue o REQ-187. Os critérios abaixo se aplicam às cartas já salvas.

- **Dado** uma carta em rascunho, salva e sem alterações pendentes, **então** o botão "Publicar" fica habilitado; **quando** clicado, abre um diálogo "Publicar “{nome}”?" com o texto "Depois de publicada, a carta entra no catálogo e nas partidas, e o identificador não pode mais mudar." e os botões "Publicar" e "Cancelar"; confirmado com sucesso, a situação passa a "Publicada" e a área de status mostra "Carta publicada.".
- **Dado** `CONTENT_INVALID` ao publicar, **então** os erros aparecem como no REQ-21 e a carta continua em rascunho.
- **Dado** uma carta salva, **quando** o autor clica "Duplicar", **então** o backend cria um rascunho com outro identificador (escolhido por ele); o formulário abre nesse rascunho e a área de status mostra "Cópia criada.".
- **Dado** uma carta salva, **quando** o autor clica "Excluir carta", **então** abre um diálogo "Excluir “{nome}”?" com "A carta será apagada. Não dá para desfazer." e os botões "Excluir" e "Cancelar"; confirmado com sucesso, o formulário fecha, a lista é consultada de novo e a área de status mostra "Carta excluída."; com `409` `CONTENT_IN_USE`, mostra a `message` e nada é apagado.

### REQ-24 — Alterações não salvas

- **Dado** o formulário (de carta ou de coleção) com alterações não salvas, **quando** o autor escolhe outra carta, outra coleção, "Nova carta", "Voltar ao laboratório" ou outra rota do app, **então** abre um diálogo "Descartar alterações?" com o texto "As alterações desta carta ainda não foram salvas." (ou "desta coleção") e os botões "Descartar" e "Continuar editando" (foco inicial); "Continuar editando" ou Esc fecham sem sair. No formulário de coleção, também perguntam "Nova coleção", "Editar coleção" e "Excluir coleção"; "Cancelar" do formulário fecha sem perguntar (D-41).
- **Dado** alterações não salvas, **quando** o autor fecha ou recarrega a aba, **então** o navegador pede confirmação (aviso padrão do navegador).

### REQ-25 — Validar coleção como dimensão

- **Dado** uma coleção escolhida, **quando** o autor clica "Validar como dimensão", **então** o app pede a validação ao backend (README 3.5; Apêndice B, I5 e K7) e a área de status mostra "Validando…"; com resultado válido, "A coleção forma uma dimensão válida."; com problemas, "A coleção não forma uma dimensão válida." e a lista "Problemas" com cada texto recebido, na ordem recebida. Só cartas publicadas entram na validação (decidido pelo backend).

### REQ-26 — Exportar e importar coleção

- **Dado** uma coleção escolhida, **quando** o autor clica "Exportar", **então** o app pede a exportação ao backend e o navegador baixa o arquivo `{collectionId}.json` com o conteúdo recebido; a área de status mostra "Coleção exportada.".
- **Dado** "Importar coleção", **quando** o autor escolhe um arquivo `.json`, **então** o app envia o conteúdo ao backend sem conferir o formato (o backend valida); com a caixa "Substituir se já existir" desmarcada e a coleção já existente, o backend responde `409` `CONTENT_ID_TAKEN` e a área de status mostra a `message`; com sucesso, a lista é consultada de novo, a coleção importada fica escolhida e a área de status mostra "Coleção importada: {n} cartas." (`n` recebido).
- **Dado** um arquivo que não é JSON, **então** nada é enviado e a área de status mostra "O arquivo não é um JSON válido.".
- **Dado** `CONTENT_INVALID` na importação, **então** a área de status mostra a `message` e a lista "Problemas" com cada campo e texto recebido (D-38); nada é importado.

### Preparação da partida (FEAT-06)

O backend prepara a partida inteira dentro do `POST /parties` (CONTRATO §3 FEAT-06): dimensão, mapa, ordem, cidade inicial, deck pré-pronto embaralhado, mão e valores iniciais (README 10.1, 9.1). O frontend só deixa escolher a classe e mostra o resultado. Nenhum valor da partida é calculado na tela (D-48).

### REQ-27 — Valores da preparação no laboratório

Alinha o REQ-06 aos 11 valores novos (CONTRATO §3 FEAT-03, chaves "FEAT-06"). O comportamento dos campos é o do REQ-06.

- **Dado** o `LabConfig` com as chaves da FEAT-06, **quando** a seção "Configuração" carrega, **então**, depois dos 8 campos do REQ-06 e nesta ordem, aparecem: "Tamanho mínimo da build", "Trava (classe com 1 essencial)", "Trava (classe com 2 essenciais)", "Tentativas do gerador de mapa", "Ataque padrão", "Defesa padrão", "Precisão padrão", "Esquiva padrão", "Celeridade padrão", "Perfuração padrão" e "Reflexão padrão", cada um com "Padrão: … · Mín. … · Máx. …".

### REQ-28 — Carta de Dimensão e forma das setas no catálogo

- **Dado** a seção "Catálogo" (REQ-08), **então** o filtro de tipo ganha a opção "Dimensão", depois de "Evento de combate", com a quantidade de `cardCounts.dimension`.
- **Dado** uma carta `dimension` (README 3.2), **quando** exibida, **então** mostra nome, flavor (se houver), "Ordem de lançamento {releaseOrder}", "Zona de chegada: {arrivalZoneTitle}" (com `null`: "Zona de chegada: sorteada entre as Urbanas sem efeito negativo") e os efeitos.
- **Dado** uma carta `zone` com `arrowLayout` (REQ-12), **então** depois de "Setas de conexão: {n}" aparece "Setas opostas" (`straight`) ou "Setas vizinhas" (`corner`); com `null`, nada.

### REQ-29 — Escolha da classe no novo jogo

Alinha o REQ-15. Classes vêm de `GET /catalog/classes`, já só as publicadas.

- **Dado** a rota `/novo`, **então**, depois de "Nome do personagem", há o grupo de rádios "Classe" com uma opção por classe, na ordem recebida, rotulada "{name}" seguido dos atributos essenciais como termo do jogo (REQ-03); nenhuma vem escolhida. Durante a consulta, a área de status mostra "Carregando classes…"; com a lista vazia, o grupo mostra "Nenhuma classe publicada.".
- **Dado** uma classe escolhida, **então** abaixo do grupo aparecem a lista "Modificadores base" (os 7, na ordem do glossário §2.3, como termo do jogo com o valor recebido) e a lista "Deck pré-pronto", um item "{copies}× {nome da carta}" por entrada de `starterDeck`, na ordem recebida (nome de `GET /catalog/cards/:cardId`).
- **Dado** "Criar grupo", **então** o `POST /parties` leva `playerClass` da classe escolhida; sem escolha, o corpo vai sem `playerClass` (o backend responde `required`).
- **Dado** `400` `PARTY_INVALID` com `playerClass`, **então** o grupo "Classe" mostra, ligado por `aria-describedby`: `required` → "Escolha uma classe."; `unknownClass` → "Esta classe não está mais disponível.".
- **Dado** `409` `DIMENSION_INVALID`, **então** a área de status mostra a `message` e, abaixo dela, a lista "Problemas" com cada texto de `details.problems`, na ordem recebida; o que foi digitado e escolhido continua.
- **Dado** erro na consulta das classes, **então** a área de status mostra a `message` ou "Servidor indisponível. Tente novamente.".

### REQ-30 — Partida preparada na tela do grupo

Alinha o REQ-16: sai o texto "A partida começa na próxima etapa do jogo." e entra o estado da partida. O desenho do mapa e o movimento são da FEAT-07 (D-48).

- **Dado** o `200` do `POST …/session` (REQ-16), **então**, além do título, da situação, de "Salvo em" e de "Encerrar sessão", a tela mostra "Dimensão: {name da Carta de Dimensão}", "Cidade inicial: {title da zona `startingCityZoneId`}" e a lista "Ordem dos jogadores", com o `characterName` de cada id de `turnOrder`, na ordem recebida. A lista "Membros" do REQ-16 continua.
- **Dado** cada membro, **então** há uma seção com o título "{characterName}" e: "Classe: {name}" para cada item de `playerClasses`, seguido de "(trava cumprida)" ou "(trava não cumprida)" conforme `deckLockMet`; "Vida {health}/{maxHealth}"; "Vida base {baseHealth}"; "Pico {peak}"; "Vigor {vigor}"; "Ouro {gold}"; a lista "Modificadores" (os 7 de `modifiers`, na ordem do glossário, como termo do jogo); "Zona atual: {title}"; "Ponto de respawn: {title}"; "Deck de atributos: {attributeDeckCount} cartas"; "Descarte de atributos: {attributeDiscardPileCount} cartas"; e a seção "Mão ({quantidade})" com cada carta de `hand`, na ordem recebida (repetidas aparecem repetidas), pelo componente do REQ-09. Todos os números são os recebidos.
- **Dado** os nomes ainda não recebidos (classes de `GET /catalog/classes`, cartas de `GET /catalog/cards/:cardId`), **então** a área de status mostra "Carregando a partida…"; **dado** erro nessas consultas, mostra a `message` ou "Servidor indisponível. Tente novamente.". Nenhuma exceção chega à tela.

### REQ-31 — Carta de Dimensão e forma das setas no editor

Alinha o REQ-20 ao REQ-22. Regras comuns do editor (acima) valem.

- **Dado** os filtros e o "Nova carta" do REQ-20 e as contagens do REQ-19, **então** o tipo "Dimensão" aparece depois de "Evento de combate".
- **Dado** o formulário de uma carta `dimension`, **então** tem "Nome", "Texto de ambientação", "Ordem de lançamento" (número), "Zona de chegada" (título de zona; vazio = `null`, sorteada) e "Efeitos" (lista de textos).
- **Dado** o formulário de zona, **então** depois de "Setas de conexão" há a seleção "Forma das setas" com "Não se aplica" (`null`), "Opostas" (`straight`) e "Vizinhas" (`corner`); o formulário não confere a combinação com o número de setas (o backend confere, D-38).
- **Dado** "Validar como dimensão" (REQ-25), **então** o comportamento não muda: os problemas da Carta de Dimensão chegam prontos na mesma lista.

### REQ-32 — Classes no editor

- **Dado** uma coleção escolhida, **então** há uma seção "Classes" com a lista recebida, cada classe um botão "{name} · {Rascunho|Publicada}"; com a lista vazia, "Nenhuma classe nesta coleção."; durante a consulta, "Carregando classes…"; e o botão "Nova classe".
- **Dado** "Nova classe" ou uma classe da lista, **então** abre o formulário de classe: "Classe" (seleção com os rótulos de §2.4; somente leitura numa classe publicada, Apêndice B T1), "Nome", "Atributos essenciais" (lista de seleções "Atributo essencial {n}"), "Modificadores base" (os 7, número cada) e "Deck pré-pronto" (lista; cada item com "Carta {n}" — id da carta, com sugestão das cartas de atributo da coleção — e "Cópias {n}"). Listas com "Adicionar", "Remover", "Subir" e "Descer" (REQ-21).
- **Dado** texto obrigatório em branco, seleção não feita ou número inválido, **então** "Salvar classe" fica desabilitado (formato, como a D-43).
- **Dado** "Salvar classe", **então** o app cria ou salva a classe; com sucesso, o formulário mostra a classe devolvida, a lista é consultada de novo e a área de status mostra "Classe salva."; `CONTENT_INVALID` e `CONTENT_ID_TAKEN` aparecem por campo como no REQ-21.
- **Dado** uma classe em rascunho, salva e sem alterações, **quando** o autor clica "Publicar classe", **então** abre o diálogo "Publicar “{name}”?" com "Depois de publicada, a classe pode ser escolhida em novos jogos e o identificador não pode mais mudar." e "Publicar"/"Cancelar"; com sucesso, "Classe publicada."; com `CONTENT_INVALID`, os erros aparecem como no REQ-21 e a classe continua em rascunho.
- **Dado** uma classe salva, **quando** o autor clica "Excluir classe", **então** abre o diálogo "Excluir “{name}”?" com "A classe será apagada. Não dá para desfazer." e "Excluir"/"Cancelar"; com sucesso, o formulário fecha e a área de status mostra "Classe excluída."; com `CONTENT_IN_USE`, a `message` e nada é apagado.
- **Dado** o formulário de classe com alterações não salvas, **então** vale o REQ-24 (texto "As alterações desta classe ainda não foram salvas."), também ao escolher outra classe ou "Nova classe".
- **Dado** excluir ou renomear uma carta de atributo do deck pré-pronto de uma classe (REQ-21, REQ-23), **então** o `409` `CONTENT_REFERENCED` mostra a `message` na área de status do formulário de carta e nada muda.

### REQ-33 — Exportar e importar com classes

Alinha o REQ-26.

- **Dado** "Exportar", **então** o arquivo traz também as `classes` recebidas (o schema não as descarta, D-40).
- **Dado** uma importação com sucesso, **então** a área de status mostra "Coleção importada: {cardCount} cartas e {classCount} classes.".

### Mapa e Movimentar (FEAT-07)

O mapa chega pronto em `Party.dimension.map` (zonas com posição e setas, travessias) e os destinos válidos do Movimentar em `PlayerState.moveTargets` (CONTRATO §3 FEAT-07). O frontend desenha o que recebe e envia a intenção; não calcula travessias nem destinos (D-55). A partir da FEAT-08, mover gasta 1 ponto de ação e o botão depende de `availableActions` (REQ-37); quem age é o host (jogo solo).

### REQ-34 — Mapa da partida

Alinha o REQ-30 (fim do item (1) da D-48). Alterado pelo REQ-307.

- **Dado** a partida preparada (REQ-30), **então**, depois de "Cidade inicial", há a região "Mapa" com uma grade em que cada zona de `dimension.map.zones` ocupa a posição (`x`, `y`) recebida: `x` cresce para a direita (leste) e `y` para baixo (sul); a menor `x` fica na primeira coluna e a menor `y` na primeira linha; posições sem zona ficam vazias.
- **Dado** cada zona do mapa, **então** ela é um botão com `aria-pressed`, que mostra "{title}", as setas de `arrows` como imagens nas bordas da peça (REQ-307), com o texto alternativo "Setas: {direções}" ("norte", "leste", "sul", "oeste", na ordem recebida), e, para cada membro cuja `zoneId` é essa zona, "{characterName} está aqui".
- **Dado** um `crossing` entre duas zonas, **então** as setas dos dois lados usam a imagem normal; sem `crossing`, a desabilitada. Não há traço entre as peças (REQ-307).
- **Dado** a tela recém-aberta, **então** nenhuma zona vem escolhida. **Quando** o jogador clica numa zona, **então** ela fica marcada e, abaixo do mapa, a seção "Zona escolhida" (hoje o popover do REQ-139) mostra a zona e "Travessias com: {títulos}", com as outras zonas dos `crossings` dessa zona, na ordem recebida ("Travessias com: nenhuma" se não houver). Clicar na zona marcada não desmarca; clicar em outra troca a escolha.
- **Dado** os títulos das zonas ainda não recebidos (`GET /catalog/cards/:cardId`), **então** vale o REQ-30: "Carregando a partida…" na área de status e "…" no lugar do título.

### REQ-35 — Movimentar

- **Dado** uma zona escolhida (REQ-34) que está em `moveTargets` do host, **então** a seção "Zona escolhida" mostra o botão "Movimentar para {title}"; numa zona fora de `moveTargets` (inclusive a zona atual), não há botão.
- **Quando** o jogador clica "Movimentar para {title}", **então** o app envia `POST /parties/:partyId/actions` com `{ "type": "move", "zoneId": <zona escolhida> }`; enquanto o pedido está em curso, o botão fica desabilitado.
- **Dado** o `200`, **então** a tela passa a mostrar o `Party` devolvido (zona atual, "Salvo em", "{characterName} está aqui" no mapa e os botões seguintes vêm dele), a zona escolhida continua escolhida e a área de status mostra "Você está em {title}.".
- **Dado** um erro §1.4 (`ACTION_NOT_ALLOWED`, `ACTION_INVALID`, `PARTY_SESSION_NOT_ACTIVE`, `PARTY_NOT_FOUND` ou outro), **então** a área de status mostra a `message` e nada muda na tela; falha de rede ou de validação mostra "Servidor indisponível. Tente novamente.". Nenhuma exceção chega à tela.
- **Dado** o jogador muda de zona mais de uma vez (README 12.2), **então** cada movimento segue as regras acima, sem limite na tela.

### A vez (FEAT-08)

A vez chega pronta em `Party.turn` (rodada, membro da vez, pontos restantes) e o que o jogador pode fazer em `PlayerState.availableActions` (CONTRATO §3 FEAT-08). O frontend mostra e envia a intenção; não conta pontos nem decide se uma ação cabe (D-56).

### REQ-36 — A vez na tela do grupo

Alinha o REQ-30.

- **Dado** a partida preparada (REQ-30), **então**, antes do "Mapa", há a região "A vez" com "Rodada {round}", "Vez de {characterName do membro `turn.memberId`}" e "{actionPoints} pontos de ação" ("pontos de ação" como termo do jogo, REQ-03; "1 ponto de ação" no singular). Todos os valores são os recebidos.
- **Dado** um `200` de qualquer ação (REQ-35, REQ-38), **então** a região mostra o `turn` do `Party` devolvido.

### REQ-37 — Ações disponíveis

Alinha o REQ-35.

- **Dado** uma zona escolhida que está em `moveTargets` do host, **então** o botão "Movimentar para {title}" só aparece se `availableActions` do host contém `move`; sem `move` (ex.: 0 pontos de ação), não há botão e a seção "Zona escolhida" mostra "Sem pontos de ação para Movimentar." só quando a zona está em `moveTargets` e `turn.actionPoints` é 0.
- **Dado** `availableActions` do host contém `endTurn`, **então** a região "A vez" mostra o botão "Encerrar a vez"; sem `endTurn`, não há botão.
- **Dado** um `409` `ACTION_NOT_ALLOWED` (`noActionPoints` ou outro motivo), **então** vale o REQ-35: a `message` na área de status e nada muda.

### REQ-38 — Encerrar a vez

- **Quando** o jogador clica "Encerrar a vez", **então** o app envia `POST /parties/:partyId/actions` com `{ "type": "endTurn" }`, sem diálogo de confirmação (D-56); enquanto o pedido está em curso, os botões "Encerrar a vez" e "Movimentar para {title}" ficam desabilitados.
- **Dado** o `200`, **então** a tela passa a mostrar o `Party` devolvido (REQ-35, item 3), a zona escolhida continua escolhida e a área de status mostra "Rodada {round}: vez de {characterName}.".
- **Dado** um erro §1.4 ou falha de rede/validação, **então** vale o REQ-35 (mesmas mensagens; nada muda na tela).

### Deck de atributos (FEAT-09)

A build, a pasta de TCG e as ações disponíveis chegam prontas em `PlayerState` (`build`, `buildSize`, `tcgFolder`, `tcgFolderCapacity`, `availableActions`) e os motivos de recusa em `ACTION_NOT_ALLOWED` (CONTRATO §3 FEAT-09). O frontend mostra e envia a intenção; não confere mínimo, cópias, trava nem espaço na pasta, e não calcula vida, Vigor nem compras (D-57).

### REQ-39 — Valores do deck no laboratório

Alinha o REQ-06 aos 5 valores novos (CONTRATO §3 FEAT-03, chaves "FEAT-09"). O comportamento dos campos é o do REQ-06.

- **Dado** o `LabConfig` com as chaves da FEAT-09, **quando** a seção "Configuração" carrega, **então**, depois dos campos do REQ-27 e nesta ordem, aparecem: "Cópias máximas por carta no deck", "Capacidade da pasta de TCG", "Recuperar: % da vida máxima", "Recuperar: % do Pico em Vigor" e "Recuperar: comprar até (cartas na mão)", cada um com "Padrão: … · Mín. … · Máx. …".

### REQ-40 — Build e pasta de TCG na tela do grupo

Alinha o REQ-30.

- **Dado** a seção de cada membro (REQ-30), **então**, antes de "Mão ({quantidade})", há a lista "Build ({buildSize} cartas)", um item "{copies}× {nome da carta}" por entrada de `build`, na ordem recebida, e a lista "Pasta de TCG (capacidade {tcgFolderCapacity})", um item "{copies}× {nome da carta}" por entrada de `tcgFolder`, na ordem recebida; com `tcgFolder` vazio, "Pasta vazia.". Para o host, build e pastas ficam na pasta de cartas do REQ-310. Os nomes vêm de `GET /catalog/cards/:cardId` e valem as regras de carregamento e erro do REQ-30.

### REQ-41 — Recuperar

- **Dado** `availableActions` do host contém `recover`, **então** a região "A vez" mostra, antes de "Encerrar a vez", o grupo "Recuperar" com três botões, nesta ordem: "Comprar cartas" (`drawToHand`), "Mão no deck" (`shuffleHand`) e "Descarte no deck" (`shuffleDiscard`); sem `recover`, não há o grupo.
- **Quando** o jogador clica um dos três, **então** o app envia `POST /parties/:partyId/actions` com `{ "type": "recover", "option": <opção do botão> }`, sem confirmação (D-57); enquanto o pedido está em curso, todos os botões de ação (Recuperar, "Ajustar deck", "Encerrar a vez", "Movimentar para {title}") ficam desabilitados.
- **Dado** o `200`, **então** a tela passa a mostrar o `Party` devolvido (REQ-35, item 3) e a área de status mostra "Recuperou: vida {health}/{maxHealth}, Vigor {vigor}." com os valores do host devolvidos.
- **Dado** um erro §1.4 ou falha de rede/validação, **então** vale o REQ-35 (mesmas mensagens; nada muda na tela).

### REQ-42 — Ajustar deck

- **Dado** `availableActions` do host contém `adjustDeck`, **então** a região "A vez" mostra o botão "Ajustar deck", depois do grupo "Recuperar"; sem `adjustDeck`, não há botão.
- **Quando** o jogador clica "Ajustar deck", **então** abre, abaixo da região "A vez", a seção "Ajustar deck" com uma linha por carta presente em `build` ou em `tcgFolder` (sem repetir, em ordem de `cardId`): o nome da carta, "Na build: {copies}" e "Na pasta: {copies}" (0 quando não está ali), e o campo numérico "Cópias na build de {nome}", começando com as cópias da build. A seção tem "Salvar build" e "Cancelar"; enquanto ela está aberta, o botão "Ajustar deck" fica desabilitado. "Cancelar" fecha a seção sem enviar nada.
- **Dado** um campo vazio ou que não é inteiro a partir de 0, **quando** o jogador clica "Salvar build", **então** nada é enviado e o campo mostra, ligado por `aria-describedby`, "Use um número inteiro a partir de 0.".
- **Quando** o jogador clica "Salvar build" com os campos válidos, **então** o app envia `{ "type": "adjustDeck", "build": [...] }` com um item `{ "cardId", "copies" }` por linha com cópias ≥ 1, em ordem de `cardId` (linhas com 0 não vão); sem confirmação; enquanto o pedido está em curso, "Salvar build", "Cancelar" e os botões de ação ficam desabilitados.
- **Dado** o `200`, **então** a seção fecha, a tela passa a mostrar o `Party` devolvido (REQ-35, item 3) e a área de status mostra "Build salva: {buildSize} cartas.".
- **Dado** `409` `ACTION_NOT_ALLOWED`, **então** a seção continua aberta com o que foi digitado e mostra, abaixo dos campos, a `message` seguida do texto do motivo: `buildBelowMinimum` → "A build ficou abaixo do mínimo de cartas."; `notOwned` → "Você não tem cópias suficientes de {nome de `details.cardId`}."; `copyLimitExceeded` → "{nome de `details.cardId`} passou do limite de cópias no deck."; `tcgFolderFull` → "Não há espaço na pasta de TCG para as cartas que saíram da build."; outro motivo (ex.: `noActionPoints`) → só a `message`.
- **Dado** outro erro §1.4 ou falha de rede/validação, **então** a seção continua aberta com o que foi digitado e mostra a `message` ou "Servidor indisponível. Tente novamente.". Nenhuma exceção chega à tela.

### Inventário, equipar e bolsa (FEAT-10)

Inventário, equipamentos em uso, bolsa, modificadores efetivos e ações disponíveis chegam prontos em `PlayerState` (`inventory`, `inventoryCapacity`, `equipment`, `purseCapacity`, `effectiveModifiers`, `availableActions`) e os motivos de recusa em `ACTION_NOT_ALLOWED` (CONTRATO §3 FEAT-10). O frontend mostra e envia a intenção; não confere Pico, classe, escudo nem espaço, e não calcula modificadores (D-58).

### REQ-43 — Valores do inventário no laboratório

Alinha o REQ-06 aos 2 valores novos (CONTRATO §3 FEAT-03, chaves "FEAT-10"). O comportamento dos campos é o do REQ-06.

- **Dado** o `LabConfig` com as chaves da FEAT-10, **quando** a seção "Configuração" carrega, **então**, depois dos campos do REQ-39 e nesta ordem, aparecem "Capacidade do inventário" e "Capacidade da bolsa", cada um com "Padrão: … · Mín. … · Máx. …".

### REQ-44 — Inventário, equipamentos e bolsa na tela do grupo

Alinha o REQ-30 e o REQ-40.

- **Dado** a seção de cada membro (REQ-30), **então** "Ouro {gold}" passa a ser "Ouro {gold} (bolsa para {purseCapacity})".
- **Dado** a seção de cada membro, **então** a lista "Modificadores" mostra os 7 de `effectiveModifiers` (na ordem do glossário, como termo do jogo) e, logo depois, a lista "Modificadores da classe" mostra os 7 de `modifiers`, no mesmo formato. Todos os números são os recebidos.
- **Dado** a seção de cada membro, **então**, antes de "Build" (REQ-40), há a lista "Equipamentos" com as 8 categorias, na ordem do glossário (§2.7, rótulos de `categories.ts`): "{rótulo}: {nome da carta}" ou "{rótulo}: vazio"; e a lista "Inventário ({inventory.length} de {inventoryCapacity} slots)", um item "{quantity}× {nome da carta}" por slot, na ordem recebida; com `inventory` vazio, "Inventário vazio.". Para o host, os equipamentos ficam só na lateral e o inventário em grade (REQ-309). Os nomes vêm de `GET /catalog/cards/:cardId` e valem as regras de carregamento e erro do REQ-30.

### REQ-45 — Preparar (equipar e guardar)

- **Dado** `availableActions` do host contém `prepare`, **então** cada slot do inventário do host cuja carta é do tipo `equipment` (tipo da carta do catálogo, dado de exibição) tem o botão "Equipar {nome}", e cada equipamento em uso do host tem "Guardar {nome}" no menu da sua carta (REQ-309); sem `prepare`, não há esses botões. Outros membros nunca têm os botões.
- **Quando** o jogador clica "Equipar {nome}", **então** o app envia `{ "type": "prepare", "operation": "equip", "cardId" }`; **quando** clica "Guardar {nome}", envia `{ "type": "prepare", "operation": "unequip", "slot" }`; sem confirmação (D-58). Enquanto o pedido está em curso, todos os botões de ação (os deste REQ e os dos REQ-35, REQ-38, REQ-41, REQ-42) ficam desabilitados. Os pontos de ação não desabilitam nada aqui: a ação é gratuita e a presença de `prepare` vem do backend.
- **Dado** o `200`, **então** a tela passa a mostrar o `Party` devolvido (REQ-35, item 3) e a área de status mostra "Equipou {nome}." ou "Guardou {nome}.".
- **Dado** `409` `ACTION_NOT_ALLOWED`, **então** nada muda e a área de status mostra a `message` seguida do texto do motivo: `peakRequirementNotMet` → "Seu Pico não alcança o requisito de {nome}."; `classRestricted` → "Nenhuma das suas classes pode usar {nome}."; `shieldBlocked` → "A arma em uso não deixa usar escudo."; `inventoryFull` → "Não há espaço no inventário para o que sairia do equipamento."; outro motivo → só a `message`. ({nome} = a carta do pedido.)
- **Dado** outro erro §1.4 ou falha de rede/validação, **então** vale o REQ-35 (mesmas mensagens; nada muda na tela).

### REQ-46 — Doação do laboratório

Só no laboratório (dev, D-07); não é ação do jogo.

- **Dado** `/lab`, **então** há a seção "Doação" com: o grupo de rádios "Grupo" (um por item de `GET /parties?pageSize=50`, ou seja, os 50 saves gravados mais recentemente, desde a v2.89; "{name} ({characterNames separados por vírgula})", nenhum escolhido); depois de escolher, o grupo de rádios "Membro" (um por membro do `Party` de `GET /parties/:partyId`, o primeiro já escolhido); o grupo de rádios "O que doar" ("Carta" ou "Ouro", "Carta" escolhido); com "Carta", a seleção "Coleção" (itens de `GET /catalog/collections`, a primeira já escolhida), a seleção "Carta" (as cartas de equipamento, item e atributo da coleção, de `GET /catalog/collections/:collectionId/cards`, na ordem recebida, cada uma "{nome} · {tipo}", com a opção vazia "Escolha…") e o campo "Quantidade" (número, começa em 1); "Doar" fica desabilitado sem carta escolhida; enquanto a lista não chega, a seleção mostra "Carregando cartas…", e erro nela vai para a área de status da seção; com "Ouro", o campo "Quantidade de ouro" (número); e o botão "Doar". Sem grupos, "Nenhum jogo salvo.".
- **Quando** o jogador clica "Doar", **então** o app envia `POST /lab/parties/:partyId/members/:memberId/grants` com `{ "type": "card", "cardId", "quantity" }` ou `{ "type": "gold", "amount" }`, com os números como digitados (o backend valida, inclusive não inteiros); enquanto o pedido está em curso, "Doar" fica desabilitado; campo numérico vazio desabilita "Doar" (não há número para enviar, como a D-23).
- **Dado** o `200`, **então** a área de status da seção mostra "Doação feita. {characterName}: ouro {gold}, {inventory.length} slots no inventário, {tcgFolder.length} cartas diferentes na pasta." com os valores do membro devolvidos; uma tela do grupo aberta depois mostra o estado novo.
- **Dado** `400` `LAB_GRANT_INVALID`, **então** a área de status mostra a `message` e, por campo: `notGrantable` → "Essa carta não pode ser doada (só equipamento, item ou atributo)."; `notPositiveInteger` → "Use um número inteiro a partir de 1."; outro motivo → só a `message`. **Dado** `409` `LAB_GRANT_NO_SPACE`, mostra a `message` e "Inventário cheio." ou "Pasta de TCG cheia." pelo `reason`. **Dado** outro erro §1.4 (`CARD_NOT_FOUND`, `MEMBER_NOT_FOUND`, `PARTY_NOT_FOUND`) ou falha de rede/validação, mostra a `message` ou "Servidor indisponível. Tente novamente.". Nenhuma exceção chega à tela.

### Cofre, limbo, deck de recompensas e Vasculhar (FEAT-32)

Cofre, capacidades, cartas que se pode pedir no Vasculhar, resultado do último Vasculhar e ações disponíveis chegam prontos em `PlayerState` (`vault`, `vaultCapacity`, `vaultDeckSlots`, `vaultGoldCapacity`, `scavengeTargets`, `lastScavenge`, `availableActions`) e os motivos de recusa em `ACTION_NOT_ALLOWED` (com `operationIndex` no Usar cofre) (CONTRATO §3 FEAT-32). O frontend mostra e envia a intenção; não simula o lote, não confere quantidades, capacidades, ferramentas nem tipos de zona, e o limbo não aparece (README 6.5) (D-59).

### REQ-47 — Valores do cofre no laboratório

Alinha o REQ-06 aos 3 valores novos (CONTRATO §3 FEAT-03, chaves "FEAT-32"). O comportamento dos campos é o do REQ-06.

- **Dado** o `LabConfig` com as chaves da FEAT-32, **quando** a seção "Configuração" carrega, **então**, depois dos campos do REQ-43 e nesta ordem, aparecem "Capacidade do cofre", "Slots de decks do cofre (a build em uso ocupa um)" e "Capacidade de ouro do cofre", cada um com "Padrão: … · Mín. … · Máx. …".

### REQ-48 — Ferramentas e decks de recompensas no catálogo

Alinha os REQ-10, REQ-11 e REQ-28.

- **Dado** uma carta `item` com `toolKind` (REQ-11), **então** depois dos efeitos aparecem "Ferramenta: {toolKind}" e "Vasculha em: {rótulos dos tipos de `scavengeZoneTypes`, na ordem recebida, separados por vírgula}"; com `toolKind` `null`, nada.
- **Dado** uma carta `item` ou `equipment` com `scavengeTool` (REQ-10, REQ-11), **então** aparece "Coletada com: {scavengeTool}"; com `null`, nada.
- **Dado** uma carta `dimension` com `rewardDecks` não vazio (REQ-28), **então** depois dos efeitos há a lista "Decks de recompensas", um item por entrada, na ordem recebida: "{rótulo do tipo de zona}" seguido da lista "{copies}× {nome da carta}" por carta, na ordem recebida (nomes de `GET /catalog/cards/:cardId`; até chegarem, "…"; erro → o id da carta no lugar do nome). Com `rewardDecks` vazio, nada.

### REQ-49 — Ferramentas e decks de recompensas no editor

Alinha os REQ-21 e REQ-31. Regras comuns do editor valem; o formulário não confere combinações (o backend confere, D-38).

- **Dado** o formulário de item, **então** depois de "Efeitos" há "Tipo de ferramenta" (texto; vazio = `null`), "Vasculha em" (caixas de marcar dos 16 tipos de zona, rótulos §2.7) e "Coletada com" (texto; vazio = `null`).
- **Dado** o formulário de equipamento, **então** depois de "Ajuste de preço" há "Coletada com" (texto; vazio = `null`).
- **Dado** o formulário de Carta de Dimensão, **então** depois de "Efeitos" há a lista "Decks de recompensas" (regras de lista do REQ-21); cada item tem "Tipo de zona" (seleção) e a lista "Cartas", cada uma com "Carta" (id, texto) e "Cópias" (número). Os erros chegam pelo caminho (`rewardDecks.0.cards.1.copies`, `scavengeZoneTypes`, `toolKind`…).

### REQ-50 — Cofre na tela do grupo

Alinha o REQ-44.

- **Dado** a seção de cada membro, **então**, depois de "Inventário" (REQ-44), há: a lista "Cofre ({vault.slots.length} de {vaultCapacity} slots)", um item "{quantity}× {nome da carta}" por slot, na ordem recebida, ou "Cofre vazio."; "Ouro no cofre {vault.gold} (capacidade {vaultGoldCapacity})"; e a lista "Decks guardados (até {vaultDeckSlots} slots de deck, contando a build em uso)", um item "Deck {n}" por deck (n a partir de 1, na ordem recebida) com a lista "{copies}× {nome da carta}", ou "Nenhum deck guardado.". Nomes e carregamento como no REQ-30.

### REQ-51 — Vasculhar

- **Dado** `availableActions` do host contém `scavenge`, **então** a região "A vez" mostra, depois de "Ajustar deck", o grupo "Vasculhar" com um botão "Vasculhar {nome}" por carta de `scavengeTargets`, na ordem recebida; sem `scavenge`, não há o grupo.
- **Quando** o jogador clica "Vasculhar {nome}", **então** o app envia `{ "type": "scavenge", "cardId" }`, sem confirmação (D-59); enquanto o pedido está em curso, todos os botões de ação ficam desabilitados.
- **Dado** o `200`, **então** a tela passa a mostrar o `Party` devolvido (REQ-35, item 3) e a área de status mostra, pelo `lastScavenge` do host devolvido: `found: true` → "Você achou {nome}."; `found: false` → "{nome} não estava no deck de recompensas." ({nome} = carta de `lastScavenge.cardId`).
- **Dado** `409` `ACTION_NOT_ALLOWED`, **então** nada muda e a área de status mostra a `message` seguida de: `inventoryFull` → "Não há espaço no inventário."; outro motivo → só a `message`. **Dado** outro erro §1.4 ou falha de rede/validação, vale o REQ-35.

### REQ-52 — Usar cofre

- **Dado** `availableActions` do host contém `useVault`, **então** a região "A vez" mostra o botão "Usar cofre", depois do grupo "Vasculhar"; sem `useVault`, não há botão.
- **Quando** o jogador clica "Usar cofre", **então** abre, abaixo da região "A vez", a seção "Usar cofre" (com ela aberta, "Usar cofre" fica desabilitado) com a lista "Operações" (começa vazia: "Nenhuma operação.") e os formulários abaixo, que **só acrescentam** à lista (nada é enviado). As escolhas mostram o estado recebido, sem descontar as operações já na lista (D-59):
  - "Guardar no cofre": seleção "Carta" (cartas do `inventory` e da `tcgFolder`, sem repetir, em ordem de `cardId`, "{nome}"), "Quantidade" (começa em 1) e "Acrescentar" → `{ operation: "store", cardId, quantity }`, descrita "Guardar {quantity}× {nome}".
  - "Retirar do cofre": seleção "Carta" (`vault.slots`), "Quantidade" e "Acrescentar" → `take`, "Retirar {quantity}× {nome}".
  - "Descartar do cofre": seleção "Carta" (`vault.slots`), "Quantidade", o aviso "A carta descartada vai para o limbo e não volta." e "Acrescentar" → `discard`, "Descartar {quantity}× {nome}".
  - "Ouro": campo "Quantidade de ouro", "Guardar ouro" → `storeGold` ("Guardar {amount} de ouro") e "Retirar ouro" → `takeGold` ("Retirar {amount} de ouro").
  - "Guardar deck": um campo "Cópias de {nome}" (começa em 0) por slot de `vault.slots` cuja carta do catálogo é `attribute` (tipo, dado de exibição) e "Acrescentar" → `saveDeck` com as linhas ≥ 1, em ordem de `cardId`, "Guardar deck de {total} cartas" (soma das cópias digitadas, descrição apenas).
  - Por deck guardado: "Desmontar deck {n}" → `unpackDeck` (`deckIndex` n − 1), "Desmontar deck {n}"; e "Usar deck {n} como build" → `swapBuild`, "Usar deck {n} como build".
  - "Editar build": uma linha por carta da `build` ou de slot de atributo de `vault.slots` (sem repetir, em ordem de `cardId`) com "Na build: {copies}", "No cofre: {quantity}" e o campo "Cópias na build de {nome}" (começa nas cópias da build); "Acrescentar" → `editBuild` com as linhas ≥ 1, "Editar a build ({total} cartas)".
- **Dado** um campo numérico vazio ou fora do formato (inteiro ≥ 1 em quantidades e ouro; inteiro ≥ 0 nos campos de cópias), **quando** "Acrescentar" (ou "Guardar ouro"/"Retirar ouro") é clicado, **então** nada é acrescentado e o campo mostra, ligado por `aria-describedby`, "Use um número inteiro a partir de 1." ou "Use um número inteiro a partir de 0.". Seleção sem carta escolhida desabilita "Acrescentar".
- **Dado** a lista "Operações", **então** cada item mostra "{posição}. {descrição}" com "Remover", "Subir" e "Descer"; abaixo, "Confirmar (1 ponto de ação)" (desabilitado com a lista vazia) e "Cancelar" (fecha a seção sem enviar). O frontend não limita o tamanho da lista (o backend responde `invalidLength`).
- **Quando** o jogador clica "Confirmar (1 ponto de ação)", **então** o app envia `{ "type": "useVault", "operations": [...] }` na ordem da lista, sem outra confirmação; enquanto o pedido está em curso, os botões da seção e os de ação ficam desabilitados.
- **Dado** o `200`, **então** a seção fecha, a tela passa a mostrar o `Party` devolvido (REQ-35, item 3) e a área de status mostra "Cofre: {n} operações feitas." ("1 operação feita" no singular).
- **Dado** `409` `ACTION_NOT_ALLOWED`, **então** a seção continua aberta com a lista, o item de posição `operationIndex + 1` fica marcado "Recusada" e, abaixo da lista, aparece a `message` seguida do texto do motivo ({nome} = carta de `details.cardId`; sem `cardId`, a da operação recusada): `notInInventory` → "{nome} não está no inventário nessa quantidade."; `notInTcgFolder` → "Não há essas cópias de {nome} na pasta de TCG."; `notStorable` → "{nome} não pode ir para o cofre."; `notInVault` → "Não há essa quantidade de {nome} no cofre."; `vaultFull` → "O cofre está cheio."; `notEnoughGold` → "Não há ouro suficiente na bolsa."; `vaultGoldFull` → "O ouro passaria da capacidade do cofre."; `notEnoughVaultGold` → "Não há ouro suficiente no cofre."; `purseFull` → "O ouro passaria da capacidade da bolsa."; `notAttribute` → "{nome} não é carta de atributo."; `deckSlotsFull` → "Não há slot de deck livre."; `deckNotFound` → "Esse deck guardado não existe."; `inventoryFull` → "Não há espaço no inventário."; `tcgFolderFull`, `buildBelowMinimum`, `notOwned`, `copyLimitExceeded` → os textos do REQ-42; outro motivo (ex.: `noActionPoints`, `zoneActionUnavailable`) → só a `message`.
- **Dado** outro erro §1.4 ou falha de rede/validação, **então** a seção continua aberta com a lista e mostra a `message` ou "Servidor indisponível. Tente novamente.". Nenhuma exceção chega à tela.

### REQ-53 — Efeitos estruturados nas cartas (FEAT-11)
- **Dado** um efeito do CONTRATO v0.52, **quando** recebido no catálogo/editor, **então** as quatro partes são validadas por formato e preservadas, incluindo variantes ainda não executadas pelo backend. Campos obrigatórios ausentes, `kind` desconhecido e parâmetros de tipo errado são dados inválidos (D-14).
- **Dada** uma carta, **então** mostra o `text` recebido e, quando presente, "Buff"/"Debuff"; zona e dimensão mostram "Positivo"/"Negativo". Não interpreta as partes para gerar texto ou calcular valores. Listas vazias não aparecem.

### REQ-54 — Status e ativação em Preparar (FEAT-11)
- **Dado** o estado de um membro, **então** a seção "Status" mostra, em ordem, a marca "Buff"/"Debuff", o `text` copiado no status, a carta de origem (id como fallback) e "Restantes: {remaining}" quando não nulo. Lista vazia: "Nenhum status ativo.". Modificadores continuam mostrando `effectiveModifiers` recebido.
- **Dado** o host com `prepare` em `availableActions`, **então** a seção "Ativar efeitos" lista somente `activatableEffects`, na ordem recebida, com origem "Inventário"/"Equipamento", nome da carta, texto do efeito e botão "Ativar {nome} — efeito {n}" (n = índice + 1). Funciona também com 0 pontos. Sem carta carregada, não permite enviar. Não deduz disponibilidade de `cost`, Pico ou Vigor.
- **Dado** `handPayment: null`, **quando** ativar, **então** envia `{ type: 'prepare', operation: 'activate', cardId, effectIndex }`, sem `payment`.
- **Dado** `handPayment` não nulo, **então** mostra sua instrução `text` e uma caixa por cópia da mão (nome e número da cópia). Só permite confirmar após selecionar `count` cópias; envia os ids em `payment.handCards`, repetidos quando necessário. Não filtra por atributo nem valida regra de pagamento.
- **Durante** um pedido, **então** todos os controles de ação ficam desabilitados. Sucesso substitui o estado inteiro pelo `Party` devolvido, limpa a escolha de pagamento e mostra "Efeito ativado.". Recusa mostra a `message` do backend (em `attributeNotInDiscard`, seguida de "Nenhuma carta do atributo pedido no descarte.") e preserva o último estado e a escolha; falha de rede/validação mostra "Servidor indisponível. Tente novamente.". Nenhum status expira por relógio local.

### REQ-55 — Editor de efeitos estruturados (FEAT-11)
- **Dada** uma carta de zona, dimensão, atributo, equipamento ou item, **então** "Efeitos" permite adicionar, remover e reordenar efeitos. Cada efeito tem "Texto do efeito {n}", "Gatilho do efeito {n} (JSON)", "Custo do efeito {n} (JSON)", "Ativação do efeito {n} (JSON)", "Duração do efeito {n} (JSON)" e "Marcação do efeito {n}" (Sem marca/Buff/Debuff) ou "Polaridade do efeito {n}" (Positivo/Negativo).
- **Dado** um efeito carregado, **quando** editar e salvar, **então** preserva todos os parâmetros estruturados, ordem e valores nulos. Novo efeito começa com texto vazio, gatilho `null`, custo `[]`, ativação `[]`, duração `{"kind":"immediate"}`, sem marca (polaridade positiva em zona/dimensão).
- **Dado** JSON inválido ou formato incompatível com o contrato, **então** informa "Formato de efeito inválido." e impede salvar/pré-visualizar esse conteúdo. Não valida regras entre campos: consumível sem `consumeSelf`, por exemplo, é enviado ao backend, que devolve `CONTENT_INVALID` com mensagem junto ao campo indicado, inclusive caminhos de parâmetros aninhados.
- **Dada** a pré-visualização, **então** usa a mesma apresentação do REQ-53. Habilidades, requisitos e desfechos continuam como texto simples.

### Eventos aleatórios (FEAT-12)

Base: CONTRATO v0.57, seção FEAT-12, e README §§3.4, 6.5–6.6, 11.3 e 14–15.

### REQ-56 — Conteúdo e configuração
- **Dada** uma carta aleatória, **quando** aberta no catálogo ou editor, **então** a forma legada continua legível e a forma executável apresenta os textos e preserva requisitos, passos ordenados, limiar e Sem fuga. Erros `CONTENT_INVALID` aparecem junto aos campos identificados.
- **Dada** uma Carta de Dimensão editável, **quando** configurados decks de eventos, **então** o editor preserva tipo de zona, referências e cópias; o backend valida a publicação. No laboratório, a configuração expõe `escapeVigorPercent` e as entradas ponderadas do `reserveDeck`.

### REQ-57 — Início e encontro
- **Dado** `startEvent` disponível, **quando** acionado, **então** apresenta antecipação com a carta oculta e os controles autorizados. Revelar apresenta a carta, seus requisitos e benefícios ou penalidades. Após recarregar, a tela usa a escolha devolvida pelo GET.
- **Dada** uma ativação autorizada antes de pagar, **quando** confirmada, **então** usa `prepare/activate` da FEAT-11, inclusive com 0 PA. Após a primeira parte aceita, a tela usa as novas ações disponíveis e oculta os controles de ativação e fuga.

### REQ-58 — Pagamento, desistência e fuga
- **Dado** um requisito pagável com `handCardSelection: 'choose'`, **quando** confirmado, **então** envia os IDs das cópias elegíveis escolhidas. Atributo e descarte enviam uma cópia por parte; manipulação integral envia todas as cópias exigidas juntas. Com `'random'`, envia a ação sem `payment`; com `null`, apresenta somente as demais escolhas de pagamento aplicáveis.
- **Dada** uma recusa `eventMinimumNotMet`, **então** mostra os mínimos que falharam e mantém o estado confirmado, os recibos anteriores e a seleção ainda válida. Para evento somente de verificações, usa `resolveEvent` quando disponível.
- **Dado** um encontro com desistência ou fuga disponíveis, **quando** o jogador confirmar, **então** envia a ação correspondente e mostra o resultado recebido. A fuga apresenta custo, limiar e resultado do teste quando aplicável. O encerramento apresenta o desfecho, a reposição efetiva e a penalidade de PA ou dívida devolvidas pelo backend.

### REQ-59 — Recompensas pendentes e Vasculhar
- **Dada** uma recompensa pendente, **então** a tela mostra a cópia, as opções elegíveis de descarte e as ações de manter ou deixar. **Quando** um lote for recusado, **então** mostra a mensagem e preserva a escolha. **Quando** aceito, usa o próximo estado e apresenta a disposição recebida.
- **Dado** o retorno do Vasculhar, **então** apresenta o estado `inventory`, `pending`, `left` ou `none` conforme `lastScavenge.delivery`. Uma pendência do Vasculhar usa o mesmo controle de recompensa.
- **Dada** uma escolha com prazo retornado pelo backend, **então** a tela apresenta o prazo aplicável e usa a transição autoritativa após expirar. No solo, com prazo `null`, a escolha permanece aberta até uma ação do jogador.

Formato:

### Combate solo (FEAT-13)

Base: CONTRATO v0.64, seção FEAT-13, incluindo Escolha de efeitos disparados.

### REQ-60 — Catálogo, editor e laboratório

- **Dado** conteúdo legado ou executável, **quando** consultar ou editar uma carta, **então** o frontend mantém as variantes e campos do contrato. Conteúdo inválido recebe o erro da API no campo correspondente.
- **Dada** a configuração de combate, **quando** consultar ou alterar valores, **então** o laboratório usa os valores, limites, padrões e erros da API.
- **Dado** um inimigo com `combatRules.targetPriority` ou com `area`/`finisher` em `abilityPriority` (README B.30 b, CONTRATO FEAT-46), **quando** o Editor abre, salva ou exibe a carta, **então** as listas continuam iguais e na mesma ordem; `targetPriority` ausente continua ausente. A recusa da API em `enemies.<n>.combatRules.targetPriority` (ou num item dela) aparece no campo "Regras de combate … (JSON)", e o texto digitado fica.
- **Dadas** as listas de alvo (`enemyTargetPriorities`, CONTRATO FEAT-46), **quando** o autor abre a aba "Comportamento", **então** o quadro "Prioridades de alvo dos inimigos", logo abaixo de "Prioridades de habilidades dos inimigos", tem um campo por comportamento ("Alvo: Agressivo", "Alvo: Defensivo", "Alvo: Suporte", "Alvo: Caçador"), com os critérios separados por vírgula, em ordem, e o padrão recebido. Salvar envia os quatro perfis juntos; a recusa aparece no campo do perfil e o texto digitado fica; "Restaurar padrões" volta ao que a API devolver. Se a API não manda a chave, o quadro não aparece. O frontend não valida os critérios nem escolhe o alvo.
- **Dado** o quadro "Prioridades de habilidades dos inimigos", **então** a lista de critérios aceitos inclui `area` (Área) e `finisher` (finalizar).

### REQ-61 — Combate solo

- **Dada** a revelação de combate, **quando** receber o estado e o lote do POST, **então** a tela mostra participantes, ordem, turno, ações projetadas e transições na ordem recebida.
- **Dada** uma ação elegível, **quando** enviá-la, **então** o cliente usa IDs, alvos e pagamento projetados. Isso inclui habilidade em Preparar com 0 PA quando elegível.
- **Dado** um reload ou desfecho, **quando** receber o snapshot, **então** a tela preserva o estado e oferece a recompensa pendente mesmo após vitória com queda por Reflexão, conforme as opções da API.

### REQ-62 — Escolha de efeitos disparados

- **Dada** uma passiva opcional por 1 ouro na antecipação, **quando** recusar ou pagar em saves equivalentes, **então** a resposta preserva o ouro na recusa ou cobra 1 e aplica o efeito uma vez no pagamento.
- **Dada** uma pausa no turno inimigo, **quando** recarregar e decidir, **então** o cliente preserva os IDs e apresenta as transições novas na ordem do POST.
- **Dados** efeitos simultâneos, **quando** escolher o primeiro, **então** a tela envia a decisão do modo correspondente, oferece apenas recusa com `canPay: false` e usa a próxima escolha e os custos devolvidos.
- **Dado** pagamento inválido ou escolha consumida, **quando** o POST retorna `paymentInvalid` ou `staleTriggeredEffectChoice`, **então** a tela informa a recusa e preserva o último estado confirmado.

### Nocaute, spawn e respawn (FEAT-14)

Base: ROADMAP v0.64, README §§20 e 12.2, Apêndice A e CONTRATO v0.66. O autor aprovou os REQ-63 a REQ-65 e a T-68 em 2026-11-21. As referências a payloads e projeções novas dependem do acordo do contrato.

### REQ-63 — Spawn e ponto de respawn

- **Dada** a entrada em uma dimensão, **quando** a tela receber o estado inicial, **então** apresenta a cidade inicial como zona de chegada e ponto de respawn de todos, usando os IDs projetados. Na entrada em outra dimensão, apresenta o novo ponto inicial quando esse fluxo estiver disponível.
- **Dado** que o membro está na própria vez, em zona Urbana e com pelo menos 1 PA, **quando** a API oferecer Salvar ponto de respawn, **então** a tela oferece a ação. Ao salvar, envia a intenção sem destino e mostra o ponto atualizado para o membro e o saldo reduzido em 1 PA conforme a resposta. Após recarregar, o ponto salvo continua visível.
- **Dada** uma zona não Urbana, falta de PA ou outra condição de indisponibilidade, **quando** a ação estiver ausente da projeção, **então** a tela a omite. Se uma intenção já enviada for recusada, mostra a mensagem da API e preserva o último estado confirmado.

### REQ-64 — Nocaute e retomada da partida

- **Dado** que o membro chega a 0 PV em um fluxo disponível, inclusive doação de vida, **quando** a API concluir o nocaute, **então** a tela mostra o retorno automático ao ponto salvo, a vida restaurada calculada sobre a vida máxima com o novo Pico, Pico e Vigor atualizados, as penalidades aplicáveis e o fim da vez atual. As informações e ações vêm do estado projetado pela API.
- **Dada** vitória com queda por Reflexão e recompensas pendentes, **quando** a API projetar escolhas obrigatórias, **então** elas continuam disponíveis também após recarga ou reabertura da sessão. Ao receber o estado após a última escolha, a tela apresenta o desfecho da vitória e o respawn resolvido pelo backend. Em derrota, apresenta as penalidades do desfecho já aplicadas pela API.
- **Dada** uma partida de um participante, **quando** o nocaute solo for resolvido, **então** a tela mostra a rodada avançada automaticamente, o ouro atualizado na bolsa e as ações da vez jogável projetada. A validação cobre o desconto arredondado para baixo, o cofre intacto e a passagem de rodada para durações e recargas disponíveis. Após recarga ou reabertura, a tela recupera o estado persistido, com as penalidades aplicadas uma só vez.
- **Dada** uma partida com mais de um participante, inclusive com IA, **quando** esses fluxos estiverem disponíveis e a API resolver o nocaute, **então** a tela usa a ordem projetada, com perda da vez atual e da próxima e sem a penalidade extra de ouro do solo. Em combate de grupo, o membro caído permanece no combate até seu encerramento e o frontend só mostra opções de reviver quando oferecidas pelas regras aplicáveis. A validação real desses cenários depende das FEATs 20 e 22.

### REQ-65 — Valores de nocaute no laboratório

- **Dada** a configuração de nocaute, **quando** consultar, salvar ou restaurar os valores, **então** o laboratório exibe os campos pactuados, usa os limites e padrões retornados pela API e associa os erros de validação aos campos correspondentes. A revisão do contrato deve cobrir vida no respawn, perda de Pico, teto de Vigor, perda de ouro solo e rodadas de espera solo, conforme o Apêndice A.

### Lacunas do contrato da FEAT-14

- **Salvar ponto de respawn.** A ação já existe no vocabulário de zona e o estado já expõe `respawnZoneId`. Pactuar `{ type: "saveRespawnPoint" }` na rota de ações existente, posição em `availableActions`, motivos de recusa e comportamento ao salvar novamente a zona já registrada. Reutilizar o estado de spawn da FEAT-06 e definir a compatibilidade dos saves existentes.
- **Nocaute.** Pactuar a projeção da queda, da espera por desfecho e do retorno, incluindo a semântica de `down`, o dado necessário para comunicar o resultado após GET e a relação com `lastCombatResult` e `combatUpdates`. Definir a ordem de desfecho, escolhas pendentes, penalidades, recálculo de atributos e passagem de vez, além do momento de persistência. Cobrir derrota, Reflexão com e sem recompensa pendente, doação até zero e demais fontes de 0 PV já executáveis. Confirmar `keepPeakOnKnockout` e o encerramento de status `untilKnockout` onde aplicáveis.
- **Vez e persistência.** Pactuar o estado autoritativo da rodada e das ações no solo e a representação da perda da próxima vez para múltiplos participantes. Definir transições atômicas e retomada de saves com `down: true` da FEAT-13, inclusive com recompensa pendente, sem reaplicar o desfecho.
- **Laboratório e dados de teste.** Pactuar chaves, unidades, limites, padrões, arredondamentos, erros de PATCH e fallback para configurações anteriores. Definir fixtures e respostas esperadas para duas Urbanas, recusa, nocaute fora de combate, derrota, vitória por Reflexão com escolha, nocaute solo e recarga.

### REQ-nn — <nome>
- **Dado** <estado>, **quando** <ação>, **então** <resultado exato>.

### Missões e progressão de classes (FEAT-15)

Critérios aprovados pelo autor em 2026-11-22 para o jogo solo. Base: README §§8.3, 8.4, 12.2, 21 e Apêndice A, ROADMAP v0.64 e devlog 088.

| ID | Dado | Quando | Então |
| --- | --- | --- | --- |
| REQ-66 | Uma zona com quadro e vaga para aceitar missão | O jogador pega, continua ou finaliza uma missão de zona por 1 PA | A missão aceita sai do quadro, que recebe a próxima carta quando houver, e aparece em área própria do dono, sem ocupar slot. A etapa exibe o local por tipo ou título e só oferece ações elegíveis. A conclusão aplica as recompensas projetadas e impede repetir a missão na dimensão. |
| REQ-67 | Zona Urbana ou Habitada, Pico mínimo (padrão 30), classe sem especialização e vaga para missão genérica | O jogador escolhe uma especialização, aceita a provação por 1 PA, cumpre os objetivos (padrão 3 êxitos em eventos e 3 vitórias de pé) e finaliza em zona elegível por 1 PA | A especialização é permanente, uma por classe, com benefícios sujeitos à trava da build. |
| REQ-68 | Zona Urbana ou Habitada, todas as classes atuais especializadas, vaga e ouro suficiente | O jogador escolhe uma classe que ainda não possui e treina com o mentor pagando todos os PA restantes e o ouro (padrão 150, dobrando a cada nova classe). Cumpre os objetivos (padrão 5 êxitos e 5 vitórias de pé) e finaliza em zona elegível por 1 PA | A ficha mostra a nova classe e as travas, com os modificadores base da classe ativa obtida primeiro ou o padrão quando nenhuma estiver ativa. O número de classes não altera a capacidade do inventário. |
| REQ-69 | Missões abertas, com limite padrão de três no total e uma genérica | O jogador progride, abandona, recebe uma recusa ou reabre a sessão | Só resultados posteriores à aceitação contam. Um resultado pode avançar todas as missões elegíveis. Vitória em combate de missão conclui a etapa mesmo com o dono caído. Derrota ou fuga bem-sucedida permite nova tentativa. Abandonar na própria vez fora de combate custa 0 PA, perde o progresso, libera a vaga e devolve a carta de zona ao fundo do deck ou ao quadro se houver vaga e o deck estiver vazio. O ouro do mentor não é devolvido. Recusas preservam o estado confirmado. Reabrir conserva progresso, escolhas e concessões. |
| REQ-70 | Laboratório ou editor de conteúdo em modo dev | O autor consulta, salva ou restaura os ajustes, ou cadastra uma missão de zona | O laboratório mostra os valores, padrões, limites e erros da API. O editor permite configurar etapas e referências à coleção, com erros junto aos campos. |

Missões genéricas podem ser repetidas na mesma dimensão quando os requisitos voltarem a ser atendidos. Os cenários de mudança de dimensão, ajudantes de IA e recrutamento dependem das entregas correspondentes do roadmap.

### Mercado (FEAT-16)

Base: CONTRATO v0.81 (`implementado (BE)`), seção FEAT-16; README 3.4, 5.3, 6.3–6.6, 12.2, 24.1–24.5; ROADMAP v0.72. Preços, capacidades, ofertas de venda, destino de cada single e resultados chegam prontos do backend (D-62); o frontend só exibe, monta o lote e envia.

### REQ-71 — Valores do mercado no laboratório

Alinha o REQ-06.

- **Dado** o `/lab`, **então** as 37 chaves da FEAT-16 aparecem com rótulos pt-BR (glossário CONTRATO §2.17; texto de cada rótulo fixado na T-71, como na D-49) no formato do REQ-06 ("Padrão: … · Mín. … · Máx. …").
- **Dado** `400` `LAB_CONFIG_INVALID` com `sumMismatch`, **então** cada uma das 5 chaves de chance do booster mostra "As cinco chances do booster precisam somar 1000 milésimos.". Com `minAboveMax` em `marketFactorMinPercent`/`marketFactorMaxPercent`, os dois campos mostram "O fator mínimo do mercado não pode passar do máximo." (o texto atual do REQ-06 continua para o par de jogadores).

### REQ-72 — Campos do mercado no catálogo e no editor

Alinha os REQ-09 a REQ-12, REQ-21 e REQ-22. Regras comuns do editor valem; o formulário não confere combinações (o backend confere, D-38).

- **Dado** uma carta `attribute` ou `item` no catálogo, **então** mostra "Preço ×{priceMultiplier}" (vírgula decimal, como no REQ-10). Um item com `stockPrice` mostra "Preço de estoque {stockPrice}" e, com `stockQuantity` > 1, "Lote de {stockQuantity}". Um booster mostra "Coleção: {nome da coleção}" (de `useCollections`; sem a coleção na lista, o id).
- **Dado** uma carta `zone` com `market`, **então** mostra o bloco "Mercado" com a lista "Estoque" (nome de cada carta de `market.stock`, na ordem recebida, ou "Sem estoque.") e "Vende singles" ou "Sem singles".
- **Dado** o formulário de atributo e o de item, **então** há "Ajuste de preço" (número decimal, como no equipamento). O de item ganha "Preço de estoque" (vazio = `null`), "Lote" (inteiro, começa em 1) e "Coleção do booster" (seleção das coleções do editor, com a opção vazia "Nenhuma" = `null`).
- **Dado** o formulário de zona, **então** há o bloco "Mercado" com a caixa "Tem mercado" (desmarcada = `market: null`); marcada, mostra a lista "Estoque" (regras de lista do REQ-21; cada item com "Carta", id em texto) e a caixa "Vende singles". Os erros `CONTENT_INVALID` chegam pelo caminho (`priceMultiplier`, `stockPrice`, `stockQuantity`, `boosterCollectionId`, `market`, `market.stock.1`); `CONTENT_REFERENCED` ao excluir mostra a `message` recebida.

### REQ-73 — Ir ao Mercado: o que o mercado oferece

- **Dado** `availableActions` do host contém `visitMarket`, **então** a região "A vez" mostra o botão "Ir ao Mercado", depois de "Usar cofre"; sem `visitMarket`, não há botão.
- **Quando** o jogador clica "Ir ao Mercado", **então** abre, abaixo da região "A vez", a seção "Mercado" (com ela aberta, o botão fica desabilitado) com "Ouro na bolsa {gold} (capacidade {purseCapacity})", "Fator do mercado {factorPercent}%" e, nesta ordem, os grupos abaixo, montados de `player.market` na ordem recebida, sem conta no frontend:
  - "Estoque": por entrada, "{nome} — {price} de ouro" (com `copiesPerPurchase` > 1: "{nome} ({copiesPerPurchase} unidades) — {price} de ouro"), o campo "Compras de {nome}" (começa em 1) e "Acrescentar" → `{ operation: "buyStock", cardId, quantity }`, descrita "Comprar {quantity}× {nome}". Lista vazia: "Sem estoque.".
  - "Boosters": por entrada, "{nome} — {price} de ouro", o campo "Boosters de {nome}" (começa em 1) e "Acrescentar" → `buyBooster`, "Comprar {quantity}× {nome}". Lista vazia: "Nenhum booster à venda.".
  - "Singles" (só quando `showcase` não é `null`): por slot, "Slot {slotIndex + 1}: {nome} — {price} de ouro (vai para a pasta de TCG | o inventário)" e "Comprar {nome}" → `{ operation: "buySingle", slotIndex }`, descrita "Comprar {nome} (slot {slotIndex + 1})"; slot com `offer: null` mostra "Slot {slotIndex + 1}: vazio", sem botão. Um slot já na lista fica com o botão desabilitado (D-62 item 2).
  - "Vender": por oferta, "{nome} (Inventário | Pasta de TCG, {owned} unidades) — {price} de ouro por unidade" (com `lotSize` > 1: "por lote de {lotSize}"), o campo "Unidades de {nome}" (começa em `lotSize`) e "Acrescentar" → `{ operation: "sell", source, cardId, quantity }`, descrita "Vender {quantity}× {nome}". Lista vazia: "Nada para vender.".
  - "Serviços": por entrada de `services`, "{rótulo} — {price} de ouro (capacidade passa a {capacity})" e "Comprar {rótulo}" → `{ operation: "buyExpansion", expansion }`, descrita "Comprar {rótulo}". Rótulos: `vaultSlots` "Expansão do cofre", `deckSlots` "Slot de deck", `tcgFolder` "Expansão da pasta de TCG", `purse` "Expansão da bolsa", `vaultGold` "Expansão do ouro do cofre".
- **Dado** um campo numérico vazio ou que não é inteiro ≥ 1, **quando** "Acrescentar" é clicado, **então** nada é acrescentado e o campo mostra, ligado por `aria-describedby`, "Use um número inteiro a partir de 1.". O frontend não confere múltiplo de lote, ouro nem espaço (o backend responde `notLotMultiple`, `notEnoughGold`…).
- **Dado** `player.market` `null` com `visitMarket` disponível (fora do contrato), **então** a seção mostra "Servidor indisponível. Tente novamente." sem grupos.

### REQ-74 — Ir ao Mercado: lote, confirmação e resultado

- **Dado** a lista "Operações" da seção "Mercado" (começa com "Nenhuma operação."), **então** vale o REQ-52 para itens, "Remover", "Subir", "Descer", "Confirmar (1 ponto de ação)" (desabilitado com a lista vazia), "Cancelar" e tamanho livre. Abaixo da lista, "Total previsto: {n} de ouro a pagar, {m} de ouro a receber", soma dos preços exibidos × quantidade das operações (só exibição; o cobrado vem do resultado, D-62 item 3).
- **Quando** o jogador confirma, **então** o app envia `{ "type": "visitMarket", "operations": [...] }` na ordem da lista; enquanto o pedido está em curso, os botões da seção e os de ação ficam desabilitados.
- **Dado** o `200`, **então** a seção fecha, a tela passa a mostrar o `Party` devolvido (REQ-35, item 3), a área de status mostra "Mercado: {n} operações feitas." (singular "1 operação feita") e, abaixo, a lista "Resultado do mercado" de `lastMarketVisit.results`, um item por operação: `buyStock` "Comprou {copiesReceived}× {nome} por {−gold} de ouro"; `buyBooster` "Comprou {quantity}× {nome} por {−gold} de ouro"; `buySingle` "Comprou {nome} (slot {slotIndex + 1}) por {−gold} de ouro; foi para a pasta de TCG | o inventário"; `sell` "Vendeu {quantity}× {nome} por {gold} de ouro"; `buyExpansion` "Comprou {rótulo} por {−gold} de ouro (capacidade {capacity})". Com `goldLost` > 0, mais "{goldLost} de ouro perdidos: a bolsa estava cheia.". `lastMarketVisit` `null` num `200` (fora do contrato) deixa a lista ausente.
- **Dado** `409` `ACTION_NOT_ALLOWED`, **então** vale o REQ-52 (lista mantida, item `operationIndex + 1` marcado "Recusada", `message` + texto do motivo; {nome} = carta de `details.cardId`, senão a da operação): `notInMarketStock` → "{nome} não está no estoque deste mercado."; `notMarketBooster` → "{nome} não está à venda neste mercado."; `singlesUnavailable` → "Este mercado não vende singles."; `showcaseSlotNotFound` → "Esse slot não existe na vitrine."; `showcaseSlotEmpty` → "Esse slot da vitrine está vazio."; `notLotMultiple` → "{nome} só é vendido em lotes inteiros."; `notEnoughGold` → "Não há ouro suficiente na bolsa."; `inventoryFull` → "Não há espaço no inventário."; `tcgFolderFull` → "Não há espaço na pasta de TCG."; `notInInventory` e `notInTcgFolder` → os textos do REQ-52; outro motivo → só a `message`. Outro erro §1.4 ou falha de rede/validação: como no REQ-52.

### REQ-75 — Abrir booster (Preparar e Usar cofre)

- **Dado** `availableActions` do host contém `prepare`, **então** cada slot do inventário do host cuja carta é `item` de `itemCategory` `booster` (dado de exibição, como a D-58 item 1) tem o botão "Abrir {nome}" → `{ "type": "prepare", "operation": "openBooster", "cardId" }`, sem confirmação; envio e bloqueio como no REQ-45.
- **Dado** a seção "Usar cofre" (REQ-52), **então** há o formulário "Abrir booster": seleção "Booster" (slots de `vault.slots` cuja carta é booster, sem repetir, em ordem de `cardId`) e "Acrescentar" → `{ operation: "openBooster", cardId }`, descrita "Abrir {nome}".
- **Dado** o `200` de um `openBooster` (no Preparar, ou num lote do cofre que o contém), **então** além do status de sempre a tela mostra a lista "Cartas do booster {nome}" de `lastBoosterOpening.cards`, na ordem recebida: "{nome} → pasta de TCG | inventário | cofre | entrega pendente". O status do Preparar é "Abriu {nome}.".
- **Dado** `409`, **então**: `notBooster` → "{nome} não é um booster."; `boosterEmpty` → "A coleção deste booster não tem cartas disponíveis."; `tcgFolderFull` no Preparar → "A pasta de TCG precisa de espaço para todas as cartas do booster."; `vaultFull` no cofre mantém o texto do REQ-52.
- **Dada** uma entrega pendente com `source.type` `booster` (REQ-59), **então** a origem aparece "Booster {nome}".

### REQ-76 — Capacidades e expansões na tela do grupo

Alinha os REQ-40, REQ-44 e REQ-50.

- **Dado** o `Party`, **então** as capacidades exibidas (bolsa, cofre, slots de deck, ouro do cofre, pasta de TCG) são as recebidas, já efetivas (sem conta no frontend); a seção do membro mostra "Expansões: cofre {vaultSlots}, slots de deck {deckSlots}, pasta de TCG {tcgFolder}, bolsa {purse}, ouro do cofre {vaultGold}" só quando alguma é > 0.

### Ferreiro e Oficina do Artífice (FEAT-17)

Base: CONTRATO v0.85 (`acordado`), seção FEAT-17; README 3.4, 5.1, 5.2, 8.8, 12.2, 16.1, 24.2, 25; ROADMAP v0.77. Estado de cada cópia de equipamento, custos, limiares, bônus, níveis seguintes, encantamentos que cabem, receitas e resultados chegam prontos do backend (D-63); o frontend só exibe, monta o lote e envia.

### REQ-77 — Valores do ferreiro no laboratório

Alinha o REQ-06.

- **Dado** o `/lab`, **então** as 19 chaves da FEAT-17 aparecem com rótulos pt-BR (texto de cada rótulo fixado na T-76, como na D-49) no formato do REQ-06 ("Padrão: … · Mín. … · Máx. …"). Os erros `outOfRange` e `notInteger` usam os textos do REQ-06.

### REQ-78 — Campos do ferreiro no catálogo e no editor

Alinha os REQ-10 a REQ-12, REQ-21 e REQ-22 (e a D-44). Regras comuns do editor valem; o formulário não confere combinações (o backend confere, D-38).

- **Dado** uma carta `equipment` refinável no catálogo, **então** o bloco "Refino" mostra "Até +{maxLevel}" e a lista "Materiais por tentativa" ("{quantity}× {nome}"), ou "Sem materiais definidos.". Encantável: o bloco "Encantamento" lista os slots, "Slot {n}: elemento | efeito, a partir do refino +{minRefinement}" (com `minRefinement` 0, sem o "a partir…").
- **Dado** um item `document` com `recipe`, **então** mostra o bloco "Receita": "Cria {nome do equipamento}", a lista "Materiais" (ou "Sem materiais."), "{gold} de ouro" e, com `consumed`, "A receita é consumida.".
- **Dado** uma carta `zone` com `blacksmith`, **então** mostra o bloco "Ferreiro" com a lista "Encantamentos" ("{name} — elemento {rótulo do elemento} (+{bonusPercent}%)" ou "{name} — efeito", seguido dos materiais), ou "Sem encantamentos.".
- **Dado** o formulário de equipamento, **então** "Materiais" do "Refino" vira uma lista (regras de lista do REQ-21; cada item com "Material", id em texto, e "Quantidade", inteiro ≥ 1), e "Encantamento" ligado mostra a lista "Slots" (cada item com "Tipo", elemento ou efeito, e "Refino mínimo", inteiro ≥ 0) no lugar do texto.
- **Dado** o formulário de item, **então** há a caixa "Receita" (desligada = `null`); ligada, "Equipamento criado" (id em texto), a lista "Materiais", "Ouro" (inteiro ≥ 0) e a caixa "Consumida ao criar".
- **Dado** o formulário de zona, **então** há o bloco "Ferreiro" com a caixa "Tem ferreiro" (desmarcada = `blacksmith: null`); marcada, a lista "Encantamentos", cada item, num grupo "Encantamento {n}", com "Identificador do encantamento {n}" (com o número, para não colidir com o "Identificador" da carta, D-63 item 9), "Nome", "Tipo" e, conforme o tipo, "Elemento" e "Bônus (%)" ou "Efeitos" e "Habilidades" (os subformulários do REQ-55 e do REQ-60), mais a lista "Materiais". Os erros `CONTENT_INVALID` chegam pelo caminho (ex.: `refinement.materials`, `enchantment.slots.0.minRefinement`, `recipe.equipmentId`, `blacksmith`, `blacksmith.enchantments.0.id`); `CONTENT_REFERENCED` ao excluir mostra a `message` recebida.

### REQ-79 — Estado do equipamento na tela do grupo

Alinha os REQ-44, REQ-50 e REQ-73.

- **Dado** a seção de cada membro, **então** cada categoria ocupada em "Equipamentos" e cada slot de equipamento do "Inventário" e do cofre acrescenta ao nome o estado recebido (`equipmentStates[slot]` ou `equipmentState`), só o que difere do padrão, nesta ordem: "+{refinement}", "quebrado", "Reparado ×{repairMarks}", "encantamentos: {nome}, {nome} (desligado)". Ex.: "Arma: Espada Curta +3, quebrado, Reparado ×1, encantamentos: Fio de Brasa (desligado)". "(desligado)" só no encantamento com `active: false`.
- **Dado** a seção "Mercado" (REQ-73), **então** cada oferta de venda com `equipmentState` mostra o mesmo sufixo depois do nome, não tem campo de unidades e "Acrescentar" envia `{ operation: "sell", source, cardId, quantity: 1, inventorySlotIndex }`.
- Sufixo (fixado na T-77): o refino entra com espaço ("Espada Curta +3"), os demais itens com ", " ("Espada Curta, Reparado ×1"). A operação de venda na lista leva o sufixo da cópia ("Vender 1× Espada Curta +3, Reparado ×1"), e o "Total previsto" usa o preço da oferta da mesma cópia (`inventorySlotIndex`). O texto da oferta mantém o resto do REQ-73 ("({origem}, {owned} unidades) — {price} de ouro por unidade").

### REQ-80 — Ir ao Ferreiro e Oficina: o que é oferecido

- **Dado** `availableActions` do host contém `visitBlacksmith` ou `artificerWorkshop`, **então** a região "A vez" mostra "Ir ao Ferreiro" (logo antes de "Ir ao Mercado") ou "Oficina do Artífice", na ordem de `availableActions`. Sem a ação, não há botão.
- **Quando** o jogador clica um deles, **então** abre, abaixo da região "A vez", a seção "Ferreiro" ou "Oficina do Artífice" (os dois botões ficam desabilitados enquanto ela está aberta), montada de `player.blacksmith.blacksmith` ou `player.blacksmith.workshop`, com "Ouro na bolsa {gold}" e o aviso "Gasta todos os pontos de ação restantes ({actionPoints})." (ferreiro) ou "Gasta 1 ponto de ação." (Oficina). Depois, os grupos:
  - "Equipamentos": um item por entrada de `equipment`, na ordem recebida, com o título "{nome}{sufixo do REQ-79} — {Em uso: {rótulo do slot} | Inventário, slot {inventorySlotIndex + 1}}"; dentro dele:
    - com `repair`: "Consertar — {repair.gold} de ouro" e o botão "Consertar {nome}" → `{ operation: "repair", target }`;
    - com `refineSteps` não vazia: "Refinar para +{targetLevel} — {materiais}, {gold} de ouro, {teste}" e o botão "Refinar {nome}" → `{ operation: "refine", target }`, descrita "Refinar {nome} para +{targetLevel}". O passo exibido é `refineSteps[k]`, k = refinos desse alvo já na lista (D-63 item 2); com k ≥ `refineSteps.length`, o botão fica desabilitado e o texto some. {teste}: `threshold` 0 → "sem teste"; senão "D20 + {d20Bonus} ≥ {threshold}" (sem "+ 0"), e com `breaksOnFailure` "; quebra se falhar";
    - por entrada de `enchantOptions` (só no ferreiro): "{encantamento} — {materiais}, {gold} de ouro, {teste}" (de `blacksmith.enchantments`), mais "; requer refino +{requiresRefinement}" quando > 0 e "; encantamento extra" quando `extra`, e o botão "Encantar {nome} com {encantamento}" → `{ operation: "enchant", target, enchantmentId }` (com `extra: true` quando `extra`). Com `replaceRequired`, antes do botão há a seleção "Substituir" com os encantamentos do estado ("{n + 1}: {nome}"), e o envio leva `replaceIndex`. O frontend não confere se o refino da lista alcança o requisito (o backend recusa com `enchantSlotUnavailable`).
  - "Receitas": por entrada de `recipes`, "{receita}: cria {equipamento} — {materiais}, {gold} de ouro" (+ ", consumida") e o botão "Criar {equipamento}" → `{ operation: "craft", inventorySlotIndex }`. Com `canCraft` `false`, acrescenta " (faltam materiais ou ouro)"; o botão continua. Lista vazia: "Nenhuma receita no inventário.".
  - Descrição de cada operação na lista: o texto do botão (refino: com o nível).
- **Dado** a vista do local `null` com a ação disponível (fora do contrato), **então** a seção mostra "Servidor indisponível. Tente novamente." sem grupos.

### REQ-81 — Ir ao Ferreiro e Oficina: lote, confirmação e resultado

- **Dado** a lista "Operações" da seção (começa com "Nenhuma operação."), **então** vale o REQ-52 para itens, "Remover", "Subir", "Descer", "Cancelar" e "Confirmar" desabilitado com a lista vazia; o rótulo é "Confirmar (todos os pontos de ação)" no ferreiro e "Confirmar (1 ponto de ação)" na Oficina; até 50 itens (com 50, os botões de acrescentar ficam desabilitados). "Total previsto: {n} de ouro", soma dos preços exibidos (só exibição; o cobrado vem do resultado). Mover ou remover itens recalcula o nível e o preço de cada refino pela posição (D-63 item 2).
- **Quando** confirma, **então** envia `{ "type": "visitBlacksmith" | "artificerWorkshop", "operations": [...] }` na ordem da lista; enquanto o pedido está em curso, os botões da seção e os de ação ficam desabilitados.
- **Dado** o `200`, **então** a seção fecha, a tela mostra o `Party` devolvido, a área de status mostra "Ferreiro: {n} operações, {actionPointsSpent} pontos de ação gastos." (ou "Oficina do Artífice: …"; singular "1 operação", "1 ponto de ação gasto") e, abaixo, a lista "Resultado do ferreiro" de `lastBlacksmithVisit.results`, um item por operação, na ordem ({rolagem}: `roll` `null` → vazio; senão ", D20 {roll} + {d20Bonus} contra {threshold}", sem "+ 0"):
  - `skipped` → "{descrição}: não feito (a operação anterior falhou).";
  - `repair` → "Consertou {nome} por {−gold} de ouro (Reparado ×{repairMarks}).";
  - `refine` → "Refinou {nome} para +{targetLevel} por {−gold} de ouro{rolagem}." ou "Falhou ao refinar {nome} para +{targetLevel}: {−gold} de ouro perdidos{rolagem}." e, com `broke`, " {nome} quebrou.";
  - `enchant` → "Encantou {nome} com {encantamento} por {−gold} de ouro{rolagem}." (com `replaced`, " Substituiu {nome do substituído}.") ou "Falhou ao encantar {nome} com {encantamento}: {−gold} de ouro perdidos{rolagem}.";
  - `craft` → "Criou {equipamento} por {−gold} de ouro; foi para {destino}." ({destino} do `destination`: `inventory` "o inventário", `mountInventory` "o inventário extra"; resultado sem `destination` lê `inventory`; REQ-88).
  - `lastBlacksmithVisit` `null` num `200` (fora do contrato) deixa a lista ausente.
- **Dado** `409` `ACTION_NOT_ALLOWED` com `operationIndex`, **então** vale o REQ-52 (lista mantida, item `operationIndex + 1` marcado "Recusada", `message` + texto do motivo; {nome} = carta de `details.cardId`, senão a da operação): `equipmentNotFound` → "Esse equipamento não está mais lá."; `notBroken` → "{nome} não está quebrado."; `equipmentBroken` → "{nome} está quebrado: conserte antes."; `notRefinable` → "{nome} não pode ser refinado."; `refinementMaterialsMissing` → "{nome} não tem materiais de refino definidos."; `refineLevelMax` → "{nome} já está no refino máximo."; `refineLevelTooHigh` → "A Oficina não refina acima desse nível."; `enchantNotAvailable` → "A Oficina não encanta."; `enchantmentNotOffered` → "Este ferreiro não oferece esse encantamento."; `notEnchantable` → "{nome} não pode ser encantado."; `enchantSlotUnavailable` → "{nome} não tem slot para esse encantamento."; `replaceIndexRequired` → "Escolha o encantamento a substituir."; `replaceIndexInvalid` → "O encantamento a substituir não existe."; `recipeMissing` → "{nome} não é uma receita."; `materialsMissing` → "Faltam materiais."; `notEnoughGold` → "Não há ouro suficiente na bolsa."; `inventoryFull` → "Não há espaço no inventário."; `notInInventory` → texto do REQ-52; outro motivo → só a `message`. Sem `operationIndex` (`artificerInactive`, `zoneActionUnavailable`, `noActionPoints`, `choicePending`, `combatInProgress`), a `message` aparece na área de status, sem marcar item. Outro erro §1.4 ou falha de rede/validação: como no REQ-52.

### Montarias e Estábulo (FEAT-18)

Base: CONTRATO v0.90 (`acordado`), seção FEAT-18; README 3.4, 6.5, 6.6, 12.2, 24, 26 e Apêndice A (linha "Montaria"); Apêndice B U1 e U2; ROADMAP v0.83. Preços, destinos (inventário, pasta ou montaria), rotas do Movimentar, se a montaria pode ser vendida e as origens de efeitos e habilidades chegam prontos do backend (D-64); o frontend só exibe e envia.

### REQ-82 — Valores da montaria e doação no laboratório

Alinha os REQ-06 e REQ-46.

- **Dado** o `/lab`, **então** as 7 chaves da FEAT-18 aparecem depois das da FEAT-17, com rótulos pt-BR (texto fixado na T-81, como na D-49) no formato do REQ-06; `outOfRange` e `notInteger` usam os textos do REQ-06.
- **Dado** a seção "Doação" com "Carta", **então** a seleção "Carta" também lista as cartas `mount` da coleção ("{nome} · montaria"). **Dado** `409` `LAB_GRANT_NO_SPACE` com `mountAlreadyOwned`, **então** mostra a `message` e "Já tem montaria.".

### REQ-83 — Montaria no catálogo e no editor

Alinha os REQ-04, REQ-08, REQ-12, REQ-21, REQ-22 e REQ-72. Regras comuns do editor valem; o formulário não confere combinações (o backend confere, D-38).

- **Dado** uma carta `mount` no catálogo, **então** no lugar da categoria aparece "Montaria" (README 26: montaria não tem categoria), seguido de "{rótulo da raridade}", "Tipos: {rótulos de `mountTypes`, na ordem recebida, separados por vírgula}", "Criatura: {creature}", os efeitos (REQ-53) e as habilidades (REQ-60). O filtro de tipo do catálogo ganha "Montaria".
- **Dado** uma carta `zone` com `market.mounts` não vazio, **então** o bloco "Mercado" (REQ-72) ganha a lista "Estábulo" com o nome de cada montaria, na ordem recebida; com `mounts` vazio, nada.
- **Dado** o editor, **então** "Nova carta" oferece o tipo "Montaria"; o formulário tem "Raridade", "Tipos" (caixas de marcar dos tipos de inimigo, rótulos §2), "Criatura" (texto), "Efeitos" (REQ-55) e "Habilidades" (REQ-60). No formulário de zona, o bloco "Mercado" ganha a lista "Estábulo" (regras de lista do REQ-21; cada item "Montaria {n}", id em texto). Os erros `CONTENT_INVALID` chegam pelo caminho (`mountTypes`, `creature`, `market.mounts`, `market.mounts.0`); `CONTENT_REFERENCED` ao excluir mostra a `message` recebida.

### REQ-84 — Montaria na tela do grupo

Alinha os REQ-42, REQ-44 e REQ-79.

- **Dado** a seção de cada membro (do host: os modais do REQ-146, com as pastas em bolsos do REQ-310), **então**, depois de "Inventário" (REQ-44), há o título "Montaria: {nome}" (com `mount` `null`: "Sem montaria.", sem as listas); com montaria, a lista "Inventário extra ({mount.inventory.length} de {mount.inventoryCapacity} slots)", um item "{quantity}× {nome}{sufixo do REQ-79}" por slot, na ordem recebida, ou "Inventário extra vazio."; e a lista "Pasta extra (capacidade {mount.tcgFolderCapacity})", "{copies}× {nome}" por entrada, ou "Pasta extra vazia.". Os slots da montaria não têm "Equipar" nem "Abrir" (o contrato manda transferir antes).
- **Dado** a seção "Ajustar deck" (REQ-42) com montaria, **então** as linhas incluem as cartas de `mount.tcgFolder` (mesma ordem, sem repetir) e cada linha ganha "Na pasta extra: {copies}" depois de "Na pasta". Sem montaria, a seção não muda.

### REQ-85 — Transferir entre o inventário e a montaria (Preparar)

- **Dado** `availableActions` do host contém `prepare` e o host tem montaria, **então** cada slot do "Inventário" e cada entrada da "Pasta de TCG" ganha o botão "Levar {nome} para a montaria", e cada slot do "Inventário extra" e entrada da "Pasta extra" ganha "Trazer {nome} da montaria"; com `quantity`/`copies` > 1, antes do botão há o campo "Quantidade de {nome}" (começa no total do slot). Sem `prepare` ou sem montaria, não há esses controles.
- **Quando** o jogador clica, **então** envia `{ "type": "prepare", "operation": "transferMount", "direction": "toMount" | "fromMount", "space": "inventory" | "tcgFolder", "cardId", "quantity" }`; num slot com `equipmentState` envia também `inventorySlotIndex` (índice no espaço de origem) e `quantity: 1`, sem campo. Campo vazio ou que não é inteiro ≥ 1: nada é enviado e o campo mostra "Use um número inteiro a partir de 1.". Envio, bloqueio e 0 PA como no REQ-45.
- **Dado** o `200`, **então** a tela mostra o `Party` devolvido e a área de status mostra "Levou {quantity}× {nome} para a montaria." ou "Trouxe {quantity}× {nome} da montaria.".
- **Dado** `409` `ACTION_NOT_ALLOWED`, **então** nada muda e a área de status mostra a `message` seguida de: `noMount` → "Você não tem montaria."; `notOwned` → "Não há essas cópias de {nome} ali."; `inventoryFull` → "Não há espaço no inventário extra." (`toMount`) ou "Não há espaço no inventário." (`fromMount`); `tcgFolderFull` → "Não há espaço na pasta extra." ou "Não há espaço na pasta de TCG."; outro motivo → só a `message`. Outro erro §1.4 ou falha de rede/validação: REQ-35.

### REQ-86 — Movimentar com montaria

Alinha os REQ-35 e REQ-37.

- **Dado** uma zona escolhida que está em `moveTargets` do host, com `move` disponível, **então** a seção "Zona escolhida" mostra, pela entrada da zona em `moveRoutes`: com `direct: true`, "Movimentar para {title}" (envia `{ type: "move", zoneId }`, sem `viaZoneId`, como hoje); e um botão "Movimentar para {title} passando por {título da zona do meio}" por zona de `via`, na ordem recebida (envia também `viaZoneId`). Sem entrada em `moveRoutes` (fora do contrato), só o botão simples.
- Enquanto um pedido está em curso, todos esses botões ficam desabilitados. `200` e erros: REQ-35 e REQ-37; com `409`, a `message` seguida de `noMount` → "Você não tem montaria."; `notConnected` e outro motivo → só a `message`.

### REQ-87 — Estábulo no Ir ao Mercado

Alinha os REQ-73 e REQ-74.

- **Dado** a seção "Mercado" com `market.stable` não `null`, **então** depois de "Serviços" há o grupo "Estábulo": por entrada de `stable.offers`, "{nome} — {price} de ouro" e "Comprar {nome}" → `{ operation: "buyMount", cardId }`, descrita "Comprar a montaria {nome}"; e, com `stable.currentMount`, "Sua montaria: {nome} — vende por {price} de ouro" e "Vender {nome}" → `{ operation: "sellMount" }`, descrita "Vender a montaria {nome}". Com `sellable: false`, o texto ganha " (esvazie o inventário extra e a pasta extra antes)" e o botão continua (o backend recusa). Com `stable` `null`, não há o grupo.
- **Dado** o lote, **então** o "Total previsto" (REQ-74) soma a compra em "a pagar" e a venda em "a receber". O frontend não impede comprar com montaria nem duas compras no lote (o backend responde `mountAlreadyOwned`).
- **Dado** o `200`, **então** "Resultado do mercado" mostra `buyMount` → "Comprou a montaria {nome} por {−gold} de ouro" e `sellMount` → "Vendeu a montaria {nome} por {gold} de ouro".
- **Dado** `409` com `operationIndex` (REQ-74), **então**: `mountNotOffered` → "Este Estábulo não vende {nome}."; `mountAlreadyOwned` → "Você já tem uma montaria: venda a atual antes."; `noMount` → "Você não tem montaria."; `mountNotEmpty` → "Esvazie o inventário extra e a pasta extra antes de vender a montaria.".

### REQ-88 — Destino pronto e descarte com montaria

Alinha os REQ-59 e REQ-73 a REQ-75.

- **Dado** qualquer destino recebido (`ReceiveSpace`), **então** o texto é: `inventory` "o inventário", `tcgFolder` "a pasta de TCG", `mountInventory` "o inventário extra", `mountTcgFolder` "a pasta extra" (nas "Cartas do booster", sem o artigo). Vale para a vitrine e o `buySingle` (REQ-73, REQ-74), as "Cartas do booster" (REQ-75) e o "1× {nome} para {destino}." da "Recompensa pendente".
- **Dado** um resultado `buyStock` ou `buyBooster` com alguma entrada `mountInventory` em `received`, **então** o texto do REQ-74 ganha " ({q} no inventário, {q} no inventário extra)" com as quantidades recebidas, só das entradas presentes; só com `inventory`, nada muda.
- **Dado** `lastRewardDelivery` com `disposition: "kept"` e `space` não `null`, **então** o texto passa a "{nome} foi para {destino}."; os demais casos não mudam. **Dado** `lastScavenge.delivery` `mountInventory`, **então** o status é "Você achou {nome}; foi para o inventário extra.".
- **Dada** uma "Recompensa pendente", **então** cada entrada de `discardOptions` (uma por carta e espaço) tem a seleção "Descartar {nome} ({Inventário | Pasta de TCG | Inventário extra | Pasta extra})", e "Manter" envia `discard` com `{ cardId, space, copies }` de cada seleção > 0.

### REQ-89 — Efeitos e habilidades da montaria

Alinha os REQ-54 e REQ-61.

- **Dado** `activatableEffects` com `source: "mount"`, **então** a origem aparece "Montaria · {nome}" e "Ativar" envia o `cardId` da montaria, como os demais.
- **Dada** uma opção de habilidade (Preparar ou combate) com `mountAbility: true`, **então** o nome vem da habilidade `abilityId` da carta de `host.player.mount.cardId` (sem a carta, o `abilityId`) e o envio leva `mountAbility: true` no lugar de `equipmentSlot`.
- **Dado** `409` `noMount` no Preparar, **então** a `message` seguida de "Você não tem montaria.". As origens `mount` e `mountAbility` em efeitos de combate e disparados são aceitas na leitura e exibidas como as demais.

### Conclusão da dimensão (FEAT-19)

Base: README 3.2, 12.1, 12.2, 18.3, 19.1 (item 10), 21.1, 28.1 ("Ir para nova dimensão", tabela "Mantém / Reinicia") e Apêndice A ("Pico por fonte": Chefe +15, conclusão +25); Apêndice B I3; ROADMAP v0.85. Coleções estendidas e reprint (README 27) ficam numa FEAT própria (decisão do autor, 2026-11-25). Se a ação aparece, quem cumpre o requisito, o resultado do combate, o prêmio, o Pico, a próxima dimensão e o save congelado chegam prontos do backend (D-65); o frontend só exibe e envia. Nomes de campos e eventos são os do contrato da FEAT-19 (a propor pela `/contrato FEAT-19`); os textos abaixo são os da tela.

### REQ-90 — Valores da conclusão no laboratório e doação de item de conclusão

Alinha os REQ-06 e REQ-46.

- **Dado** o `/lab`, **então** as chaves da FEAT-19 que o contrato trouxer (Pico de derrotar um Chefe e Pico de concluir a dimensão, Apêndice A) aparecem depois das da FEAT-18, com rótulos pt-BR (texto fixado na tarefa, como na D-49) no formato do REQ-06; `outOfRange` e `notInteger` usam os textos do REQ-06.
- **Dado** a seção "Doação" com "Carta", **então** a seleção também lista os itens de conclusão da coleção ("{nome} · item de conclusão"); a doação de um item de conclusão nunca responde falta de espaço (README 3.2) e o membro devolvido mostra o item na área do REQ-92.

### REQ-91 — Conclusão na Carta de Dimensão (catálogo e editor) e item de conclusão

Alinha os REQ-11, REQ-28 e REQ-31. Regras comuns do editor valem; o formulário não confere combinações (o backend confere, D-38).

- **Dado** uma carta `dimension` no catálogo, **então**, depois dos efeitos, aparece o bloco "Conclusão" com: "Zona de conclusão: {título}"; a lista "Requisito" com um item "{quantidade}× {nome do item de conclusão}" por entrada, na ordem recebida; "Prêmio máximo" com o que o contrato descrever (cartas como "{quantidade}× {nome}", ouro como "{n} de ouro"); e, só com chefe final, a seção "Chefe final" com o mesmo bloco de inimigo do REQ-13 e "Sem fuga" quando marcado (com rótulo, não só ícone).
- **Dado** um item de conclusão no catálogo, **então** a carta de item (REQ-11) mostra "Item de conclusão" depois da raridade.
- **Dado** o formulário de uma carta `dimension` no editor, **então** depois de "Decks de recompensas" há o bloco "Conclusão" com "Zona de conclusão" (título de zona), a lista "Requisito" (cada item com "Item de conclusão {n}" e "Quantidade {n}"), os campos do "Prêmio máximo" e a caixa "Tem chefe final", que mostra os campos de inimigo do evento de combate (D-45, sufixo " do chefe final") e a caixa "Sem fuga". Erros `CONTENT_INVALID` aparecem junto aos campos pelos caminhos do contrato; "Validar como dimensão" (REQ-25) mostra os problemas da conclusão na mesma lista.
- **Dado** o formulário de item, **então** há a caixa "Item de conclusão".

### REQ-92 — Itens de conclusão e requisito na tela do grupo

Alinha o REQ-30 e a área de missões (REQ-66).

- _Substituído pelo popover do REQ-301 (T-321)._ **Dado** a partida preparada, **então**, abaixo de "Cidade inicial", aparece a seção "Conclusão da dimensão" com "Zona de conclusão: {título}", a lista "Requisito" ("{quantidade}× {nome}") e, só com chefe final, "Chefe final: {nome}" (seguido de "· Sem fuga" quando marcado).
- **Dado** cada membro, **então** a seção dele ganha a lista "Itens de conclusão" (área própria, sem slot, ao lado das missões) com "{quantidade}× {nome}" por item, na ordem recebida; sem itens, "Nenhum item de conclusão.". Itens de conclusão não aparecem no inventário, na montaria nem nas listas de venda, descarte, cofre ou transferência (vêm fora delas no estado recebido).

### REQ-93 — Concluir dimensão

Alinha o REQ-34 (ações da vez).

- **Dado** a ação de conclusão em `availableActions` (só na zona de conclusão e só para quem cumpre sozinho o requisito, decidido pelo backend), **então** aparece o botão "Concluir dimensão" com o custo recebido ("1 PA"); sem a ação, o botão não existe (nenhuma explicação calculada na tela).
- **Dado** o clique, **então** o app envia a ação com o botão desabilitado e a área de status mostra "Concluindo a dimensão…".
- **Dada** a resposta de dimensão concluída (sem chefe final), **então** a tela mostra o painel "Dimensão concluída" (REQ-95).
- **Dada** a resposta com combate iniciado (com chefe final), **então** abre a tela de combate da FEAT-13 com o título "Chefe final · {nome}"; "Fugir" só aparece quando vier nas ações do combate (o backend tira com "Sem fuga").
- **Dado** `409` com um motivo do contrato, **então** a área de status mostra a `message`; erros de formato e falha de rede seguem o REQ-34.

### REQ-94 — Resultado do combate contra o chefe final

Alinha os REQ do resultado de combate (FEAT-13) e do nocaute (REQ-64).

- **Dada** vitória no combate do chefe final, **então** o resumo do combate é mostrado como os demais e, em seguida, o painel "Dimensão concluída" (REQ-95).
- **Dada** fuga, derrota ou limite de ciclos, **então** o resumo do combate é mostrado como os demais, seguido de "A dimensão não foi concluída. Você pode tentar de novo." e os itens de conclusão continuam na lista do REQ-92.

### REQ-95 — Dimensão concluída e passagem para a próxima

O REQ-319 (FEAT-48) acrescenta o tempo da partida a este painel.

- **Dado** o resumo de conclusão recebido (do POST ou de um GET depois, enquanto o contrato o mantiver), **então** aparece o painel (papel `dialog`, modal) "Dimensão concluída: {nome da dimensão concluída}" com: a lista "Prêmio máximo" ("{quantidade}× {nome} para {destino}" com os destinos do REQ-88; ouro como "+{n} de ouro"), "Pico +{n}" por membro (o total recebido, já somado pelo backend), "Itens de conclusão saíram do jogo." e o botão "Continuar"; o foco vai para "Continuar".
- **Dado** que a próxima dimensão já foi lançada, **então** o painel diz "Próxima dimensão: {nome}" e "Continuar" fecha o painel e mostra a partida da nova dimensão (REQ-30: "Dimensão", "Cidade inicial", "Ordem dos jogadores" novos), com a mão nova e as missões da dimensão anterior ausentes, tudo como recebido.
- **Dado** que a próxima dimensão não foi lançada, **então** o painel diz "O save ficou congelado até o lançamento da próxima dimensão." e "Continuar" leva a `/`, com a área de status de "Seus jogos" mostrando "Save congelado.".

### REQ-96 — Save congelado

Alinha os REQ-14 e REQ-16.

- **Dado** um save congelado na lista de "Seus jogos", **então** a situação mostra "Congelado · aguardando a próxima dimensão" e o botão "Continuar" não aparece ("Abandonar" continua).
- **Dado** `/grupo/:partyId` de um save congelado (o backend recusa a sessão com o código do contrato), **então** a área de status mostra a `message` e o link "Voltar ao início".
- **Dado** que a próxima dimensão foi lançada depois (no dev, pelo editor), **então** a lista mostra o save como "Pausado" e "Continuar" abre a nova dimensão, conforme o estado recebido.

### Coleções estendidas e reprint (FEAT-33)

Base: README §§24.3, 24.4 e 27; ROADMAP v0.88; CONTRATO v1.01 (proposto). Aprovada pelo autor em 2026-11-26.

#### REQ-97 — Configurar a vigência

- **Dado** uma Carta de Dimensão em edição e coleções lançadas anteriormente, **quando** o autor salva as listas “Coleções estendidas” e “Reprints”, **então** o editor recupera as listas ao reabrir a carta e o catálogo exibe a configuração publicada.
- **Dado** conteúdo legado ou uma referência inválida, **quando** o editor carrega a carta legada ou recebe o erro da API, **então** exibe as duas listas vazias no primeiro caso e o erro no campo correspondente no segundo.

#### REQ-98 — Comprar boosters vigentes

- **Dado** um mercado com boosters da coleção própria, de uma estendida e de uma reimpressa, **quando** o jogador abre “Ir ao Mercado” e confirma o lote, **então** vê todas as ofertas e preços da API, envia os IDs selecionados em `buyBooster` e vê o resultado retornado.
- **Dado** que um booster selecionado saiu da oferta, **quando** o backend rejeita o lote, **então** a tela identifica a operação que falhou e o estado permanece igual, inclusive PA, ouro, cartas e vitrine.

#### REQ-99 — Comprar singles vigentes

- **Dado** um mercado com singles e uma oferta de coleção estendida ou reimpressa, **quando** o jogador confirma a compra, **então** a tela envia `buySingle` pelo slot exibido e mostra a carta e o destino retornados no resultado.
- **Dado** um conjunto vigente com várias coleções, **quando** o backend forma ou renova o pool, **então** considera cada ID elegível uma vez e aplica as regras atuais de estoque, escassez e reposição. O sorteio pode deixar uma coleção sem representação.

#### REQ-100 — Abrir booster e usar cartas antigas

- **Dado** que o jogador possui um booster reimpresso ou fora de vigência e tem espaço, **quando** usa “Preparar” ou “Usar cofre” para abri-lo, **então** recebe as cartas originais de `boosterCollectionId`, com a mesma raridade, e a tela mostra os destinos retornados. Cartas antigas adquiridas continuam utilizáveis.

#### REQ-101 — Atualizar a oferta na mudança de dimensão

- **Dado** uma transição em que termina uma extensão e volta outra coleção por reprint, **quando** o jogador acessa o mercado da dimensão de destino, **então** a oferta e o conjunto elegível de singles seguem a vigência do destino. Zonas, eventos, inimigos e deck de recompensas seguem a coleção própria da dimensão.

### Ajudantes de IA (FEAT-20)

#### REQ-102 — Criar grupo com ajudantes
- **Dado** Novo jogo, **quando** o host escolhe a quantidade de ajudantes, **então** o total respeita os limites vigentes (0 a 5 ajudantes na configuração padrão), e a quantidade segue na criação. Uma recusa preserva os dados e aparece no campo. A composição é definida na criação.

#### REQ-103 — Exibir membros e ordem
- **Dado** um grupo com ajudantes, **quando** a campanha abre ou é retomada, **então** a tela identifica o host humano, os ajudantes e o membro da vez na ordem devolvida pela API. A ordem fica fixa na dimensão e é substituída na transição.

#### REQ-104 — Acompanhar o avanço automático
- **Dado** que uma IA joga primeiro ou recebe a vez após uma ação humana, **quando** o backend processa as vezes automáticas, **então** a tela bloqueia o envio durante a operação, aplica o estado recebido e libera ações apenas na vez humana. Se houver transição ou congelamento, mostra o estado correspondente. Com um humano, todos os relógios ficam desligados.

#### REQ-105 — Retomar o save e preservar o solo
- **Dado** um save solo legado ou um grupo com ajudantes, **quando** o host continua, **então** a tela apresenta composição e progresso persistidos, com os sorteios já gravados. O solo conserva o fluxo existente.

#### REQ-106 — Configurar prioridades no laboratório
- **Dada** a configuração da IA no laboratório, **quando** o autor consulta, altera ou restaura as prioridades, **então** a tela usa os valores e as validações do contrato. A ordem inicial é evitar nocaute, avançar a conclusão da dimensão, fazer missões, ganhar Pico e ganhar ouro.
- **Dada** a tolerância das prioridades (README B.30 a, CONTRATO FEAT-45), **quando** o autor abre o quadro "Prioridades dos ajudantes", **então** abaixo da ordem há o campo numérico "Tolerância entre prioridades (%)" (`aiPriorityTolerancePercent`), com valor, padrão e limites vindos do backend, o botão "Sobre" (REQ-162) e a nota de que vale para campanhas novas. Salvar, erros por campo (`notInteger`, `outOfRange`) e "Restaurar padrões" seguem o REQ-06; a alteração e o erro marcam a aba "Comportamento" (REQ-161). O frontend não compara notas nem aplica a tolerância.

### Acompanhar as vezes dos ajudantes (FEAT-21)

#### REQ-107 — Acontecimentos em ordem

**T-404 e T-405 (D-205):** a tela continua na partida, com o mapa. São passos o início da vez, cada zona do percurso e os avisos de evento, combate, negociação entre os outros, mercado, ferreiro e Recuperar. As demais transições não ocupam tempo. O que envolve o próprio jogador não gera aviso.

**Dado** um avanço automático no início, na retomada ou após uma ação humana, **quando** chegar a resposta HTTP, **então** a tela apresenta movimento, evento aleatório e combate na ordem recebida, identificando o ajudante e exibindo cada transição de combate uma vez. Com lote vazio, a tela mostra diretamente o estado confirmado.

#### REQ-108 — Ações durante a apresentação

**T-404 (D-205):** consultar continua permitido durante a vez dos outros. "Pular" e "Velocidade" (normal ou o dobro) só existem com um único humano no grupo.

**Dado** um avanço em curso ou uma sequência em apresentação, **quando** o humano tentar iniciar uma ação da vez, **então** a interface não envia a intenção. Ao concluir ou pular a sequência, a tela mostra o estado confirmado mais recente e oferece as ações permitidas somente se a sessão estiver ativa e na vez humana.

#### REQ-109 — Recuperação e reenvio

**Dado** um avanço interrompido, **quando** o reenvio da ação ou a retomada da sessão devolver o lote recuperado, **então** a tela apresenta apenas os acontecimentos ainda não consumidos na sessão da interface. Se uma jogada posterior já tiver superado a revisão do recibo, a tela preserva o estado atual e descarta o lote antigo.

### Recrutar ajudantes e combate em grupo (FEAT-22)

Base: README §§3.2, 11.3, 19.1, 19.5, 20.2, 21.1 e II.7, D-68 e CONTRATO FEAT-22.

#### REQ-110 — Recrutamento antes do primeiro ciclo
- **Dado** um combate de evento, missão ou chefe final com candidatos elegíveis na mesma zona, **quando** o iniciador convida e confirma o começo, **então** a tela mostra o elenco aceito, as recusas e o custo aplicável apenas ao iniciador. A janela fecha antes do primeiro ciclo e a interface não oferece entradas tardias. Sem candidatos, o fluxo solo segue diretamente.

#### REQ-111 — Decisão humana na vez da IA
- **Dado** um convite de IA ou outra decisão de combate atribuída ao humano durante uma vez automática, **quando** o humano responde, **então** a tela envia a decisão autorizada e acompanha a retomada da mesma vez de exploração. Recarregar recupera a decisão persistida. O humano também pode agir como combatente ou destinatário de recompensa quando for o dono da decisão.

#### REQ-112 — Combate e resultado por participante
- **Dado** um elenco confirmado, **quando** começar um ciclo, ocorrer fuga, nocaute, ressurreição ou terminar o combate, **então** a tela apresenta ordem, ator, alvos, alterações de estado e resultado coletivo e individual informados pela API. A interface distingue quem fugiu, quem foi revivido e quem ainda está caído no desfecho. Negociação fica indisponível durante o combate.

#### REQ-113 — Recompensas, missão e chefe final
- **Dado** um combate em grupo encerrado, **quando** o servidor registrar progresso, penalidades ou recompensas, **então** a tela mostra o desfecho e seus destinatários, inclusive as escolhas individuais no rodízio, sem recalcular valores. Exibe o progresso do dono da missão na vitória mesmo se ele fugiu ou caiu. No chefe final, apresenta também a conclusão e seu destino conforme a API.

#### REQ-114 — Reenvio, recarga e compatibilidade
- **Dado** um combate pausado, uma resposta perdida ou um recibo antigo, **quando** a interface recuperar a sessão ou a ação, **então** apresenta a decisão atual com os dados persistidos, consome cada transição uma vez e preserva o estado de revisão superior. Saves solo legados continuam com o fluxo já validado.

### Acabamento visual da campanha solo (FEAT-30)

Base: ROADMAP v1.10 §3, README §§II.4–II.5, FEAT-02 e CONTRATO v1.21 (FEAT-05 e FEAT-19). Escopo: campanha de um personagem no navegador de PC, com tratamento PSX 2D, artes e ícones do autor e animações simples. Aplicam-se as regras e o contrato existentes. A revisão dos fluxos com ajudantes de IA pertence ao Momento 2; o executável Tauri está adiado (D-72).

#### REQ-115 — Criar e retomar

**Dado** o menu em 1280×720 ou 2560×1440, **quando** o jogador cria um save com um personagem, encerra a sessão e continua pelo menu, **então** seleção de classe, confirmação e lista de saves são legíveis e operáveis sem rolagem horizontal, e a sessão retomada mostra o progresso persistido.

#### REQ-116 — Explorar e agir

**Dado** um save solo em exploração, **quando** o jogador consulta o mapa, seleciona uma zona, move-se, encerra a vez ou abre um painel de ação, **então** zona atual, zona selecionada, travessias e destinos disponíveis são distinguíveis. Pontos de ação, rodada e ações disponíveis ficam identificáveis. Mão, inventário e painéis de zona mantêm controles e resultados acessíveis por teclado, com foco visível.

#### REQ-117 — Encontro, combate e recompensa

**Dado** um encontro, combate ou escolha de recompensa, **quando** o jogador abre o painel, envia uma ação e recebe o resultado, **então** o painel identifica fase, alvos, escolhas e desfecho, com apresentação distinta para carregamento, sucesso e recusa. Uma recusa mantém visível o último estado confirmado e permite retomar a interação conforme o fluxo existente.

#### REQ-118 — Identidade visual e movimento

**Dado** o tratamento visual de cartas, termos e ações solo, **quando** o jogador consulta uma carta ou termo, muda de painel, abre um booster ou recebe o resultado de forja, **então** as cartas mostram categoria por ícone, imagem e rótulo com os recursos aprovados, e o conteúdo permanece legível na ausência de arte. Os termos têm destaque e explicação por ponteiro e foco. As animações respeitam a preferência de movimento reduzido e preservam o acesso a controles e resultados.

#### REQ-119 — Concluir a dimensão

**Dado** um save solo novo, criado no navegador com API real e MSW desligado, **quando** o jogador cumpre os requisitos publicados, chega à zona de conclusão e vence o chefe final, se houver, **então** a interface mostra o resultado e o prêmio reportados pela API. Com sucessora publicada, a sessão passa à próxima dimensão. Ao fim do conteúdo publicado, a sessão termina e o save aparece como congelado. Após recarga, tela, lista de saves e consulta à API refletem o mesmo desfecho.

### Negociação (FEAT-23)

Base: README §23, CONTRATO v1.24 e ROADMAP v1.14. Campanha com um humano e ajudantes de IA. Reutiliza a rota de ações, os recibos das FEATs 20 e 21 e a retomada de escolhas da FEAT-22.

#### REQ-120 — Disponibilidade e composição da oferta

- **Dado** que o humano está na vez e a projeção oferece `negotiate` com destinatários elegíveis, **quando** abrir **Negociar** nas ações de zona, **então** pode escolher uma IA e montar os dois lados da oferta, inclusive com 0 PA.
- **Dado** combate, escolha pendente, vez da IA, zona proibitiva ou ausência de alvo elegível, **quando** a projeção for exibida, **então** a ação fica indisponível.

#### REQ-121 — Bens, quantidades e confirmação

- **Dado** um destinatário selecionado, **quando** o humano montar e revisar **Você oferece** e **Você pede**, **então** vê os bens negociáveis projetados com origem, quantidade máxima e estado de cada equipamento indexado, inclusive o padrão.
- **Dada** a confirmação, **quando** houver ao menos uma transferência, quantidades inteiras válidas e uma entrada por origem, **então** o frontend envia o lote bilateral com a revisão consultada. A edição usa os máximos projetados e a API decide posse e capacidade final.

#### REQ-122 — Resultado da oferta do humano

- **Dada** uma oferta enviada, **quando** a IA aceitar ou recusar, **então** a tela apresenta o `tradeResult` do próprio recibo, atualiza os bens conforme a projeção recebida e preserva os PA.
- **Dada** uma recusa HTTP, **quando** for `staleTradeRevision`, **então** o frontend atualiza as opções e exige nova conferência antes de reenviar. **Quando** for `tradeOfferUnavailable`, **então** apresenta o membro afetado e a causa.

#### REQ-123 — Oferta da IA ao humano e retomada

- **Dada** uma oferta pendente da IA, **quando** ela chegar por ação, consulta do save ou abertura de sessão, **então** a área de decisão mostra participantes e lotes, sem contagem regressiva, com **Aceitar** e **Recusar** como únicas ações de jogo.
- **Dada** a resposta do humano, **quando** for bem-sucedida, **então** a tela associa o resultado à oferta resolvida e acompanha a retomada do ator e da rodada gravados, apresentando a próxima escolha quando houver. **Quando** a revalidação do aceite falhar, **então** a oferta continua disponível com o motivo da recusa HTTP.

#### REQ-124 — Histórico e recuperação

- **Dado** um lote automático, **quando** ele contiver `tradeOpened` e `tradeResolved`, **então** a apresentação respeita a ordem e atribui os acontecimentos ao dono da vez, inclusive quando o humano responde.
- **Dado** um reenvio com a chave e o corpo originais, **quando** a API recuperar o recibo, **então** a apresentação deduplica acontecimentos e resultados e preserva a escolha atual. Saves e recibos legados continuam legíveis quando omitem os campos de negociação.

### Métricas da IA no laboratório (FEAT-24)

Base: README II.6, II.7 e Apêndice B (L4), CONTRATO v1.29 (FEAT-24) e ROADMAP v1.19. Só no `/lab` (D-07). O backend roda as simulações e calcula métricas, médias, arredondamentos e se cada meta foi atingida; a tela só envia o pedido e mostra o relatório como vem.

#### REQ-125 — Valores da simulação e metas no laboratório

Alinha o REQ-06.

- **Dado** o `/lab`, **então** as chaves `aiSimulationMaxRuns`, `aiSimulationMaxRounds`, `aiTargetMaxKnockoutsPer100Rounds` e `aiTargetMaxRoundsToComplete` aparecem depois das chaves de IA já existentes, com rótulos pt-BR (texto fixado na T-122, como na D-49) no formato do REQ-06; `outOfRange` e `notInteger` usam os textos do REQ-06; o reset volta aos padrões recebidos.

#### REQ-126 — Pedir uma simulação

- **Dado** o `/lab`, **então** a seção "Métricas da IA" mostra os campos "Dimensão" (Cartas de Dimensão publicadas do catálogo), "Ajudantes de IA", "Execuções" e "Semente", e o botão "Simular". Os campos numéricos mostram a faixa vinda de `values` (`maxPlayers`, `aiSimulationMaxRuns`) só como dica; o frontend não bloqueia valores fora dela.
- **Quando** "Simular" for acionado, **então** envia `POST /lab/ai-simulations` com os quatro campos, desabilita o botão e mostra "Simulando…" até a resposta.
- **Dado** `400 AI_SIMULATION_INVALID`, **então** mostra a `message` e, junto de cada campo citado em `details.fields`, o texto do motivo (`required`, `notInteger`, `outOfRange` com os textos do REQ-06; `notString`, `unknownKey` e `invalidBody` com texto fixado na T-122). **Dado** `404 CARD_NOT_FOUND`, `409 DIMENSION_INVALID` ou outro erro §1.4, **então** mostra a `message`. Falha de rede ou de validação usa o texto do REQ-01. Nenhum erro apaga o relatório anterior.

#### REQ-127 — Relatório da simulação

- **Dado** `200` com `AiSimulationReport`, **então** a seção mostra o pedido (dimensão, ajudantes, execuções, semente) e o limite de rodadas (`maxRounds`); o resumo com "Taxa de conclusão" (`completionRate` como porcentagem, sem recálculo além da multiplicação por 100), "Rodadas até concluir (média)" e "Nocautes por 100 rodadas"; e as duas metas com alvo, valor medido e "Atingida" ou "Não atingida" conforme `met`.
- **Dado** `meanRoundsToComplete: null` ou `value: null`, **então** mostra "Nenhuma execução concluída" no lugar do número.
- **Então** a tabela de execuções lista, em ordem de `index`, a semente, "Concluiu" (Sim/Não), rodadas, nocautes e nocautes por 100 rodadas, como vêm.
- **Dado** um novo relatório, **então** substitui o anterior. O relatório não é gravado (não aparece em grupos) e some ao sair do `/lab`.

### Revisão visual com ajudantes de IA (Momento 2)

Base: ROADMAP v1.22 §3 (Momento 2 e pausa obrigatória), README §§II.1, II.4, II.5, FEAT-30 (REQ-115 a REQ-119) e a "Direção visual para a revisão com ajudantes de IA" das tarefas da FEAT-30. Contrato sem mudança (CONTRATO v1.33): contadores, ordem, acontecimentos, participantes e relatórios já vêm prontos. Mesmo padrão da FEAT-30: 1280×720 e 2560×1440 sem rolagem horizontal, teclado com foco visível, carregamento, sucesso e recusa distintos, recusa preservando o último estado confirmado, arte ausente legível e movimento reduzido. Só aparência e composição: textos e comportamentos dos REQ-102 a REQ-127 se mantêm.

#### REQ-128 — Mesa da exploração e do encontro

**Dado** a tela do grupo em exploração, **então** o mapa ocupa o centro, a mesa do lado do jogador aparece em perspectiva com as cartas deitadas sobre a superfície e a mão fica em leque na borda inferior. **Dado** um evento ou combate, **então** o evento ou os inimigos ficam em destaque no centro e a mão continua na borda inferior. **Quando** o ponteiro ou o foco do teclado chega a uma carta da mão, **então** ela aumenta sem esconder os controles das ações. Junto ao deck de atributos e à pilha de descarte aparecem contadores discretos com `attributeDeckCount` e `attributeDiscardPileCount` como vêm, com nomes acessíveis "Deck: {n} cartas" e "Descarte: {n} cartas".

#### REQ-129 — Detalhe da carta

**Quando** o jogador clica com o botão direito em qualquer carta da mesa, da mão, do inventário ou de um painel, ou usa a tecla de menu de contexto (ou Shift+F10) com a carta em foco, **então** abre um modal sobre a mesa com a imagem ampliada e as informações que a carta já exibe (nome, categoria, textos prontos). O menu de contexto do navegador não aparece sobre cartas. Esc ou "Fechar" fecha o modal e devolve o foco à carta. Sem arte, o modal fica legível como no REQ-118.

#### REQ-130 — Inventário recolhido e lado do painel

**Dado** a exploração (fora de combate), **então** o inventário começa recolhido e o botão "Inventário" abre um painel lateral, à direita por padrão, com os controles atuais (REQ-44, REQ-45). **Dado** um combate, **então** o painel segue o fluxo atual do combate. **Quando** o jogador escolhe "Inventário à esquerda" ou "Inventário à direita" em "Configurações" (D-71), **então** o painel passa a abrir desse lado, e a escolha vale depois de recarregar e em outros saves no mesmo navegador.

#### REQ-131 — Criação do grupo com IA

**Dado** o novo jogo em 1280×720 ou 2560×1440, **quando** o jogador escolhe classe e quantidade de ajudantes (REQ-102) e confirma, **então** quantidade, limites e erros de campo ficam legíveis e operáveis por teclado, e a tela do grupo mostra membros e ordem (REQ-103) com o humano e cada ajudante distinguíveis por rótulo, não só por cor, e o membro da vez em destaque.

#### REQ-132 — Vezes dos ajudantes

**Revisto pela D-205:** saem a página "Vezes dos ajudantes" e "Passo {i} de {n}". O tambor diz quem joga, a moeda dele percorre o mapa e as ações somem até a vez do jogador. Com movimento reduzido, moeda e câmera mudam sem deslizar.

**Dado** um lote de acontecimentos (REQ-107 a REQ-109), **quando** a apresentação roda, **então** cada passo identifica o ajudante e o acontecimento sobre a mesa (movimento no mapa, evento, combate), o controle de pular fica visível e acessível por teclado, e as ações bloqueadas aparecem como indisponíveis. Com movimento reduzido, os passos trocam sem animação e mantêm a ordem. Ao fim, a mesa mostra o estado confirmado.

#### REQ-133 — Recrutamento e combate em grupo

**Dado** recrutamento, decisão humana na vez da IA, combate em grupo ou recompensas (REQ-110 a REQ-114), **então** convite, participantes, combatente da vez, alvos e resultado por participante são distinguíveis na mesa de combate, com os inimigos em destaque (REQ-128), e o progresso de missão ou dimensão aparece no desfecho. Carregamento, sucesso e recusa seguem o REQ-117.

#### REQ-134 — Negociação

**Dado** a composição, a revisão, o convite da IA ou o histórico (REQ-120 a REQ-124), **então** os dois lados da oferta ficam lado a lado, com bens e quantidades identificáveis por carta (com o detalhe do REQ-129), a confirmação é explícita e aceite, recusa e cancelamento têm apresentações distintas. Uma recusa mantém visíveis a oferta e o último estado confirmado.

#### REQ-135 — Métricas no laboratório

**Dado** a seção "Métricas da IA" do `/lab` (REQ-125 a REQ-127) em 1280×720 ou 2560×1440, **então** formulário, resumo, metas e tabela de execuções ficam legíveis sem rolagem horizontal da página (a tabela pode rolar dentro do próprio bloco), "Atingida" e "Não atingida" se distinguem por texto e ícone além da cor, e "Simulando…" e os erros aparecem na área de status sem deslocar o relatório anterior.

#### REQ-136 — Campanha com IA até a conclusão (navegador)

**Dado** um save novo com um humano e ao menos um ajudante, criado no navegador com API real e MSW desligado, **quando** o jogador percorre a campanha (vezes dos ajudantes, recrutamento, combate em grupo, negociação) até a conclusão da dimensão, **então** a interface mostra o resultado e o prêmio reportados pela API, com passagem à sucessora ou save congelado, e após recarga a tela, a lista de saves e a API refletem o mesmo desfecho (como no REQ-119).

### HUD da partida (ajustes do teste do autor na pausa)

Base: o teste do autor na pausa obrigatória (ROADMAP §3, item 3: "resolução de eventuais ajustes da versão com IA"), o protótipo de HUD de 2026-11-30 (só arranjo e estrutura; estilo, formas e cores seguem o guia visual) e a D-77. Valem o padrão da revisão visual (1280×720 e 2560×1440 sem rolagem horizontal, teclado com foco visível, movimento reduzido) e o REQ-117. "Jogador local" é o host (único humano até o Momento 3). O frontend continua sem regra: valores, ações disponíveis e composições vêm do backend.

#### REQ-137 — Camadas sobrepostas (modal, popover, tooltip)

**T-394 (D-204):** ao abrir ou fechar um modal grande, o fundo escurece ou clareia em 220 ms; com movimento reduzido, muda na hora.

**Dado** um modal, popover ou tooltip aberto, **então** ele é renderizado no `body` (por cima de toda a tela, não só da região que o abriu). **Modal:** papel `dialog`, `aria-modal`, título como nome acessível, fundo escurecido cobrindo a tela inteira, foco preso dentro, botão "Fechar"; Esc ou "Fechar" fecham e devolvem o foco a quem abriu. **Popover:** papel `dialog` sem `aria-modal`, ancorado ao elemento que o abriu sem cobri-lo e sem sair da janela; Esc, "Fechar" ou clique fora fecham e devolvem o foco. **Tooltip:** abre ao passar o mouse ou focar, ligado por `aria-describedby`, some ao sair ou com Esc (como o REQ-03). Com movimento reduzido, abrem e fecham sem animação.

#### REQ-138 — Detalhe da carta em tela inteira

Alinha o REQ-129. **Quando** o detalhe da carta abre, **então** é um modal do REQ-137: cobre a tela inteira (não só o mapa ou a mesa), mostra a carta ampliada com as mesmas informações e tem o botão "Fechar". O resto do REQ-129 não muda.

#### REQ-139 — Popover da zona

Alinha o REQ-34, o REQ-35 e o REQ-37. Alterado pelo REQ-307. **Quando** o jogador clica com o botão esquerdo (ou Enter/Espaço) numa zona do mapa, **então** ela fica marcada e abre um popover do REQ-137 ancorado nela, com o título "{title}", a arte, o tipo e o local da zona (REQ-307) e "Travessias com: {títulos}" (como no REQ-34). A seção "Zona escolhida" sai da tela. **Dado** a zona onde o host está, **então** o popover mostra como botões todas as ações de `availableActions` do host (universais, locais e contextuais, README 12.1), com o mesmo texto, pedido e estados de hoje; "Recuperar" é um só botão que pede a opção ("Comprar cartas", "Mão no deck", "Descarte no deck", README 12.5) antes de enviar. **Dado** outra zona, **então** o único botão possível é "Movimentar para {title}" (com a zona em `moveTargets` e `move` liberado); as ações de `zoneActions` ficam no detalhe da carta (REQ-307). "Encerrar a vez" não é ação de zona: fica no relógio (REQ-144). "Sem pontos de ação para Movimentar." (REQ-37) passa para o popover. Depois de uma ação, o popover mostra o `Party` devolvido; a zona continua marcada.

**Dado** o popover aberto ou uma zona marcada, **quando** o `Party` recebido traz outra dimensão (`dimension.dimensionCardId` diferente, por qualquer resposta), **então** o popover fecha e nenhuma zona do mapa novo começa marcada: atrás do painel "Dimensão concluída" (REQ-95) e depois de "Continuar" só aparece o mapa novo. Na mesma dimensão, a marcação e o popover continuam como acima.

#### REQ-140 — Câmera do mapa

Alinha o REQ-34. **Dado** o mapa, **então** ele fica numa região que ocupa o palco e tem câmera própria, com zoom de 50% a 200% (começa em 100%, passos de 10%) e o indicador "{n}%". **Quando** o jogador gira a roda do mouse sobre o mapa, **então** o zoom muda em torno do ponteiro, sem rolar a página. **Quando** arrasta com o botão esquerdo, **então** a câmera se move; um arrasto de mais de 5 px não conta como clique na zona. Há os botões "Aproximar", "Afastar" e "Centralizar em mim" (centraliza na zona do host); com o foco no mapa, "+" e "−" mudam o zoom e as setas movem a câmera. A câmera não muda com as respostas do backend; o zoom não passa dos limites.

#### REQ-141 — Estrutura do HUD

Alinha o REQ-16, o REQ-30, o REQ-36, o REQ-128 e o REQ-130. **Dado** a tela do grupo, **então**: o cabeçalho fica colado no topo e nas laterais da janela, sem margem, com, da esquerda para a direita, o avatar do jogador da vez (REQ-145), o nome do grupo, o relógio da vez (REQ-144), o nome da dimensão e os controles "Objetivos" e "Menu" (REQ-143 e REQ-301); logo abaixo, a faixa de status (REQ-142) e os botões de painel (REQ-146); o palco (mapa ou evento/combate) ocupa o resto da janela; os modificadores ficam fixos à esquerda (REQ-147) e os equipamentos fixos à direita (REQ-148); a mão do host fica fixa na borda inferior e o deck com os contadores (REQ-128) fica fixo no canto inferior esquerdo. Saem da tela: o cartão com o título e a lista "Membros", "Cidade inicial" e a conclusão da dimensão (redistribuídos entre Menu e Objetivos, REQ-143 e REQ-301), a lista "Ordem dos jogadores" (vai para o relógio) e as seções de cada membro (vão para a ficha do REQ-145). Os textos e controles dos REQ anteriores continuam disponíveis no novo lugar. A página não rola: só o palco (pela câmera) e os modais.

#### REQ-142 — Faixa de status

**Dado** o HUD, **então** a faixa mostra, do host, ouro, vida, pico e vigor, nesta ordem, cada um com ícone e o valor recebido (vida como "{health}/{maxHealth}"). **Quando** o ponteiro ou o foco chega a um item, **então** um tooltip (REQ-137) mostra o nome ("Ouro", "Vida", "Pico", "Vigor", como termo do jogo). O nome acessível é "{nome}: {valor}".

#### REQ-143 — Menu e Objetivos

**Quando** o jogador clica "Menu", **então** abre o modal "Menu" com "Dimensão: {name}", "Cidade inicial: {title}", a situação, "Salvo em {data e hora}" e "Encerrar sessão" (REQ-16, mesmos pedidos e textos). **Quando** aciona "Objetivos", **então** abre o popover do REQ-301; a zona de conclusão e o chefe só aparecem quando o passo de concluir chega (D-166).

#### REQ-144 — Relógio da vez

Alinha o REQ-36 e a D-74. **Dado** `turnOrder` e `turn`, **então** o relógio mostra "Rodada {round}" no centro e uma esteira de três linhas: o membro anterior, o membro da vez (com `aria-current` e o destaque da D-74) e o próximo, contados em `turnOrder` de forma circular (depois do último vem o primeiro, como uma lista sem fim); com um só membro, as três linhas são ele. O texto "Vez de {characterName}" e "{actionPoints} pontos de ação" (REQ-36) continuam no relógio. **Quando** a vez passa, **então** a esteira sobe uma linha por troca (o próximo vem de baixo); com movimento reduzido, troca sem animação. O botão "Encerrar a vez" (REQ-37, REQ-38) fica junto do relógio. **Quando** o jogador clica no nome de um membro na esteira, **então** abre a ficha desse membro (REQ-145).

#### REQ-145 — Ficha do jogador

**T-399 (D-204):** a ficha do ajudante é um modal grande, só de consulta: resumo no alto, equipamentos e modificadores à esquerda, e o resto rola à direita. As cartas aparecem com a arte e a quantidade. A ficha do próprio jogador não muda.

> **Alterado pelo REQ-362:** o avatar do host abre o resumo ("Resumo de {characterName}"); a ficha dele se abre pela lista do grupo. O avatar de outro membro continua abrindo a ficha.

**Dado** o avatar do jogador da vez no canto superior esquerdo, **então** é um botão com o nome acessível "Ficha de {characterName}". **Quando** clicado, **então** abre o modal "{characterName}" com tudo o que a seção do membro mostra hoje (REQ-30 e seguintes: classes e trava, vida, vida base, pico, vigor, ouro, modificadores, status, especializações e missões, zona atual, ponto de respawn, mão e inventário dos ajudantes), com os valores recebidos. Até o REQ-152, o avatar é o ícone da classe primária.

#### REQ-146 — Botões de painel

> **Alterado pela D-200:** "Pasta TCG" fica acima dos equipamentos, na linha dos controles do mapa. O inventário fica à vista, à direita, e o seu título abre o modal "Inventário".

Alinha o REQ-40 e o REQ-130. **Dado** o HUD, **então** abaixo do cabeçalho há, nesta ordem fixa, os botões "Inventário" e "Pasta TCG". **Quando** clicados, **então** abrem modais do REQ-137: "Inventário" com o conteúdo do REQ-309 (substitui o painel lateral do REQ-130); "Pasta TCG" com a build e a pasta de TCG (REQ-40 a REQ-42). A opção de lado do inventário sai de "Configurações" (D-71, D-77); sem outra opção, o botão "Configurações" sai do menu inicial e do "Menu" (D-77 item 18).

#### REQ-147 — Modificadores

**Dado** o HUD, **então** à esquerda aparecem os 7 `effectiveModifiers` do host, na ordem do glossário, cada um com ícone e valor recebido. **Quando** o ponteiro ou o foco chega a um modificador, **então** um popover (REQ-137) mostra o nome e a descrição do catálogo de termos (D-20) e "Valor final: {n}"; a composição do valor entra com o REQ-151.

#### REQ-148 — Equipamentos

**Substituído pelo REQ-207 (D-101).** **Dado** o HUD, **então** à direita aparecem os equipamentos em uso do host (`equipment` não nulos), na ordem das categorias do glossário; sem nenhum, "Nada equipado". **Quando** o ponteiro ou o foco chega a um equipamento, **então** um popover (REQ-137) mostra a carta completa (REQ-10); clique direito abre o detalhe (REQ-138).

#### REQ-149 — Cofre só dentro do cofre

**Dado** o HUD, **então** nenhum conteúdo do cofre aparece na tela. **Dado** que o host usou "Usar cofre" e o backend devolveu o cofre aberto, **então** o conteúdo e os controles do cofre (REQ-50 a REQ-52) aparecem num modal do REQ-137, com os mesmos textos e pedidos.

#### REQ-150 — Tooltip das ações

**Dado** qualquer botão de ação da partida (no popover da zona, na barra da vez ou num painel), **quando** o ponteiro ou o foco chega a ele, **então** um tooltip (REQ-137) descreve a ação em uma frase, com o texto do catálogo de termos (D-20, D-77). No popover da zona, quem mostra o tooltip é o "?" do botão, não o botão (REQ-307, D-172).

#### REQ-151 — Composição dos modificadores *(depende do contrato)*

Alinha o REQ-147. **Dado** a composição de cada modificador recebida do backend, **então** o popover mostra cada parcela com o rótulo e o valor recebidos, na ordem recebida, e "Valor final: {n}". O frontend não soma nem recalcula.

#### REQ-152 — Avatar escolhido numa galeria *(depende do contrato)*

Alinha o REQ-15 e o REQ-145. **Dado** "Novo jogo", **então** há o grupo "Avatar" com as imagens da galeria recebida (cada uma um botão de opção com nome acessível); a escolha vai no pedido de criação; sem escolha, o pedido vai sem `avatarId`; galeria vazia, sem o grupo. **Quando** o backend recusa com `unknownAvatar`, **então** o grupo mostra "Este avatar não está mais disponível.". **Dado** um membro com avatar, **então** a ficha e o cabeçalho mostram a imagem; sem imagem, o ícone da classe (REQ-145).

#### REQ-153 — Editor de conteúdo no laboratório

Só aparência e composição do `/lab/editor` (FEAT-31): textos, controles e comportamentos dos REQs do editor se mantêm. **Dado** o editor em 1280×720 ou 2560×1440, **então**: a página usa os tokens e superfícies do guia visual (sem controles nativos sem estilo); "Coleções", "Cartas" e "Classes" são regiões distintas, com a lista à esquerda e o formulário ou o detalhe do item escolhido à direita; as ações de cada região ficam numa barra própria, com espaço entre os botões e as destrutivas ("Excluir…") separadas e marcadas por cor e texto; cada rótulo fica acima ou ao lado do seu campo, alinhado em grade, com espaço entre campos; os filtros ("Tipo de carta", "Situação", "Buscar por nome") ficam numa barra compacta acima da lista; as contagens da coleção aparecem como resumo compacto (grade ou etiquetas), não listas longas; mensagens de erro e de servidor indisponível aparecem numa área de status com destaque, sem deslocar o formulário. Não há rolagem horizontal da página, o foco é visível e o teclado alcança tudo na ordem visual.

#### REQ-154 — Arte da carta pelo id

Alinha o REQ-118 e o REQ-129 (D-22, D-78). **Dado** uma carta recebida do backend com id `{coleção}.{slug}` e o arquivo `src/assets/cards/{coleção}/{slug}.webp` no build, **então** a carta mostra a imagem logo abaixo do nome, em proporção 2:3, como decorativa (`alt=""`; o nome já é o texto da carta), em todo lugar onde a carta completa aparece (mão, detalhe, painéis, catálogo do laboratório). **Dado** uma carta sem arquivo, **então** aparece a moldura neutra de arte pendente (D-22), sem ícone, e o resto da carta fica igual e legível. Nenhum pedido ao backend nem mudança de contrato.

### Imagens do conteúdo (FEAT-35)

As imagens são guardadas pelo backend e servidas pelo servidor de imagens (CONTRATO §3 FEAT-35). O frontend usa a `imageUrl`/`url` recebida como vem, nunca monta a URL e não confere tipo nem tamanho do arquivo (o backend confere e responde com a `message` pronta). Erros aparecem pela `message` na área de status da seção, sem lançar exceção (§1.4).

#### REQ-155 — Arte e avatar pela URL do backend

Alinha o REQ-152 e o REQ-154 (D-79). **Dado** uma carta recebida com `imageUrl`, **então** a carta mostra essa imagem no mesmo lugar e formato do REQ-154 (abaixo do nome, 2:3, `alt=""`), em todo lugar onde a carta completa aparece. **Dado** `imageUrl: null`, ou a imagem que não carrega, **então** aparece a arte padrão da carta (um "?" dourado, `src/ui/cards/default-card-art.webp`, arte do autor), no mesmo lugar e formato, sem nova tentativa se ela também falhar. **Dado** um avatar com `imageUrl` na galeria recebida, **então** a galeria do "Novo jogo", o cabeçalho e a ficha mostram essa imagem; com `imageUrl: null`, ou sem carregar, o ícone da classe (REQ-145), e na galeria o nome do avatar como texto do botão. Arquivos em `src/assets/cards/` e `src/assets/avatars/` deixam de ser lidos.

#### REQ-156 — Imagens no editor

**Dado** o editor (`/lab/editor`), **então** há a seção "Imagens" com a lista recebida de `GET /lab/content/assets`, na ordem recebida; cada imagem aparece como miniatura (`alt` = o `id`), o `id`, "{width}×{height} px" e "{KB} KB" (`bytes` ÷ 1024, arredondado para cima; formatação, não regra); com a lista vazia, "Nenhuma imagem ainda."; durante a consulta, "Carregando imagens…".
- **Dado** "Enviar imagem" (campo de arquivo que sugere `.png,.jpg,.jpeg,.webp`), **quando** o autor escolhe um arquivo, **então** o app o envia ao backend; com sucesso, a lista é consultada de novo e a área de status da seção mostra "Imagem enviada: {id}."; com `ASSET_INVALID` ou `ASSET_TOO_LARGE`, mostra a `message` e a lista não muda. Durante o envio, o campo fica desabilitado.
- **Dado** uma imagem da lista, **quando** o autor clica "Excluir imagem", **então** abre o diálogo (como o do REQ-19) "Excluir imagem?" com o texto "A imagem {id} será apagada do servidor. Não dá para desfazer." e "Excluir"/"Cancelar"; confirmado com sucesso, a lista é consultada de novo e o status mostra "Imagem excluída."; com `CONTENT_REFERENCED`, `CONTENT_IN_USE` ou `ASSET_NOT_FOUND`, mostra a `message` e a imagem continua.

#### REQ-157 — Arte no formulário de carta

Alinha o REQ-21 e o REQ-22. **Dado** o formulário de qualquer tipo de carta, **então** há o campo "Arte" com a opção "Sem arte" e uma opção por imagem da lista do REQ-156 (rótulo = `id`, com a miniatura da escolhida ao lado). Uma carta recebida mostra o `artAssetId` dela escolhido; uma carta nova começa em "Sem arte". **Quando** salva, **então** o pedido leva `artAssetId` (o `id` escolhido, ou `null`) e nunca `imageUrl`. **Dado** `CONTENT_INVALID` com path `artAssetId`, **então** o campo "Arte" mostra o texto recebido (D-38). A exibição da imagem escolhida segue o REQ-187.

#### REQ-158 — Avatares no editor

**Dado** o editor, **então** há a seção "Avatares" com a galeria recebida de `GET /lab/content/avatars`, na ordem recebida; cada avatar é um botão (`aria-pressed`) com a miniatura (`alt=""`) e "{name} · {id}"; um avatar sem imagem mostra "Sem imagem"; galeria vazia, "Nenhum avatar ainda.".
- **Dado** "Novo avatar" ou um avatar escolhido, **então** aparece o formulário com "Identificador", "Nome" e "Imagem" (seleção entre as imagens do REQ-156, com a miniatura da escolhida) e os botões "Criar avatar" (novo) ou "Salvar avatar" e "Excluir avatar" (existente). "Criar avatar"/"Salvar avatar" ficam desabilitados com algum dos três vazio (formato). O "Identificador" de um avatar existente pode ser mudado (o backend recusa se estiver em uso).
- **Quando** criado ou salvo com sucesso, **então** a galeria é consultada de novo, o avatar devolvido fica escolhido e o status mostra "Avatar criado." ou "Avatar salvo."; com `CONTENT_INVALID` ou `CONTENT_ID_TAKEN`, cada campo de `details.fields` mostra o texto recebido (D-38) e o que foi digitado continua; com `CONTENT_IN_USE` ou `AVATAR_NOT_FOUND`, o status mostra a `message`.
- **Dado** "Excluir avatar", **quando** clicado, **então** abre o diálogo "Excluir “{name}”?" com o texto "O avatar sai da galeria do novo jogo. Não dá para desfazer." e "Excluir"/"Cancelar"; confirmado com sucesso, a galeria é consultada de novo, o formulário fecha e o status mostra "Avatar excluído."; com erro, a `message`.

#### REQ-159 — Exportar e importar com imagens

Alinha o REQ-26 e o REQ-33. **Dado** "Exportar", **então** o arquivo baixado traz `formatVersion` e `assets` como recebidos (o schema não os descarta, D-40). **Dado** uma importação com sucesso, **então** as listas do editor, inclusive "Imagens", são consultadas de novo. **Dado** `413` `IMPORT_TOO_LARGE`, **então** a área de status mostra a `message` e nada muda; `CONTENT_INVALID` com path `assets.N` aparece na lista "Problemas" como os outros campos (D-47).

#### REQ-160 — Atalho para o laboratório na tela inicial

Alinha o REQ-05. **Dado** o app no build de dev, **então** a navegação "Campanha" da tela inicial tem, depois de "Novo jogo", o link "Laboratório", que abre `/lab`. **Dado** o build de release, **então** o link não existe e o `dist/` continua sem as marcas do laboratório (D-24). O controle de quem vê o link entra na FEAT-25 (D-07).

#### REQ-161 — Laboratório em abas

Alinha o REQ-05 a REQ-08, a doação e as métricas da IA. **Dado** `/lab`, **então** abaixo do título e do link "Editor de conteúdo" há uma lista de abas (`tablist`, nome "Seções do laboratório") com, nesta ordem: "Valores do jogo", "Comportamento", "IA", "Catálogo", "Doação" e "Componentes"; só o painel (`tabpanel`) da aba escolhida aparece.
- **Dado** a URL `/lab?aba={id}`, com `id` em `valores`, `comportamento`, `ia`, `catalogo`, `doacao`, `componentes`, **então** abre a aba correspondente; sem `aba` ou com valor desconhecido, abre "Valores do jogo". **Quando** o autor troca de aba, **então** a URL passa a ter o `aba` da nova (sem criar entrada nova no histórico).
- Teclado (padrão de abas): setas esquerda/direita movem entre as abas, Home/End vão à primeira/última; só a aba ativa entra na ordem de Tab.
- Conteúdo: "Valores do jogo" tem os campos numéricos do REQ-06 e seguintes (REQ-162); "Comportamento" tem "Deck de reserva", "Prioridades de habilidades dos inimigos", "Prioridades de alvo dos inimigos" (REQ-60) e "Prioridades dos ajudantes" (com a tolerância, REQ-106); "IA" tem os 4 valores da simulação (REQ-125) e a seção "Métricas da IA"; "Catálogo", "Doação" e "Componentes" têm as seções de mesmo nome, com o comportamento dos seus REQs.
- **Dado** uma aba de configuração ("Valores do jogo", "Comportamento", "IA") com algum valor alterado e não salvo, **então** a aba mostra o marcador "•" e o nome acessível ganha ", com alterações"; com erro de campo recebido (REQ-06) em algum campo dela, mostra "!" e ", com erros" (o erro vence o marcador de alteração).

#### REQ-162 — Valores do jogo em grupos, com busca e ajuda

Alinha o REQ-06 e seus alinhamentos (REQ-27, REQ-39, REQ-43, REQ-47, REQ-71, REQ-77, REQ-82, REQ-90): a ordem dos campos passa a ser a dos grupos da D-80, não mais a de chegada das FEATs; o comportamento de cada campo não muda.
- **Dado** a aba "Valores do jogo", **então** os campos aparecem em grupos com título (`group` com o nome do grupo), na ordem e com os membros da D-80. Um campo cujo valor não veio do backend não aparece; um grupo sem campos não aparece.
- **Dado** o campo "Buscar valor" no topo da aba, **quando** o autor digita, **então** só ficam visíveis os campos cujo rótulo contém o texto, sem diferenciar maiúsculas nem acentos; grupos sem campo visível somem; sem nenhum, aparece "Nenhum valor encontrado.". Os campos ocultos pela busca guardam o que foi digitado e continuam entrando no "Salvar".
- **Dado** um campo de configuração (desta aba e da "IA") ou um bloco da "Comportamento" (os quatro quadros e cada campo das prioridades dos inimigos), **então** ao lado do rótulo há um botão "?" com nome acessível "Sobre {rótulo}"; ao passar o mouse ou focar, abre o tooltip (REQ-137) com o texto da D-80: o que o valor é e onde ele impacta o jogo.

#### REQ-163 — Salvar e restaurar numa barra fixa

Alinha o REQ-06. **Dado** uma aba de configuração aberta, **então** "Salvar", "Restaurar padrões" e a área de status da configuração ficam numa barra fixa no rodapé da janela, sempre visível. Os botões seguem o REQ-06: um único `PATCH` com as chaves alteradas de todas as abas de configuração; "Restaurar padrões" restaura tudo. **Quando** o autor troca de aba, **então** as alterações não salvas das outras abas continuam (inclusive Deck de reserva e prioridades). Nas abas "Catálogo", "Doação" e "Componentes", a barra não aparece.

### Mesa de coleções no editor (FEAT-36)

Reestrutura a tela de coleções do editor (decisão do autor, 2026-12-02; D-81): a edição sai para páginas próprias e a tela vira uma mesa de cartas com um visualizador ao lado. As regras comuns do editor (REQ-18 a REQ-26) continuam valendo. Arranjo, zoom e larguras são preferências do autor neste navegador: não vão ao backend.

#### REQ-164 — Editor em abas e páginas de edição

Alinha o REQ-18 a REQ-26, REQ-31 a REQ-33 e REQ-156 a REQ-158: os textos, campos, diálogos e mensagens desses REQs não mudam, só onde aparecem.
- **Dado** `/lab/editor`, **então** abaixo do título e de "Voltar ao laboratório" há uma lista de abas (`tablist`, nome "Seções do editor"): "Coleções", "Imagens", "Avatares", com `?aba=colecoes|imagens|avatares` e o teclado do REQ-161; sem `aba` ou com valor desconhecido, abre "Coleções". As abas "Imagens" e "Avatares" têm as seções do REQ-156 e do REQ-158.
- **Dado** a aba "Coleções", **então** a coleção escolhida fica na URL (`?colecao={id}`); abrir a URL com uma coleção existente a escolhe; sem `colecao`, nenhuma vem escolhida (D-41).
- Páginas de edição, cada uma com o link "Voltar à coleção" (ou "Voltar às coleções" sem coleção), que volta a `/lab/editor?colecao={id}`:
  - `/lab/editor/colecoes/nova`: formulário "Nova coleção" do REQ-19; com sucesso, volta à mesa com a coleção nova escolhida e "Coleção criada.".
  - `/lab/editor/colecoes/:collectionId`: formulário "Editar coleção" do REQ-19, "Excluir coleção", "Validar como dimensão" (REQ-25), "Exportar" (REQ-26) e as classes (REQ-32). Salvar mostra "Coleção salva." na própria página; excluir com sucesso volta à mesa sem coleção e com "Coleção excluída.".
  - `/lab/editor/colecoes/:collectionId/cartas/nova`: escolha do tipo e formulário vazio (REQ-20, REQ-21), com a arte (REQ-157 e REQ-187). Salvar como rascunho ou publicar com sucesso volta à coleção selecionada (REQ-187), substituindo a entrada da carta nova no histórico.
  - `/lab/editor/colecoes/:collectionId/cartas/:cardId`: formulário da carta (REQ-21 a REQ-23, REQ-31, REQ-157). Salvar e publicar uma carta existente ficam na página, duplicar abre a página da cópia e excluir com sucesso volta à mesa com "Carta excluída.".
- **Dado** uma página de edição com id que o backend não encontra, **então** a área de status mostra a `message` recebida e o link de volta.
- **Dado** alterações não salvas numa página de edição, **quando** o autor sai por qualquer link ou rota, **então** vale o REQ-24.
- Detalhes fixados na T-156: "Nova carta" usa o id de rota `nova` na mesma rota da carta salva (ids de carta são `{coleção}.{slug}`, sem colisão), com navegação após salvar atualizada pelo REQ-187; "Cancelar" nos formulários de coleção volta à aba "Coleções" (com a guarda do REQ-24); os avisos "Coleção criada.", "Coleção excluída." e "Carta excluída." chegam pelo estado da navegação; trocar de aba descarta `colecao`; na página da coleção o formulário "Editar coleção" já vem aberto. Até a T-157, a aba "Coleções" mantém a lista, o painel de contagens (com o link "Editar coleção") e a lista de cartas com filtros; as classes ficam na página da coleção. Os e2e do REQ-153 que mediam o formulário de carta ao lado da lista passam a medir a página da carta.

#### REQ-165 — Barra e divisão da tela de coleções

- **Dado** a aba "Coleções", **então** no topo há uma barra (`toolbar`, nome "Ações da coleção") com, nesta ordem: o campo "Coleção", o botão "Filtros", "Importar coleção" (com "Substituir se já existir", REQ-26), "Nova carta", "Nova coleção" e o botão "?" com nome "Ajuda da mesa".
- **Dado** o campo "Coleção" (`combobox`), **quando** o autor digita, **então** a lista mostra só as coleções cujo `name` contém o texto, sem diferenciar maiúsculas nem acentos, cada uma como "{name} · {p} publicadas · {r} rascunhos"; sem nenhuma, "Nenhuma coleção encontrada.". Teclado do padrão combobox: setas, Enter escolhe, Esc fecha. Escolher troca `?colecao=`. Com a lista vazia no backend, "Nenhuma coleção ainda.".
- **Dado** nenhuma coleção escolhida, **então** "Filtros" e "Nova carta" ficam desabilitados. "Nova carta" abre a página de carta nova e "Nova coleção" a de coleção nova (REQ-164).
- **Dado** o botão "Ajuda da mesa", **quando** o mouse passa por cima ou ele recebe foco, **então** o tooltip (REQ-137) diz: "Arraste as cartas para organizar. Arraste o fundo para mover a mesa. Ctrl + roda do mouse muda o zoom. Botão direito amplia a carta. Clique fixa a carta no visualizador; duplo clique ou Enter abre a edição."
- **Dado** a importação com problemas, **então** a lista "Problemas" (REQ-26) aparece logo abaixo da barra.
- **Dado** a área abaixo da barra, **então** ela ocupa o resto da altura da janela e tem duas regiões lado a lado: "Mesa de cartas" (esquerda) e "Visualizador" (direita), separadas por um divisor (`separator`, nome "Largura do visualizador", vertical, com `aria-valuenow`, `aria-valuemin` e `aria-valuemax` em px).
- **Dado** o divisor, **quando** o autor o arrasta, ou com foco aperta setas esquerda/direita (16 px por toque) ou Home/End (máximo/mínimo), **então** o visualizador muda de largura entre 280 px e 560 px (começa com 360 px) e a mesa fica com o resto. A largura escolhida fica guardada neste navegador e volta ao reabrir o editor.
- Detalhes fixados na T-157: o campo "Coleção" mostra o nome da coleção escolhida quando não se está digitando; clicar nele abre a lista inteira; sem nenhuma coleção no backend, a lista aberta diz "Nenhuma coleção ainda." e a mesa também. A área de status das coleções fica entre a barra (com "Problemas") e a divisão. Os filtros do REQ-20 saíram de cima da mesa para o painel do REQ-169 (T-162); até a T-160, o visualizador mostra o painel de contagens com o link "Editar coleção".

#### REQ-166 — Mesa de cartas

Alinha o REQ-20: a lista em botões dá lugar à mesa; filtros e consultas seguem o REQ-169.
- **Dado** uma coleção escolhida, **então** a mesa mostra cada carta recebida com os componentes do catálogo (REQ-09 a REQ-13, arte do REQ-155), num tamanho reduzido fixo multiplicado pelo zoom. Cada carta é focável e tem o nome acessível "{nome} · {tipo} · {Rascunho|Publicada}" (nome como no REQ-20). Sem coleção: "Escolha uma coleção para ver as cartas."; com a lista vazia: "Nenhuma carta neste filtro."; durante a consulta, "Carregando cartas…".
- **Dado** uma carta sem posição guardada, **então** ela entra na primeira vaga livre de uma grade, da esquerda para a direita e de cima para baixo, na ordem recebida.
- **Dado** uma carta, **quando** o autor a arrasta com o botão esquerdo, **então** ela acompanha o ponteiro, fica por cima das outras e, ao soltar, guarda a posição. **Dado** a carta focada, setas a movem 8 px (com Shift, 40 px). Cartas podem se sobrepor.
- **Dado** o fundo da mesa, **quando** o autor o arrasta, **então** a vista inteira se desloca (pan).
- **Dado** Ctrl + roda do mouse sobre a mesa, **então** o zoom muda em passos de 10%, entre 25% e 200%, mantendo fixo o ponto sob o ponteiro (a roda sem Ctrl não dá zoom). No canto da mesa, "Diminuir zoom", o botão "{n}%" (volta a 100%) e "Aumentar zoom", com os mesmos limites.
- **Dado** posições, deslocamento e zoom de uma coleção, **então** ficam guardados neste navegador, por coleção, e voltam ao reabri-la. Uma carta que sumiu da lista por filtro guarda a posição e volta ao mesmo lugar; uma carta que não existe mais no backend tem a posição descartada.
- **Dado** duplo clique numa carta, ou Enter com ela focada, **então** abre a página dela (REQ-164).
- Detalhes fixados na T-159: a carta na mesa ocupa 176 × 264 px no zoom de 100% (a carta do catálogo a 50%, cortada embaixo se for mais alta); a grade tem espaço de 16 px e tantas colunas quanto cabem na largura da mesa ao abrir; uma vaga conta como ocupada quando uma carta guardada está exatamente nela. Os passos de zoom param nos múltiplos de 10% (25% → 30%, 30% → 25%); os botões de zoom mudam em torno do centro da mesa. A lista completa (sem filtro) é a que descarta posições de cartas que não existem mais. O conteúdo da carta na mesa é inerte (sem foco nem tooltip dentro); a lista de cartas continua com o nome "Cartas". Clique simples ainda não faz nada (o visualizador chega na T-160).

#### REQ-167 — Visualizador

- **Dada** uma carta de item ou de montaria (D-154), **quando** o visualizador a exibe por ponteiro, foco ou seleção, **então** ela mantém a animação descrita abaixo enquanto estiver visível, mesmo sem fixação. Com movimento reduzido, permanece estática.

- **Dada** uma carta de item ou de montaria na mesa do Editor, **quando** ela está fixada, **então** o fundo gira continuamente uma volta a cada 60 s e a ilustração, sem girar, alterna suavemente entre 100% e 108% em ciclos completos de 12 s. A moldura fica imóvel. Ao soltar a carta ou com movimento reduzido, os dois efeitos ficam desativados.

- **Dado** uma coleção escolhida e nenhuma carta sob o ponteiro nem fixada, **então** o visualizador mostra a coleção: `name`, o identificador, a descrição, "{p} publicadas · {r} rascunhos", as contagens por tipo e por raridade (as do painel do REQ-19) e o link "Editar coleção". Sem coleção: "Escolha uma coleção.".
- **Dado** o ponteiro sobre uma carta da mesa, **então** o visualizador mostra a carta inteira, legível, pelos componentes do catálogo, com a situação, o identificador `{collectionId}.{slug}` e o link "Editar carta". Ao sair da carta, volta ao que mostrava antes (a carta fixada ou a coleção).
- **Dado** um clique numa carta (sem arrastar), **então** ela fica fixada no visualizador (`aria-pressed` verdadeiro) até o autor clicar no fundo da mesa, apertar Esc com foco na mesa ou fixar outra carta. O foco numa carta pelo teclado mostra a carta como o ponteiro mostra.
- O visualizador só mostra dados recebidos: não calcula nada (D-39).
- Detalhes fixados na T-160: um gesto só vira arrasto depois de 3 px; abaixo disso é clique (na carta fixa, no fundo solta). O foco que sai da carta volta o visualizador ao que mostrava, como o ponteiro. Trocar de coleção solta a carta fixada. "Editar carta" fica clicável na carta fixada (a carta só sob o ponteiro ou em foco sai do visualizador quando o ponteiro ou o foco vão até o link). O painel de contagens da T-157 deu lugar ao visualizador.

#### REQ-168 — Ampliar a carta

- **Dado** o botão direito do mouse numa carta da mesa (ou Shift+F10 / tecla de menu com ela focada), **então** o menu do navegador não abre e a arte da carta aparece ampliada sobre toda a área da mesa, do maior tamanho que cabe sem cortar, num diálogo de nome "Carta ampliada: {nome}"; sem arte ou com falha, o substituto da D-79.
- **Dado** a carta ampliada, **quando** o autor aperta Esc, clica em qualquer lugar ou usa o botão direito de novo, **então** a ampliação fecha e o foco volta à carta.
- Detalhes fixados na T-161: a ampliação cobre a mesa (fundo opaco) e recebe o foco; o Esc que a fecha não solta a carta fixada; o botão direito no fundo da mesa não faz nada (menu do navegador).

#### REQ-169 — Filtros customizáveis

Alinha o REQ-20 (filtros) e depende da FEAT-36 no contrato para os campos novos.
- **Dado** "Filtros", **quando** clicado, **então** abre um painel ancorado no botão (diálogo não modal, nome "Filtros da coleção") com "Tipo de carta", "Situação" e "Buscar por nome" (REQ-20) e mais "Raridade" ("Todas" e as 5 do REQ-19), "Só cartas sem arte" (caixa de marcar), "Subtipo" e "Restrição de classe" ("Todas" e as classes do glossário); e o botão "Limpar filtros". Esc ou clique fora fecha o painel e o foco volta ao botão.
- **Dado** "Subtipo", **então** ele só aparece com um tipo escolhido que tenha subtipo: Zona ("Tipo de zona"), Equipamento ("Slot"), Item ("Categoria") e Evento de combate ("Tipo de inimigo" e "Categoria de inimigo"), com os rótulos do glossário. Trocar o tipo limpa o subtipo.
- **Dado** filtros diferentes do padrão, **então** o botão mostra "Filtros ({n})", com n = quantos estão ativos, e o nome acessível "Filtros, {n} ativos".
- **Dado** qualquer mudança de filtro (a busca como no REQ-20), **então** o app consulta o backend, que filtra (D-39); o frontend não filtra a lista. Os filtros valem até trocar de coleção ou recarregar a página.
- Detalhes fixados na T-162: "Tipo de carta" e "Situação" continuam em rádios; "Raridade", "Restrição de classe" e os subtipos são listas de escolha (`select`) com "Todas"/"Todos" como padrão. "Só cartas sem arte" marcada envia `hasArt=false`; desmarcada, não envia. Cada valor enviado conta como um filtro ativo (a busca conta depois de aplicada; Evento de combate pode somar dois subtipos). Ao abrir, o foco vai ao primeiro controle do painel; o botão tem `aria-expanded`. "Limpar filtros" também limpa a busca e mantém o painel aberto.

#### REQ-170 — Cabeçalho e barra compacta do editor

Alinha o REQ-164 e o REQ-165 (D-82): os controles e textos não mudam, só onde ficam.
- **Dado** `/lab/editor` (qualquer aba), **então** no topo há um cabeçalho (`banner`) numa linha só com, da esquerda para a direita: o link "Voltar ao laboratório" (ícone "←" visível, nome acessível "Voltar ao laboratório"), o título "Editor de conteúdo" (`h1`) e as abas do REQ-164.
- **Dado** a aba "Coleções", **então** a barra "Ações da coleção" fica logo abaixo do cabeçalho, numa linha, com, nesta ordem: "Coleção", "Filtros", "Organizar" (REQ-172), "Nova carta", "Nova coleção", "Importar coleção" (REQ-171) e "Ajuda da mesa".
- **Dado** a mesa, **então** ela não tem o título "Cartas" visível (a lista continua com o nome acessível "Cartas"); mesa e visualizador ocupam toda a altura abaixo da barra (e da área de status e "Problemas", quando houver) e a página não rola.

#### REQ-171 — Ajudas em popover

Substitui o tooltip de "Ajuda da mesa" do REQ-165 e muda onde fica o campo de importação do REQ-26 (o comportamento da importação não muda).
- **Dado** "Ajuda da mesa" ("?"), **quando** clicado, **então** abre um popover não modal "Comandos da mesa", ancorado no botão, com a lista: "Arrastar a carta: move a carta."; "Arrastar o fundo: move a mesa."; "Ctrl + roda: zoom."; "Roda com uma carta fixada: rola o visualizador."; "Clique: fixa a carta no visualizador."; "Duplo clique ou Enter: abre a edição."; "Botão direito na carta: ações rápidas."; "Botão direito na carta do visualizador: amplia a arte."; "Organizar: arruma as cartas em grade ou pilhas.". Esc ou clique fora fecha e o foco volta ao botão.
- **Dado** "Importar coleção" (botão, `aria-expanded`), **quando** clicado, **então** abre um popover não modal "Importar coleção" com: o texto "Escolha um arquivo .json gerado por “Exportar” na página de uma coleção. O backend confere o arquivo; se houver problemas, eles aparecem em “Problemas” e nada é importado."; o campo de arquivo "Arquivo da coleção" (`.json`); a caixa "Substituir se já existir" com o texto de apoio (ligado por `aria-describedby`) "Marcada: se já existir uma coleção com o mesmo identificador, ela é trocada pela do arquivo. Desmarcada: a importação é recusada nesse caso.". Escolher o arquivo importa como no REQ-26 e fecha o popover; Esc ou clique fora fecha e o foco volta ao botão.

#### REQ-172 — Organizar a mesa

- **Dado** uma coleção com cartas na mesa, **quando** o autor clica "Organizar" (`aria-expanded`; desabilitado sem coleção ou com a lista vazia), **então** abre um popover não modal "Organizar a mesa" com os botões "Grade", "Pilhas por tipo" e "Pilhas por raridade".
- **Dado** "Grade", **então** as cartas da lista atual são postas numa grade, na ordem recebida, sem sobreposição, com espaço de 16 px; o app escolhe o número de colunas e o maior zoom (múltiplo de 10%, entre 25% e 100%) com que todas cabem na área visível da mesa (com o mínimo de 25%, se não couberem, a grade passa da área); o deslocamento volta ao canto.
- **Dado** "Pilhas por tipo" ou "Pilhas por raridade", **então** cada grupo vira uma pilha em leque (cada carta 32 px abaixo e 16 px à direita da anterior, na ordem recebida), com as pilhas lado a lado da esquerda para a direita, separadas por 48 px, e o rótulo "{grupo} ({n})" acima de cada uma. Os grupos seguem a ordem dos rádios "Tipo de carta" (REQ-20) ou das raridades do REQ-19; carta sem raridade fica no grupo "Sem raridade", por último. O zoom e o deslocamento seguem a regra da grade para caber.
- **Dado** qualquer organização, **então** as posições novas substituem as guardadas (REQ-166, `localStorage`) e o popover fecha; as cartas continuam arrastáveis. Os rótulos das pilhas somem ao arrastar qualquer carta ou trocar de coleção ou filtro.
- O agrupamento usa só os campos recebidos (`type`, `rarity`); não calcula nenhuma regra (D-39).

#### REQ-173 — Menu de ações rápidas e ampliar no visualizador

Altera o REQ-167 e o REQ-168.
- **Dado** o botão direito numa carta da mesa (ou Shift+F10 / tecla de menu com ela focada), **então** o menu do navegador não abre e abre um menu (`menu`) junto do ponteiro (ou da carta, pelo teclado) com um item: "Editar carta **{nome}**" (o nome em negrito; nome acessível "Editar carta {nome}"). **Quando** escolhido, **então** abre a página da carta (REQ-164). Esc, clique fora ou o botão direito de novo fecham o menu e o foco volta à carta. A ampliação não abre mais pela mesa.
- **Dado** uma carta no visualizador, **então** a carta é focável (nome acessível "{nome}, ampliar com o botão direito"); **quando** o autor usa o botão direito nela (ou Shift+F10 / tecla de menu com ela focada), **então** abre a ampliação do REQ-168 (mesmo diálogo, cobrindo a mesa); fechar devolve o foco à carta do visualizador.
- **Dado** uma carta fixada, **quando** o autor gira a roda do mouse sem Ctrl com o ponteiro sobre a mesa, **então** o visualizador rola (a mesa e a página não); com Ctrl, continua o zoom do REQ-166. Sem carta fixada, a roda sem Ctrl sobre a mesa não faz nada.

#### REQ-174 — Cabeçalho compartilhado e edição compacta de coleção

- **Dado** qualquer página do Editor, **quando** ela é exibida, **então** o cabeçalho compacto reúne o retorno ao Laboratório, o título "Editor de conteúdo" e as abas "Coleções", "Imagens" e "Avatares". Nos formulários, "Coleções" fica selecionada e o retorno contextual continua disponível. Trocar de aba abre a seção correspondente e respeita a guarda de alterações não salvas.
- **Dado** uma coleção carregada na página de edição, **quando** há espaço horizontal, **então** Identificador e Nome ocupam a mesma linha, Descrição ocupa a largura do formulário e Salvar coleção e Cancelar ficam junto aos campos. Em telas estreitas os campos empilham. As ações da coleção ficam agrupadas acima do formulário, com a área de status e a lista de problemas próximas. Classes aparecem abaixo do formulário.
- **Dado** os botões "Validar como dimensão" e "Exportar", **quando** o autor aciona o botão de ajuda ao lado de uma ação, **então** um popover explica respectivamente que só cartas publicadas entram na validação e que o arquivo JSON baixado pode ser importado pelo Editor. A ajuda abre sem disparar a ação, fecha com Esc, "Fechar" ou clique fora e devolve o foco ao botão de ajuda. Os fluxos de ação seguem REQ-25 e REQ-26.

### Revisão do laboratório e do editor (FEAT-37)

A T-170 já entregou o REQ-174. Os requisitos abaixo especificam as etapas restantes. O laboratório continua exclusivo de desenvolvimento (D-07).

#### REQ-175 — Notificações de operações do laboratório

- **Dado** um resultado de operação de criação, edição, remoção ou outra alteração de dados do laboratório, **quando** a operação termina, **então** a interface mostra um toast com o resultado, inclusive quando o fluxo navega para outra página do laboratório. Consultas de leitura rotineiras não geram toasts.
- **Dado** mais de um toast, **então** eles se empilham e têm sombra, faixa vertical esquerda com cor da variante (sucesso, erro ou alerta), barra inferior de tempo restante e botão de fechar. O fim do tempo remove apenas o toast correspondente. Mensagens ligadas a campos continuam junto aos campos.

#### REQ-176 — Roda da mesa e ações do visualizador

- **Dado** o ponteiro sobre o fundo da mesa, **quando** o autor gira a roda, **então** a mesa muda o zoom sem Ctrl, inclusive com uma carta fixada. Mantêm-se os passos, limites e ponto de ancoragem do REQ-166.
- **Dado** o ponteiro sobre uma carta da mesa, **quando** o autor gira a roda, **então** o visualizador mostra a carta sob o ponteiro e rola seu conteúdo. O zoom da mesa e a rolagem da página não mudam.
- **Dado** uma carta aberta no visualizador, **então** ele não exibe o link “Editar carta”. O menu de ações rápidas da mesa continua oferecendo a edição. A ajuda descreve os novos gestos. Estes critérios substituem os anteriores de roda dos REQ-166, REQ-171 e REQ-173 e a presença do link no REQ-167.

#### REQ-177 — Formulário de carta e arte

- **Dado** um formulário de criação ou edição, **quando** uma arte está selecionada, **então** o formulário exibe a imagem conforme o REQ-187. “Sem arte” continua disponível.
- **Dado** o controle de Arte, **quando** o autor envia um arquivo aceito pelo REQ-156, **então** o formulário seleciona a imagem devolvida. A imagem fica na biblioteca mesmo se a carta for cancelada. Falhas preservam a seleção anterior e não apagam os demais campos.
- **Dado** o seletor pesquisável, **quando** o autor digita, **então** a busca aceita nomes de cartas vinculadas, apelido opcional da imagem, ID ou URL. O resultado exibe um nome reconhecível, quando disponível, e o ID no formato “Nome | ID …”. Imagens com múltiplas cartas vinculadas são encontradas por qualquer um desses nomes. Imagens antigas continuam selecionáveis por ID ou URL. A persistência de apelidos e a disponibilidade dos vínculos necessários para a busca seguem o contrato da FEAT-37.
- **Dado** um formulário com o campo “Criatura”, **então** um botão “?” explica seu uso conforme as regras vigentes. **Dado** uma nova carta, **então** a barra de tipos fica visível durante o preenchimento. Trocar de tipo ou de aba, ou sair com alterações não salvas, exige confirmação. Confirmar descarta o formulário anterior. Cancelar mantém os valores e a página.

#### REQ-178 — Efeitos e habilidades guiados

- **Dado** uma seção de Efeitos ou Habilidades da carta, **então** ela lista os itens configurados e permite adicionar, editar, remover e reordenar. Adicionar ou editar abre um modal em etapas com controles para a configuração comum. Cancelar fecha o modal sem aplicar alterações.
- **Dado** uma configuração avançada, **então** cada seção oferece upload de arquivo `.json` e ajuda com formato, estrutura e exemplos. O autor não digita JSON na interface. Um arquivo inválido aponta o item ou campo que precisa de correção e não altera a lista atual. O autor confirma antes de aplicar um arquivo aceito. Os formatos seguem os schemas vigentes de efeitos e habilidades e as regras finais continuam com o backend ao salvar.

#### REQ-179 — Hub e navegação do laboratório

- **Dado** a entrada do laboratório, **então** o hub mostra a versão do contrato da API e totais de cartas, publicadas, rascunhos, coleções e imagens. Contagens representam a biblioteca inteira, inclusive rascunhos, e tratam carregamento e falha sem exibir zero como dado confirmado.
- **Dado** o histórico de desenvolvimento, **então** o hub usa os registros do devlog como fonte e exibe uma linha do tempo cronológica com cartões alternados, agrupamento por tópico, data, etapa, título e resumo disponível. O arquivo `docs/devlog/tempo.html` orienta o conteúdo apresentado.
- **Dado** o menu lateral aberto, **então** uma sobreposição impede interação com a página. Fechar devolve o foco ao acionador. Configurações e Editor têm destinos próprios, e Doação permanece acessível em uma área secundária de ferramentas de teste. A navegação respeita a guarda de alterações do Editor.
- **Dado** que a inspeção de cartas publicadas está coberta no Editor e que a cobertura relevante da vitrine foi preservada, **então** as abas Catálogo e Componentes são removidas. As consultas de catálogo, os componentes compartilhados e a ferramenta de Doação continuam atendendo seus demais consumidores.

#### REQ-180 — Validação e importação em lote

- **Dado** o Editor, **então** o autor pode escolher um arquivo `.json` com uma ou mais cartas para acrescentar à coleção selecionada, ou com uma ou mais coleções. A ajuda explica cada modalidade, o formato, os limites do contrato e o papel do validador. O fluxo atual de importação de uma coleção conforme REQ-26 continua disponível.
- **Dado** um arquivo ilegível ou estruturalmente inválido, **então** o frontend informa o problema. **Dado** um arquivo legível, **quando** a validação no backend termina, **então** a prévia mostra itens aceitos e recusados com os motivos, sem gravar. A importação só ocorre após confirmação e a API revalida antes de gravar.
- **Dado** um lote com um ID de carta ou de coleção em conflito, **então** o item em conflito é recusado e informado, sem sobrescrever dados existentes. Os demais itens que satisfazem as regras são gravados. No modo de adicionar cartas, a coleção selecionada é preservada. A tela mostra o resultado efetivo e atualiza os dados afetados.

#### REQ-181 — Guia de geração para importação

- **Dado** um pedido de geração de cartas, **então** o guia mantém a entrega normal e só instrui produzir JSON importável quando o usuário o pedir expressamente. O guia distingue a importação da coleção atual das modalidades novas e documenta, conforme os respectivos contratos, estruturas, versões, campos, referências, artes, conflitos, validação e exemplos.

### Cartas de atributo e edição de build (FEAT-38)

#### REQ-182 — Face e detalhe da carta de atributo

- **Dado** qualquer carta de atributo, **quando** exibida na mão, catálogo, mercado, cofre, build, Editor, prévia ou outra superfície de cartas, **então** sua face mostra somente a arte e o título superior correspondente ao tipo: “Atributo Básico”, “Atributo Sinérgico” ou “Atributo Aprimorado”.
- **Dado** uma básica padrão, **quando** exibida, **então** usa o fundo fornecido em `src/assets/attributes/` com o ícone do atributo centralizado. Os nove ícones e o fundo passam a integrar os assets do frontend.
- **Dado** uma básica exclusiva, sinérgica ou aprimorada, **quando** exibida, **então** usa a arte exclusiva vinculada no Editor. Se a URL faltar ou falhar, exibe a arte genérica “?” já empacotada em `src/ui/cards/default-card-art.webp`.
- **Dado** o detalhe ampliado de uma carta de atributo, **quando** aberto, **então** o jogador pode consultar os atributos e os efeitos presentes.

#### REQ-183 — Configurar cartas de atributo no Editor

- **Dado** o formulário de carta de uma coleção, **quando** o autor cria ou edita uma carta de atributo, **então** pode configurar seu tipo, selecionar os atributos, configurar os efeitos aplicáveis e vincular a arte pelo fluxo existente de imagens. A exibição da arte no formulário segue o REQ-187. Uma básica fornece 1 do atributo selecionado.
- **Dado** uma carta exclusiva sem arte, **quando** o autor tenta publicá-la, **então** o Editor apresenta a validação da API acordada para a FEAT-38.

#### REQ-184 — Disponibilidade de atributos na build

- **Dado** a montagem inicial ou qualquer edição da build, **quando** o jogador escolhe uma básica padrão, **então** pode adicionar cópias sem limite de estoque e sem transferência de inventário ou cofre.
- **Dado** uma básica exclusiva com 7 cópias possuídas, **quando** o jogador monta a build, **então** pode usar até 7 e a API impede a oitava. Sinérgicas e aprimoradas também dependem de cópias adquiridas e respeitam o limite vigente do tipo.
- **Dado** um jogo novo, **quando** a build inicial é criada, **então** o jogador começa sem sinérgicas ou aprimoradas. Ao abrir um booster, somente cartas de atributo com arte exclusiva podem aparecer entre os resultados de atributo.

### Revisão dos formulários de cartas e do guia de geração

Critérios aprovados pelo autor em 2026-12-04. Conforme cada etapa é entregue, estes critérios substituem os trechos correspondentes dos REQ-21, REQ-22, REQ-31, REQ-54, REQ-72, REQ-157, REQ-164, REQ-175 e REQ-181. A revisão cobre todos os tipos de carta na criação e na edição, com as regras vigentes e o CONTRATO v1.58 como base.

#### REQ-185 — Guia autossuficiente

- **Dado** apenas o guia e os dados do pedido, **quando** uma IA gera cartas, **então** o guia fornece as regras de autoria, os campos e enums de cada tipo, as estruturas aninhadas, as restrições e as regras de referências necessárias para produzir fichas e JSON. Se faltarem dados específicos da coleção ou de uma arte existente, a IA solicita esses dados.
- **Dado** um pedido de JSON, **então** o guia tem instruções e exemplos válidos para lote de cartas, lote de coleções e importação individual de coleção exportada, incluindo versões, status, IDs, referências, arte e limites. Exemplos de todos os tipos são conferidos com os schemas vigentes e os formatos de importação aplicáveis.
- **Dado** um evento aleatório ou de combate, **então** o prompt de imagem pede somente a ilustração, sem texto nem elementos da interface, inclusive dentro da cena. Título, descrição e demais textos são fornecidos nos dados da carta para renderização pelo jogo.

#### REQ-186 — Notificações do Laboratório

- **Dado** um toast do Laboratório, inclusive no Editor, **então** ele aparece por padrão no canto superior direito. Sucessos exibem o título. Resultados sem sucesso exibem também o texto adicional da API quando recebido e distinto do título. Mensagens de validação continuam junto aos campos correspondentes.

#### REQ-187 — Arte, navegação e ajuda ao salvar

- **Dado** um formulário de criação ou edição, **então** ele mostra uma única imagem quando há arte selecionada, sem a seção de pré-visualização da carta montada e sem o título “Arte ampliada”. Clique direito sobre a imagem abre uma sobreposição com a arte ampliada e sem corte. A ampliação também pode ser aberta pelo teclado, seguindo o REQ-168.
- **Dado** uma carta nova, **quando** salvar como rascunho ou publicar termina com sucesso, **então** o Editor retorna à lista de cartas com a coleção de origem selecionada e apresenta o toast. Em caso de falha, o formulário mantém os dados preenchidos e mostra os erros.
- **Dado** os controles de salvar e publicar, **então** a ajuda disponível por foco e hover explica que o rascunho fica no Editor e que a publicação passa pela validação da API e disponibiliza a carta no catálogo e no jogo.

#### REQ-188 — Seletores e listas de Zona

- **Dado** um seletor de referência em Missões, Mercado ou Ferreiro, **quando** o campo recebe foco ou clique, **então** oferece referências já cadastradas e elegíveis para aquele campo, filtráveis por nome ou ID. A lista de vínculos mostra os nomes, permite remover e reordenar, inclusive quando a ordem só afeta a exibição, e preserva as restrições de tipo, coleção e status previstas para cada referência.
- **Dado** que falta uma referência compatível, **quando** o autor escolhe criá-la a partir do seletor, **então** pode cadastrá-la sem sair do formulário principal. Depois do sucesso, a referência fica disponível para vínculo conforme sua elegibilidade. Cancelamento e falha preservam os dados da zona.
- **Dado** uma zona em configuração, **então** Setas de conexão oferece 1, 2, 3 ou 4. Forma das setas aparece apenas com 2, com opções opostas e vizinhas. Para 1, 3 ou 4, o valor enviado é `null`, conforme o contrato.
- **Dado** as ações da zona, **então** cada ação tem ajuda contextual. As ações obrigatórias para o tipo de zona aparecem marcadas e bloqueadas. A obrigatoriedade segue o manual e as validações vigentes, incluindo Iniciar evento em todos os tipos.
- **Dado** Mercado ou Ferreiro habilitado, **então** os controles apresentam de forma legível o que foi cadastrado e como editar cada entrada. O Mercado explica Estoque, Estábulo e Vende singles e usa seletores para as cartas elegíveis. O Ferreiro permite cadastrar encantamentos na própria zona, com campos conforme o tipo e seleção de materiais cadastrados. Controles de ordenação explicam seu efeito no contexto.

#### REQ-189 — Atributos, equipamento e fluxo de efeitos

- **Dado** uma carta de atributo, **então** a seleção de atributos deixa visíveis as escolhas atuais e como adicionar ou retirar cada uma. A ajuda de Ajuste de preço explica o multiplicador e onde ele afeta o preço. A seção Efeitos fica habilitada apenas quando Tipo é Aprimorada.
- **Dado** uma carta de equipamento, **então** etiquetas e modificadores têm controles para adicionar, visualizar e editar entradas com clareza, incluindo identificação do modificador principal e seu valor.
- **Dado** o fluxo de adicionar efeito, **então** a primeira etapa oferece uma área de descrição com hierarquia clara e ações agrupadas. Todos os seletores do fluxo, inclusive os condicionais, têm ajuda contextual sobre o valor e seu efeito no jogo. Os mesmos padrões se aplicam aos demais formulários conforme o papel de cada campo.

#### REQ-190 — Requisitos e resultados de evento

- **Dado** um evento com requisitos descritivos, **então** a lista explica como adicionar e editar cada requisito e apresenta claramente os textos existentes.
- **Dado** um evento aleatório com requisitos executáveis ou passos de coisa boa e coisa ruim, **então** o autor pode montar as estruturas com controles visuais, opções e campos condicionais do contrato e ajuda sobre seu efeito. Ao abrir e salvar dados existentes, o formulário preserva o formato e o significado das regras gravadas.

#### REQ-191 — Erros e avisos do Laboratório

- **Dado** um erro ou aviso no Laboratório, inclusive no Editor de conteúdo, **quando** a ocorrência é apresentada, **então** usa o toast do REQ-186. A validação por campo mantém indicação junto ao controle para orientar a correção. Uma falha persistente de consulta gera um aviso por ocorrência, sem repetir o mesmo toast a cada renderização.
- **Dado** Importar coleção ou Importar lote, **quando** a resposta contém problemas detalhados, **então** o toast resume a falha e um modal abre automaticamente com a lista rolável dos caminhos e mensagens recebidos. É possível fechar pelo teclado e o foco retorna ao controle de origem quando disponível.
- **Dado** que a área da mesa está sem cartas após a consulta, **então** mostra “Nenhuma carta disponível” centralizado em tom suave e legível. Em caso de falha, o toast identifica o problema.

#### REQ-192 — Formulário de carta e miniaturas da mesa

- **Dada** a criação ou edição de carta, **então** “Voltar à coleção” fica no cabeçalho e mantém a confirmação de saída com alterações. Em largura de desktop, os campos ficam à esquerda e a arte à direita, em duas colunas iguais. Em largura insuficiente, as colunas empilham. A arte aparece ampliada e inteira, com os controles de ampliação do REQ-187. Sem arte vinculada, o painel tem fundo escuro e a mensagem centralizada “Esta carta não tem arte vinculada”.
- **Dado** um tipo de carta que permite escolher ou enviar arte, **então** os controles ficam no card “Arte”. O campo separado “Buscar arte” é removido. As condições de vínculo de cada tipo continuam aplicáveis.
- **Dada** uma miniatura arrastável na mesa, **então** a arte fica centralizada dentro do contorno da carta. O título fica no topo com desfoque suave no fundo da faixa. Uma borda preta mais espessa e levemente arredondada contorna a carta. Sem arte, a miniatura mantém o fundo e o título. Seleção, posições, persistência, arrasto e detalhes no visualizador lateral seguem o fluxo da mesa.

#### REQ-193 — Seções e ações da Zona

- **Dado** o formulário de Zona, **então** o primeiro card agrupa título, tipo, local e identificador. “Setas de conexão” tem card próprio com uma representação da carta e quatro controles ao redor, identificados por direção e operáveis pelo teclado.
- **Dada** uma configuração válida de setas, **quando** o autor marca as posições ou solicita uma combinação aleatória, **então** o editor representa e salva os lados marcados (`arrowSides`, na ordem norte, leste, sul, oeste, CONTRATO FEAT-06, D-124) junto com a quantidade e a forma derivada deles, e uma zona já salva volta com os mesmos lados marcados. Com duas setas, a forma é oposta ou vizinha. Com uma, três ou quatro, a forma enviada é `null`. O sorteio respeita o tipo de zona e nunca deixa uma zona sem setas. Zona Urbana permanece com quatro setas, inclusive ao trocar o tipo.
- **Dadas** as ações da zona, **então** as obrigatórias ficam marcadas e bloqueadas em grupo próprio, incluindo Movimentar e Iniciar evento, com ajuda contextual. Movimentar é universal e sua disponibilidade na partida segue as travessias e a autorização da API. As ações de missão seguem as regras atuais do README §§12.1, 12.2 e 21.1, inclusive Abandonar missão em qualquer zona quando elegível. O editor explica a disponibilidade automática dessas ações sem exigir configuração individual na carta.
- **Dada** uma zona nova, **então** Mercado e Ferreiro começam ocultos. Marcar a respectiva ação de visita revela a seção e habilita sua configuração. Ao desmarcar, os dados da seção são descartados imediatamente. Remarcar inicia uma configuração vazia. Ao salvar com a ação desmarcada, a configuração correspondente é enviada como `null`. Ao editar uma zona com serviço ativo, a seção já abre preenchida.
- **Dado** um serviço ativo, **então** há lista legível à esquerda e painel de seleção ou edição à direita, com arte da referência quando disponível e controles de inclusão, remoção e ordem. O Mercado agrupa a opção Vende singles e sua ajuda perto do título, com listas de Estoque e Estábulo conforme elegibilidade. O Ferreiro usa o arranjo para encantamentos e seus materiais. O padrão se aplica a listas equivalentes de outros formulários, preservando elegibilidade e cadastro em contexto do REQ-188. As ajudas funcionam por foco e hover.

#### REQ-194 — Modal e cobertura dos efeitos

- **Dado** o modal de efeito, **então** sua largura aumenta no desktop e se adapta à janela, mantendo navegação e ações acessíveis pelo teclado.
- **Dada** uma variante já executada pela API e válida para o contexto da carta, **então** o fluxo oferece a opção e seus campos estruturados, com ajuda contextual. A auditoria cruza o README §§13.1 a 13.4, contrato, schemas, opções do editor e evidência de execução no backend. Registra separadamente variantes ausentes do editor, variantes sem execução comprovada e lacunas de contrato. A edição preserva estruturas legadas, inclusive efeitos com múltiplas entradas.

#### REQ-195 — Restrição de pagamentos por efeito (depende de contrato)

- **Dado** um efeito ativo que bloqueia um ou mais custos ou atributos, **quando** o jogador tenta pagar em qualquer contexto aplicável, inclusive evento, missão, combate, efeito ou habilidade, **então** o backend impede o uso dos custos bloqueados. Uma carta que contenha qualquer atributo bloqueado fica inelegível para o pagamento inteiro, inclusive se também contiver um atributo permitido.
- **Dado** um efeito com essa restrição cuja duração é “Enquanto estiver nesta zona”, **então** a restrição vale durante a permanência e deixa de se aplicar ao sair. Depois de acordado o contrato, o editor oferece seleção de múltiplos custos ou atributos e explica a duração. Na partida, a interface apresenta a elegibilidade e as recusas conforme a API.
- A forma dos dados, a classificação dos custos, a elegibilidade por contexto e os retornos da API serão definidos no acordo com o backend antes da implementação.
- **Dada** uma ação recusada com `ACTION_NOT_ALLOWED` e motivo `paymentRestricted`, **então** a tela mostra a `message` do backend uma única vez, sem texto próprio do frontend, e nada muda na partida (T-385).

### Revisão do autor de 2026-12-07 (FIXES)

Pedido do autor em 2026-12-07, com protótipos que valem só pelo arranjo dos elementos (tamanho, cor, espaçamento e estilo seguem o guia visual). Vale o padrão da revisão visual (1280×720 e 2560×1440 sem rolagem horizontal, teclado com foco visível, movimento reduzido). O frontend continua sem regra: valores, ações disponíveis, fases e validações vêm do backend. Decisões D-84 a D-90. Os REQ marcados "(depende de contrato)" usam a FEAT-39 ou a FEAT-40 do CONTRATO v1.76 e ficam no MSW até o backend confirmar.

#### REQ-196 — Frame de carta PSX em todo lugar

- **Dado** qualquer carta exibida (mão, mesa do Editor, visualizador, detalhe, ampliação, mercado, recompensas, combate, evento), **então** ela usa o frame único da D-84: proporção 848:1264, arte pixelada, moldura ornada com cantoneiras e gemas por raridade, cabeçalho só com título e "PICO {n}" quando o Pico exigido é maior que 0, sub-linha com tipo e etiquetas à esquerda e raridade em losangos à direita (COMUM ◆ a LENDÁRIA ◆◆◆◆◆), sem rodapé e sem outras badges.
- **Dado** o cursor sobre o título ou a sub-linha, **quando** o texto não cabe, **então** ele desliza em carrossel para a direita e para ao sair; com movimento reduzido, não desliza e o texto completo fica no nome acessível.
- **Dado** que a carta tem linha de modificadores, efeito ou flavor text, **então** a janela de vidro fosco do terço inferior aparece com rolagem vertical própria; sem nenhum deles, não aparece e a arte ocupa a área inteira. Os campos de cada tipo seguem a tabela da D-84.
- **Dado** uma carta de zona, **então** as setas de conexão aparecem nas bordas, nos lados de `arrowSides` (D-124). Cartas épicas e lendárias têm partículas animadas, que param com movimento reduzido.

#### REQ-197 — Carta de atributo no Editor

- **Dado** uma carta de atributo selecionada na mesa do Editor, **quando** o autor clica com o botão direito na arte do visualizador, **então** a sobreposição mostra só a arte, sem moldura, como já acontece com as zonas (REQ-187).
- **Dado** o menu de ações rápidas de uma carta na mesa (REQ-173), **então** ele tem também "Visualizar arte", que mostra só a arte sobre a região da mesa; Esc ou clique fora fecha e devolve o foco.
- **Dada** uma carta de atributo em hover ou selecionada, **então** o título do visualizador é o nome da carta, e o tipo ("Atributo básico", "Atributo sinérgico", "Atributo aprimorado") aparece abaixo da arte.

#### REQ-198 — Mão sem corte

- **Dada** a mão do jogador, **quando** o cursor passa sobre uma carta, **então** a carta ampliada aparece inteira, sem corte pelas bordas da tela nem pelos contêineres, e as vizinhas continuam visíveis.

#### REQ-199 — Etiquetas como lista editável

- **Dada** a seção "Etiquetas" de um formulário de carta sem etiquetas, **então** ela mostra só o título, a ajuda "?" (o que são etiquetas, para que servem, como adicionar, editar, reordenar e apagar) e o botão "+" com nome acessível "Adicionar etiqueta".
- **Quando** o autor aperta "+", **então** abre um campo com confirmar e descartar. Confirmar com o campo vazio (ou só espaços) mostra "Informe o nome da etiqueta." e não adiciona. Um nome igual a outro da lista, comparando com maiúsculas e minúsculas, mostra "Já existe uma etiqueta com este nome." e não adiciona. Enter confirma, Esc descarta.
- **Dada** uma etiqueta na lista, **quando** o cursor passa ou ela recebe foco, **então** aparecem "Editar etiqueta {nome}" (reabre o campo com as mesmas validações) e "Apagar etiqueta {nome}". A lista tem rolagem vertical e reordenação por arrasto e pelo teclado (D-86); a ordem salva é a da lista. Entradas, saídas e reordenação são animadas (D-85).

#### REQ-200 — Modificadores do equipamento como lista explicada

- **Dada** a seção de modificadores de um equipamento, **então** ela segue o padrão do REQ-199: título com ajuda "?" explicando o que é um modificador, o que o valor significa (quanto soma àquele modificador do personagem enquanto o equipamento está em uso), qual é o modificador principal e onde isso aparece no jogo (README 7), com exemplos.
- **Quando** o autor adiciona um modificador, **então** escolhe o modificador numa lista com o ícone (REQ-215) e informa o valor, com ajuda própria; modificador repetido não é oferecido de novo. Cada linha mostra ícone, nome, valor e a marca de principal, com editar, apagar e a alça de arrasto (ícone de cruz com setas) para reordenar na vertical, também pelo teclado.

#### REQ-201 — Steppers do Editor

- **Dado** qualquer fluxo em etapas do Editor (habilidade, efeito, regra executável e equivalentes), **então** ele usa o modal padrão da D-87: largo no desktop, indicador de etapas no topo, conteúdo em seções com título, rodapé fixo com Voltar, Avançar ou Concluir.
- **Dada** a etapa de descrição, **então** o texto é uma área de várias linhas com altura fixa generosa e rolagem estilizada, sem alça de redimensionar.
- **Dado** qualquer campo do stepper, **então** o rótulo tem ajuda "?" curta que diz o que é o valor, como funciona e onde impacta, com exemplo. Opções que mudam o fluxo (como "Habilidade executável") têm a ajuda dizendo o que muda ao marcar e ao não marcar.

#### REQ-202 — Modal de efeito organizado

- **Dado** o modal de adicionar efeito, **então** os campos ficam em seções lado a lado no desktop (configuração à esquerda, explicação e resumo à direita), sem caixas empilhadas.
- **Quando** o autor escolhe uma opção em qualquer seletor (Tipo de gatilho, Tipo de custo, Tipo de ativação, Duração e os demais), **então** abaixo dele aparece um texto que explica a opção escolhida e dá o contexto para preencher os campos que ela abre.
- **Dados** os efeitos e habilidades já adicionados, **então** aparecem como lista legível com resumo, editar, apagar e reordenar.

#### REQ-203 — Ajuda da importação de JSON

- **Dados** os botões de importar habilidades e efeitos de um arquivo JSON, **então** eles continuam, e ao lado há "Como importar" que abre um modal explicando o formato esperado, um exemplo curto, o que acontece com os itens já existentes e como os erros aparecem (REQ-191).

#### REQ-204 — Encantamento e efeitos do equipamento explicados

- **Dadas** as seções de encantamento e de efeitos do equipamento, **então** cada campo tem ajuda "?" com o que é, como preencher, exemplo e impacto no jogo, e a seção começa com uma frase do que ela configura.
- **Dados** "Ajuste de preço" e "Coletada com", **então** a ajuda diz o que o valor é, onde ele aparece no jogo (README 24 e 12.6) e dá exemplo.

#### REQ-205 — Padrões replicados nos formulários

- **Dados** os formulários de item, evento aleatório, missão de zona, evento de combate, zona, atributo, montaria, dimensão e classe, **então** listas de texto usam o padrão do REQ-199, listas de valores o do REQ-200, fluxos em etapas o do REQ-201 e seletores a explicação da opção do REQ-202, adaptados ao papel de cada campo.
- **Dado** o formulário de evento aleatório, **então** as regras executáveis ficam numa seção própria do formulário, com o mesmo arranjo das demais, em vez de um botão que troca o conteúdo da tela; os demais campos continuam visíveis. O formato gravado não muda (REQ-190).

#### REQ-206 — Cabeçalho e controles da partida

> **Alterado pela D-200:** "Encerrar a vez" fica no cabeçalho, junto dos pontos de ação.

- **Dada** a tela da partida, **então** o centro do cabeçalho mostra os pontos de ação restantes num painel de números digitais e, ao lado, um painel menor com a rodada. "Vez de {nome}" sai, porque a roda da vez já mostra. Os membros saem do card e viram um acordeão compacto no cabeçalho (nome, host, ajudante de IA, de quem é a vez).
- **Então** os modificadores ficam numa coluna centralizada na vertical à esquerda, separados de ouro, vida, vigor e Pico; Inventário e Pasta TCG ficam à direita, à mesma distância da borda que os modificadores; "Encerrar a vez" vira botão flutuante no canto inferior direito, visível sempre que a ação está disponível.

#### REQ-207 — Equipamentos em uso

- **Dado** o espaço onde ficava o card de membros, **então** aparece o visualizador de equipamentos: silhueta com os espaços de equipamento do README (cabeça, peitoral, armas, calça, botas, acessório e os demais do `EquipmentSlot`), cada um com a arte do equipamento ou vazio.
- **Quando** o cursor passa ou um espaço recebe foco, **então** abre um popover com nome, modificadores, habilidades e efeitos resumidos. **Quando** o jogador clica com o botão direito (ou Shift+F10), **então** a carta aparece ampliada na tela inteira com o frame do REQ-196; Esc fecha.

#### REQ-208 — Mapa como tabuleiro

- **Dada** a área do mapa na partida, **então** cada zona aparece como peça de tabuleiro (D-88): quadrada, com leve elevação, aparência acolchoada e textura de madeira, com a arte da carta de zona girada para a orientação de leitura do jogador; o componente da carta não gira. A distância entre zonas e a inclinação da mesa aumentam.
- **Dados** os jogadores numa zona, **então** cada um aparece como ficha redonda em relevo (moeda acolchoada) com o avatar escolhido; sem avatar, a ficha mostra a inicial. Ajudantes de IA também têm ficha.

#### REQ-209 — Fundo do mapa e configurações (depende de contrato)

- **Dada** a área do mapa, **então** o fundo é uma imagem desfocada e as peças flutuam à frente com efeito de paralaxe suave ao mover o cursor ou a mesa (sem paralaxe com movimento reduzido). A imagem vem pronta do backend (`mapBackgroundUrl`); sem ela, usa a imagem padrão do frontend.
- **Dada** a rota `/configuracoes`, acessível pelo Menu da partida e pela tela inicial, **então** o jogador escolhe o fundo do mapa entre a capa da coleção mais recente (padrão), as imagens que enviou e envia uma nova (PNG, JPEG ou WebP, até 2 MB, mensagens do backend). A escolha vai ao backend e vale ao voltar à partida.
- **Dadas** as opções, **então** elas são miniaturas do mesmo tamanho, ao lado da prévia do fundo atual, e a ativa diz "Em uso". Carregamento, falha e confirmação aparecem junto do controle que os causou (T-422, D-208).

#### REQ-210 — Evento em sobreposição

- **Dado** um evento na partida, **então** a região de eventos sai da tela do mapa e o evento abre numa sobreposição com: carta do evento no centro (oculta até ser revelada, com estampa reflexiva que convida a clicar), equipamentos em uso à esquerda com os modificadores, inventário à direita, mão embaixo e, no canto inferior esquerdo, a linha do tempo das fases do evento (README 15) com aparência de painel metálico de nave, com a luz da fase atual acesa.
- **Então** a fase acesa, a revelação e o desfecho vêm do estado do backend; se houver desfecho a apresentar, a sobreposição permanece até “Voltar ao mapa” (REQ-299). Sem desfecho a apresentar, fecha ao fim do evento. Nada do jogo fica bloqueado por animação.

#### REQ-211 — Laboratório volta ao início

- **Dado** o laboratório, **então** o cabeçalho tem "Voltar ao início", que leva à tela inicial; com alterações não salvas, pede confirmação como os demais retornos.

#### REQ-212 — Novo jogo em etapas: identidade (depende de contrato)

- **Dado** "Novo jogo", **então** o fluxo tem três etapas (Identidade, Classe, Build) sobre o fundo da D-89 (mais desfocado e escuro em direção ao centro) e um indicador fixo no centro inferior. Clicar numa etapa vai até ela; Voltar e Próximo também; não se avança com erro na etapa atual.
- **Dada** a etapa Identidade, **então** o jogador informa o nome do grupo (1–40) e o nome do personagem (1–24) e clica no círculo do avatar, que abre um modal com a galeria (avatares do autor e os que este jogador enviou) e "Enviar imagem". Avatares podem se repetir entre jogadores.

#### REQ-213 — Novo jogo: classe (depende de contrato)

- **Dada** a etapa Classe, **então** a coluna esquerda tem rolagem vertical sem barra visível e mostra, para a classe selecionada: arte, nome com os ícones pequenos dos atributos de maior afinidade (essencial e alta) ao lado, descrição da mecânica, flavor text, os ícones de afinidade e os cartões das especializações (nome, mecânica, flavor text, ícones dos atributos). A direita lista as classes. Os textos e afinidades vêm do backend.
- **Dado** qualquer ícone de atributo no fluxo de Novo jogo, **quando** o cursor passa ou recebe foco, **então** aparece o nome do atributo.

#### REQ-214 — Novo jogo: build (depende de contrato)

**T-396 e T-397 (D-203):** os atributos ficam numa linha. Embaixo dela, o total grande, os problemas da build e a pilha do deck, com um bloco por atributo, a fatia de cada um e o que falta para o mínimo recebido. A trava não cumprida deixa de impedir "Criar grupo" e vira um aviso. Com o botão desabilitado, o motivo aparece ao lado dele.

- **Dada** a etapa Build, **então** os ícones dos atributos ficam em círculo em volta de um contador central "Cartas no deck: N" com o mínimo vindo do backend, e embaixo um card de vidro fosco com os modificadores base da classe (REQ-215).
- **Quando** o jogador clica com o botão esquerdo num ícone, **então** soma uma cópia da carta básica padrão daquele atributo; com o direito, tira uma (nunca abaixo de 0). O tooltip do ícone mostra o nome, a afinidade da classe com o atributo e como somar e tirar. Se a build cumpre o mínimo e a trava vem pronta do backend (D-90).
- **Dada** a lista de builds salvas à esquerda (vidro fosco), **então** o jogador salva a build atual com um nome único neste navegador ("Já existe uma build com este nome."), seleciona uma para carregar, e com uma selecionada pode duplicar, atualizar com a build atual e apagar (com modal de confirmação). Builds ficam só neste navegador.
- **Quando** o jogador conclui, **então** o grupo é criado com a build; erros de build vêm do backend e levam à etapa Build com a mensagem.

#### REQ-215 — Ícones dos modificadores

- **Dado** qualquer modificador exibido (HUD, Novo jogo, Editor, evento, popovers), **então** ele usa o ícone próprio sobre a moldura comum (D-89) e, com cursor ou foco, um tooltip com o nome e uma frase do impacto no jogo (README 7).

#### REQ-216 — Requisições sem excesso

- **Dada** qualquer tela, **então** cada dado é pedido uma vez por necessidade real: sem refetch ao focar a janela ou remontar quando o dado não muda sozinho, sem consultas duplicadas por chaves diferentes para o mesmo recurso e com a resposta das intenções atualizando o cache em vez de pedir de novo. A auditoria e as mudanças ficam no devlog.

#### REQ-217 — Imagens leves (parte depende de contrato)

- **Dada** uma tela com muitas imagens, **então** imagens fora da tela carregam sob demanda, decodificam fora da thread principal, têm dimensões reservadas e listas longas não renderizam o que não está visível. Miniaturas usam a URL reduzida do backend (`thumbnailUrl`, FEAT-40) e a ampliação usa a original; sem `thumbnailUrl`, a original.

#### REQ-218 — Editor: textos e afinidades de classe, capa de coleção (FEAT-39)

Estende o REQ-32 e o REQ-19.

- **Dado** o formulário de classe, **então** além dos campos do REQ-32 há "Descrição" e "Texto de ambientação" (áreas de texto), uma "Afinidade" por atributo (9 seleções "Afinidade: {atributo}" com Essencial, Alta, Média e Baixa; a opção vazia não envia o atributo) e "Arte" (escolha entre as imagens do editor, com "Sem arte"). Cada especialização ganha "Descrição da especialização" e "Texto de ambientação da especialização".
- **Dado** "Salvar classe", **então** o corpo leva `description`, `flavorText`, `attributeAffinity`, `artAssetId` e, em cada especialização, `description` e `flavorText` (o PUT substitui a classe inteira: salvar sem eles apagaria os textos). Texto em branco vai como `null`. Limites, essenciais coerentes com a afinidade e imagem inexistente são do backend (`CONTENT_INVALID` por campo, como no REQ-21).
- **Dado** uma classe aberta, **então** o formulário mostra os valores recebidos (`null` vira campo vazio; afinidade ausente vira "Afinidade" vazia).
- **Dado** o formulário "Editar coleção" ou "Nova coleção", **então** há "Capa" (escolha entre as imagens do editor, com "Sem capa"); "Salvar coleção" envia `coverAssetId` (`null` sem capa); `CONTENT_INVALID` em `coverAssetId` aparece abaixo do campo.

### Revisão do autor de 2026-12-09 (FIXES)

Pedido do autor em 2026-12-09, com prints e um protótipo que valem só pelo arranjo dos elementos (tamanho, cor, espaçamento e estilo seguem o guia visual). Vale o padrão da revisão visual (1280×720 e 2560×1440 sem rolagem horizontal, teclado com foco visível, movimento reduzido). Nenhum REQ desta revisão depende do backend: todos usam dados que o contrato já entrega. Decisão D-108.

#### REQ-219 — Ícone de ajuda

- **Dado** qualquer botão de ajuda "?" (o `HelpBadge` e os botões "?" do Editor e do laboratório), **então** ele mostra a imagem `src/assets/ui/help.webp` no lugar do caractere "?", com `alt=""`. O nome acessível do botão não muda.
- **Dado** o cursor ou o foco sobre um "?" que hoje revela o texto num parágrafo ao clicar (ajuda de "Criatura"), **então** o texto aparece num tooltip, como no `HelpBadge`. Os "?" que abrem popover com conteúdo longo (ajuda da mesa, ajuda das ações da coleção) continuam abrindo no clique.

#### REQ-220 — Frame da carta: carrossel, pico, raridade e habilidades

Altera o REQ-196.

- **Dado** o cursor sobre um texto do frame que não cabe (título, sub-linha, linha de modificadores), **então** ele desliza da direita para a esquerda, sem trocar de fonte nem de tamanho, e para ao sair. Com movimento reduzido, não desliza.
- **Dado** uma carta com pico exigido maior que 0, **então** um medalhão no canto superior direito do frame mostra só o número, e o tooltip diz "Pico mínimo: {n}". A palavra "PICO" sai do cabeçalho.
- **Dado** a raridade na sub-linha, **então** aparecem só os losangos (◆ a ◆◆◆◆◆), e o nome da raridade fica no tooltip e no nome acessível.
- **Dado** uma carta com habilidades, **então** cada habilidade fica num bloco próprio: na primeira linha, o nome em destaque e o poder com outro destaque; na linha seguinte, o resto do texto, sem destaque. No canto superior direito do bloco ficam o ícone da forma (`src/assets/abilities/{form}.png`) e, à esquerda dele, o ícone de recarga com o número centralizado por cima, só quando há recarga. Cada ícone tem tooltip e nome acessível ("Forma: {forma}", "Recarga: {n}").

#### REQ-221 — Carta de atributo e visualizador

Altera o REQ-197 e o visualizador do REQ-167.

- **Dado** uma carta de atributo, **então** o frame não tem caixa de texto: só arte e bordas. Os ícones dos atributos que ela fornece ficam empilhados na vertical, pequenos, na lateral esquerda logo abaixo do cabeçalho, cada um com o nome no tooltip e no nome acessível.
- **Dado** o visualizador do Editor com uma carta, **então** "Dados completos" não aparece, e o id e a situação ("Rascunho" ou "Publicada") ficam logo abaixo do frame.

#### REQ-222 — Mesa do Editor: frame compacto e menu de contexto

Altera o REQ-166 e o REQ-174.

- **Dado** uma carta na mesa do Editor, **então** ela usa o frame compacto: bordas, cantoneiras, título e arte, sem sub-linha e sem caixa de texto.
- **Dado** o clique com o botão direito numa carta da mesa, **então** o menu de ações aparece em coluna (um item embaixo do outro).

#### REQ-223 — Termos com destaque na caixa de texto da carta

- **Dado** um texto de habilidade ou efeito no frame com um termo do catálogo de termos (`src/ui/terms.ts`, README II.4: Vigor, Poder, os modificadores etc.), **então** o termo aparece com o destaque de termo (`Term`) e um tooltip com uma explicação curta e direta. O frontend só reconhece palavras: não calcula nada.

#### REQ-224 — Formulário da carta em coluna, com prévia ao vivo

Altera o REQ-199 e o REQ-200.

- **Dado** o formulário de uma carta, **então** os campos ficam numa só coluna, um embaixo do outro, e as listas (etiquetas, modificadores) usam a largura da coluna, sem botões cortados no hover. "Arte" e "Enviar imagem" passam para a coluna do formulário. Nos equipamentos, "Ajuste de preço" e "Coletada com" ficam junto dos campos gerais, e "Encantamento" é a última seção.
- **Dado** a página de edição, **então** a coluna da direita mostra o frame completo da carta com os valores do formulário, atualizado a cada alteração, e fica fixa na tela durante a rolagem. É só uma apresentação do que foi digitado: valores calculados continuam vindo do backend.
- **Dado** os campos "Pico mínimo", "Restrição de classe" e "Bloqueia escudo", e os botões "Salvar rascunho" e "Publicar", **então** cada um tem um "?" com um tooltip que explica o que é, o efeito no jogo (citando o README) e um exemplo.

#### REQ-225 — Listas do formulário em tabela

Altera o REQ-201 e o REQ-202.

- **Dado** as seções "Habilidades", "Efeitos", "Materiais" (refino) e "Slots" (encantamento), **então** cada uma mostra uma tabela com uma coluna por informação principal e a coluna "Ações", com rolagem horizontal e vertical. Abaixo da tabela ficam "Importar" com o "?" de como importar (quando a seção importa) e "Adicionar".
- **Dado** o cursor ou o foco numa linha, **então** a coluna "Ações" mostra "Ver" (modal só de leitura), "Editar" (o mesmo stepper ou editor de "Adicionar") e "Remover", que abre um popover dizendo que a ação não pode ser desfeita e pedindo confirmação.
- **Dado** uma linha, **então** ela pode ser arrastada pela alça, ou movida pelo teclado, para mudar a ordem salva. Subir e Descer saem.
- **Dado** as seções "Refino" e "Encantamento", **então** cada uma abre com uma frase explicando o que faz, e "Nível máximo", os materiais, o tipo e o refino mínimo têm "?" com o que são e um exemplo.

#### REQ-226 — Regras do jogo

- **Dado** a tela inicial ou o modal "Menu" da partida, **então** há "Regras", que abre a rota `/regras` com a Parte I do README (o manual de regras) formatada, com sumário e âncoras por seção.
- **Dada** a rota `/regras`, **então** o sumário fica ao lado do texto e, em tela estreita, começa recolhido acima dele. A página não rola na horizontal: só a tabela ou o quadro em texto maior que o texto rola, no próprio quadro. "Voltar" leva à tela de origem ou, sem ela, ao início (T-423, D-208).
- **Dado** um diagrama do README, **então** ele aparece como caixas ligadas por setas, com os rótulos, as decisões e os grupos, e nunca como código. A distribuição da build aparece em barras. O leitor de tela lê os passos na ordem. O quadro em texto mantém as colunas alinhadas (T-433, D-209).
- **Dado** um tooltip de ajuda que cita uma seção do README (ex.: "README 24.3"), **então** ele passa a ser um popover em que dá para clicar, e cada citação é um link "Regras 24.3" que abre um modal com as regras já rolado até a seção citada. Esc fecha o modal.

#### REQ-227 — Movimento por partes

- **Dada** uma tarefa que pede animação ou transição, **então** ela a acrescenta só na área citada, com `@react-spring/web` (D-85), respeitando o movimento reduzido. **Dada** uma tarefa que não pede, **então** nenhuma animação nova entra, e a que já existe é preservada (D-199).

#### REQ-228 — Frame e ícones de ajuda no Editor

Altera o REQ-219, o REQ-220 e o REQ-222.

- **Dado** qualquer "?" de ajuda dentro do Editor de conteúdo (páginas, modais, seções e campos), **então** ele mostra a imagem do "?" (`help.webp`), nunca um círculo vazio. Toda tela de criação de carta tem "?" nos títulos de seção e nos campos que não se explicam sozinhos.
- **Dado** o cursor sobre um título, subtítulo ou linha de modificadores do frame, ou o texto voltando ao deslizar, **então** a fonte nunca muda: as duas cópias do letreiro usam a mesma fonte.
- **Dado** uma carta com habilidades e efeitos, **então** o texto começa no topo da caixa de texto e, quando não couber, a caixa ganha rolagem vertical.
- **Dado** a mesa (área de cartas) do Editor, **então** cada carta mostra só a borda (com gemas de raridade e setas de zona) e a arte, sem título.
- **Dado** uma carta de atributo básica sem arte, em qualquer frame (mesa, prévia, visualizador), **então** ela usa a arte padrão de atributos: o fundo de `src/assets/attributes/` com o ícone do atributo no centro (sinérgica e aprimorada sem arte: os ícones dos atributos centralizados).

#### REQ-229 — Erros do servidor legíveis

- **Dado** um erro do servidor com `details.fields` (CONTRATO §1.4), **então** o detalhe do toast lista cada campo com o nome em pt-BR e a mensagem (ex.: "Refino › Material 1: Carta inexistente."), e o campo do formulário mostra só a mensagem, sem o caminho técnico (`refinement.materials.0.cardId`). Caminho sem nome conhecido mostra a mensagem com o caminho em forma legível. *(Todo campo do conteúdo tem nome: REQ-347.)*

#### REQ-230 — Telas de criação divididas, com prévia sempre visível

- **Dado** o formulário de criação ou edição de item, **quando** a prévia é exibida, **então** o fundo e a ilustração disponível seguem a animação do visualizador (REQ-167), inclusive a preferência de movimento reduzido.

Altera o REQ-224.

- **Dado** a tela de criação ou edição de qualquer tipo de carta, **então** ela fica dividida ao meio: à esquerda os campos e as tabelas, um embaixo do outro; à direita o frame grande, fixo durante a rolagem.
- **Dado** o formulário incompleto, **então** a prévia já aparece, com o que foi digitado e textos provisórios no que falta (ex.: "Sem título"), e é atualizada a cada alteração.

#### REQ-231 — Modal de habilidade em etapas

Altera o REQ-201.

- **Dado** "Adicionar habilidade" ou "Editar habilidade", **então** o stepper tem quatro etapas: "Descrição"; "Uso" (identificador, executável, forma, alvo, momento de uso, um embaixo do outro); "Números e custo" (poder, recarga, usos por turno, elemento e o custo da habilidade, com a opção "Sem custo"); "Efeitos" (cada ativação num bloco com os próprios custos, "Limpar" e "Remover").
- **Dado** um campo ou uma lista de opções do modal, **então** os controles têm tamanho confortável, cada campo tem "?" e a opção escolhida tem um texto embaixo dizendo como funciona, um exemplo e onde afeta o jogo (citando o README).

#### REQ-232 — Tabelas compactas e "Ver" limpo

Altera o REQ-225.

- **Dado** uma tabela de lista do formulário, **então** as colunas se ajustam ao conteúdo, sem esticar.
- **Dado** "Ver" numa linha, **então** abre um modal só de leitura com cada campo preenchido e o valor logo abaixo, sem os controles do formulário.

#### REQ-233 — Missão de zona em tabelas, com ajudas

- **Dado** a criação de uma Missão de Zona, **então** "Resumo", "Etapas da missão" e "Recompensas" têm "?" com o que são, um exemplo e o efeito no jogo.
- **Dado** "Etapas da missão" e "Recompensas", **então** cada uma é uma tabela (REQ-225) com "Adicionar", que abre um modal com o tipo e os campos complementares; a ordem muda pela alça de arrastar, e um "?" explica que a ordem é a de cumprimento (etapas) ou de entrega (recompensas).
- **Dado** o tipo de etapa ou de passo escolhido, e cada campo complementar, **então** há um texto do que é, como afeta o jogo e um exemplo, e cada campo complementar tem "?".

#### REQ-234 — Id da coleção visível

- **Dado** o nome de uma coleção no Editor (seletor, painel e cabeçalho da coleção), **então** o id aparece ao lado, menor e em fonte monoespaçada; no painel e no cabeçalho há "Copiar id".

### Revisão do autor de 2026-12-10 (FIXES)

- **REQ-235 — Ícones do frame.** Dada uma carta com frame completo, quando exibida, então o tipo aparece à esquerda do título, com fundo e tooltip por foco ou ponteiro. A linha inferior conserva os detalhes específicos da carta. Os ícones laterais existentes aparecem maiores, diretamente sobre a arte.
- **REQ-236 — Prévia e tabelas do editor.** Dado um formulário de carta, quando aberto, então as tabelas de habilidades e efeitos ocupam a largura disponível e a prévia fica centralizada, no maior tamanho que caiba na coluna e na altura visível, mantendo a proporção.
- **REQ-237 — Leitura de habilidades e Pico.** Dada uma carta com habilidade, efeito ou requisito de Pico, quando exibida, então a habilidade mostra o custo de Vigor ao lado do nome, os termos da descrição são destacados, incluindo forma, recarga e momento, e o tooltip do medalhão explica o requisito de Pico.
- **REQ-238 — Ampliação.** Dado o visualizador do editor, quando o usuário abre a ampliação, então uma sobreposição na área de cartas mostra a carta completa por padrão, com alternador para arte no canto inferior direito. O menu da grade oferece Editar carta, Visualizar arte (abre diretamente em arte) e Ampliar visualização. Esc fecha e devolve o foco.
- **REQ-239 — Ações de zona.** Dada uma carta de zona com ações, quando exibida, então as ações aparecem uma por linha, na ordem recebida, com rolagem vertical na caixa de texto quando necessário.
- **REQ-240 — Avisos e upload de capa.** Dado um fluxo do Editor de Conteúdo, quando produzir um aviso transitório, então ele aparece em toast. Criar e editar coleção permite pesquisar capas ou selecionar automaticamente o resultado do upload. Orientações de campo e resultados detalhados continuam disponíveis no contexto da operação.
- **REQ-241 — Origem da arte.** Dado um upload pelo formulário de carta, classe ou coleção com nome ou título e ID preenchidos, quando uma imagem nova for criada, então o backend registra os dois valores como origem. Reutilizar a imagem ou reenviar os mesmos bytes preserva a origem. Os seletores exibem e pesquisam alias de origem, ID de origem e ID da imagem, omitindo segmentos ausentes. Persistência e tratamento de uploads concorrentes dependem de acordo de contrato.
- **REQ-242 — Fundo e ajuda de item.** Dado um item, quando exibido no frame, então recebe o fundo da sua categoria, com a arte enviada centralizada acima. Uma montaria recebe da mesma forma o fundo de montaria (D-154). Uma imagem transparente deixa o fundo aparecer e uma arte opaca no formato da carta o cobre. O editor explica preço de estoque, lote e coleção do booster, com exemplos e o efeito no jogo.

- **REQ-243 — Revisão complementar das cartas e da navegação.** Atualiza os trechos correspondentes de REQ-176, REQ-235, REQ-237 e REQ-238.
  - **Dada** uma face de carta, **quando** exibida, **então** o tipo usa o tamanho do medalhão de Pico, a categoria recebe destaque com tooltip, o título e a caixa de texto usam vidro translúcido e o item omite a faixa que repetia sua categoria.
  - **Dada** uma habilidade, **quando** a face é exibida, **então** aparecem título, Vigor e Poder quando definidos, com os ícones de momento de uso restrito, recarga e forma. As descrições ficam no detalhe.
  - **Dada** uma carta, **quando** o usuário clica no visualizador ou escolhe **Ver informações da carta** no menu, **então** o popover apresenta o detalhe em seções com ajuda nos rótulos. A prévia do formulário e as cartas resumidas do jogo oferecem acesso ao mesmo detalhe.
  - **Dada** a mesa, **quando** o usuário arrasta pela arte ou usa a roda em qualquer ponto, **então** move a carta ou aplica zoom, respectivamente. A roda sobre o visualizador rola o painel quando há carta fixada.
  - **Dada** a ampliação, **quando** o usuário alterna para a arte, **então** vê a imagem inteira com a proporção preservada e mantém acesso à lista de coleções.
  - **Dada** uma habilidade executável que aceita Vigor, **quando** o usuário abre **Números e custo**, **então** pode informar **Vigor a pagar** usando o campo estruturado existente.
  - **Dada** uma página longa já rolada, **quando** o usuário aciona **Voltar ao topo**, **então** a área principal retorna ao início.

- **REQ-244 — Camada e conteúdo das informações da carta.** Complementa REQ-137 e REQ-243.
  - **Dada** uma carta com informações, **quando** abre o detalhe, **então** o popover mais largo fica acima das camadas da tela e prioriza a lateral com largura suficiente e maior espaço. Sem lateral disponível, usa o maior espaço acima ou abaixo. Se nenhuma posição oferecer altura legível, centraliza dentro da janela. Só o conteúdo excedente rola na vertical.
  - **Dado** o detalhe, **então** a raridade aparece em texto sem espaço reservado à arte, cada habilidade tem um card com seus campos e efeitos, e as ações de zona têm tooltip com descrição, impacto e exemplo.
  - **Dado** um tooltip no detalhe, **quando** recebe foco ou cursor, **então** aparece acima do popover sem alterar sua rolagem. Esc fecha primeiro o tooltip.
  - **Dada** uma carta de atributo, **então** os acessos às informações são omitidos. A caixa de título, categoria e etiquetas da face usa o mesmo vidro fosco da caixa de texto.
  - **Dada** a mesa do Editor, **quando** uma carta recebe clique esquerdo, **então** ela é fixada no visualizador. Clique direito ou o atalho de contexto abre o menu de ações rápidas.

- **REQ-245 — Layout e visões da carta de evento aleatório.** Atualiza o REQ-13 para `randomEvent` (D-125).
  - **Dada** uma carta `randomEvent`, **então** ela não tem a caixa de texto inferior. A arte fica evidente sob uma camada escura para leitura em todas as visões. Na ordem: ícone da categoria e título, ambientação, requisitos, limiar de fuga ou "Sem fuga", bloco "Coisa boa" e bloco "Coisa ruim". O conteúdo que exceder a carta rola na vertical.
  - **Dada** uma referência a carta no Editor, **quando** o desfecho aparece, **então** a miniatura e o nome vêm da carta pelo ID, inclusive em rascunho, com quantidade quando múltipla. Fora do Editor usa-se o catálogo.
  - **Dada** uma recompensa com informações de carta no Editor, **quando** o usuário clicar na miniatura, **então** abre o popover do REQ-244 para a carta correspondente, inclusive em rascunho, mantendo o evento selecionado.
  - **Dado** qualquer desfecho com passos, **então** eles ficam em uma fileira com rolagem horizontal fina e independente apenas quando excederem a largura. Título e descrição ficam fora da rolagem horizontal.
  - **Dado** um requisito `attributes`, **então** cada atributo aparece como ícone com "× {n}" e os símbolos quaisquer como o ícone do REQ-246. Os demais requisitos e os de eventos sem regras executáveis aparecem como texto.
  - **Dado** um desfecho com passos, **então** "receber" e "buscar" carta aparecem como miniatura da arte (ou ícone da categoria) com o nome abaixo, e "comprar recompensas" como o ícone de recompensa com "{n} recompensa(s)". Efeitos ficam em texto.
  - **Dada** a visão de edição (laboratório, Editor, visualizador e prévias), **então** todos os blocos aparecem.
  - **Dada** a visão in-game (painel do evento), **então** aparecem ambientação e requisitos. Com resultado `requirementsMet`, aparece só "Coisa boa"; com `gaveUp`, `escapeFailed` ou `timedOut`, só "Coisa ruim"; sem resultado ou com `escapeSucceeded`, nenhum desfecho.
  - **Dado** o desfecho revelado, **então** ele entra com animação, desligada com movimento reduzido.
- **REQ-246 — Ícone de símbolos quaisquer.** Complementa REQ-213.
  - **Dado** um requisito com símbolos quaisquer, **então** aparece um ícone circular cinza com aparência 3D, feito pelo frontend, com a quantidade no centro, nome acessível "{n} símbolos quaisquer" (singular "1 símbolo qualquer") e tooltip. O mesmo ícone acompanha o campo "Símbolos quaisquer" do editor.
- **REQ-247 — Ícones nos efeitos dos desfechos.** Atualiza o REQ-245 ("Efeitos ficam em texto") (D-126).
  - **Dado** um passo `effect` em "Coisa boa" ou "Coisa ruim" em que **todas** as ações (`activation`) estão na tabela abaixo, **então** o passo mostra um ícone por ação, com o rótulo de valor embaixo, e não mostra o texto do efeito. Com cursor ou foco, um tooltip (REQ-137) mostra o texto do efeito (`effect.text`). O nome acessível é "{nome}: {rótulo}" ou só "{nome}" quando não há rótulo.
  - **Dado** um passo `effect` com alguma ação fora da tabela, **então** ele continua em texto centralizado, como no REQ-245.
  - **Dado** o rótulo, **então** ele usa só os valores recebidos, sem cálculo. "+n" para valor positivo e "−n" para negativo. A seta `positive` (verde, para cima) ou `negative` (vermelha, para baixo) fica no canto do ícone só onde a tabela indica.
  - Ações com ícone (modificadores, atributos e tipos de carta usam os ícones que já existem):

    | Ação | Ícone | Rótulo | Seta |
    |---|---|---|---|
    | `gainGold` / `loseGold` | ouro | "+{amount}" / "−{amount}" | ▲ / ▼ |
    | `heal` | vida | "+{amount}" | ▲ |
    | `loseLife` | vida | "−{amount}" ou "−½" (`halfHealth`) | ▼ |
    | `gainBaseHealth` | vida | "+{amount} máx." | pelo sinal |
    | `reviveAlly` | vida | — | — |
    | `recoverHealPercentOverride` | vida | "{percent}%" | — |
    | `gainPeak` | Pico | "+{amount}" | pelo sinal |
    | `keepPeakOnKnockout` | Pico | — | — |
    | `restoreVigor` | Vigor | "+{amount}" | pelo sinal |
    | `actionPointsBonus` | pontos de ação | "+{amount}" | pelo sinal |
    | `actionPointsOverride` | pontos de ação | "= {value}" | — |
    | `moveDistanceBonus` | movimento | "+{zones}" | pelo sinal |
    | `modifierFlat` | o do modificador, um por mudança | "+{amount}" | pelo sinal |
    | `modifierPercent` | o do modificador, um por mudança | "+{percent}%" | pelo sinal |
    | `zeroModifiers` | o do modificador, um por modificador | "= 0" | — |
    | `attributeValueMultiplier` | o do atributo | "×{factor}" | — |
    | `drawCards` | seleção de atributo | "+{count}" | ▲ |
    | `searchAttribute` | seleção de atributo | "{count}" | — |
    | `discardHandCards` | descarte, um por item de `requirements` | "−{count}" | ▼ |
    | `millDeck` | descarte | "−{count}" | ▼ |
    | `handToDeckTop`, `returnDiscardToDeckTop` | baralho de atributos | "{count}" | — |
    | `loseMount` | tipo montaria | — | — |
    | `breakEquipment`, `abandonOwnEquipment`, `repairEquipment` | tipo equipamento | — | — |
    | `offerResourcesAsEffect` | tipo item | — | — |
    | `skipEventBackfire` | tipo evento aleatório | — | — |
    | `moveToZoneOfType`, `teleportToRespawn` | tipo zona | — | — |

- **REQ-248 — Ícones de recursos pela interface.** Atualiza o REQ-142 (D-126).
  - **Dado** o HUD, **então** a faixa de status (REQ-142) troca os símbolos ◉ ▲ ✦ pelos ícones de ouro, vida, Pico e Vigor, e o relógio da vez (REQ-144) mostra o ícone de pontos de ação junto ao número.
  - **Dado** o painel do evento aleatório, **então** os requisitos de ouro e Vigor, os mínimos de Pico e Vigor, os recibos (ouro, vida, Vigor), a variação de Pico, o custo e o gasto de Vigor da fuga mostram o ícone do recurso antes do texto.
  - **Dado** o painel de combate, **então** vida e Vigor das partes, o custo de Vigor das habilidades, o custo da fuga e o resumo (Pico, Vigor, ouro) mostram o ícone do recurso antes do texto.
  - **Dados** o mercado e o cofre, **então** o ouro da bolsa, o ouro do cofre e o campo de guardar e retirar ouro mostram o ícone de ouro antes do texto.
  - **Dado** um ícone ao lado de texto que já diz o recurso, **então** o ícone continua com o tooltip do REQ-249, e o texto e o nome acessível existentes não mudam.
- **REQ-249 — Tooltip dos ícones de recurso.** Complementa o REQ-03 e o REQ-137.
  - **Dado** um ícone de recurso fora de um efeito (REQ-248), **quando** o cursor ou o foco chega a ele, **então** o tooltip mostra o nome do termo em destaque e quatro partes curtas, nesta ordem: "O que é", "O que faz", "Exemplo" e "No jogo". Os termos são `gold` (Ouro), `health` (Vida), `peak` (Pico), `vigor` (Vigor), `actionPoints` (Pontos de ação), `moveDistanceBonus` (Movimento extra) e `attributeDeck` (Baralho de atributos).
  - Os textos das quatro partes são escritos pelo autor e todos os sete termos os têm (D-130).
- **REQ-250 — Rodada e Limiar de fuga com destaque.** Complementa o REQ-223 e o REQ-245.
  - **Dado** um texto da carta com "Rodada", "Rodadas", "rodada" ou "rodadas" como palavra inteira, **então** a palavra aparece com o destaque de termo e o tooltip "Termina quando todos os jogadores jogaram sua vez uma vez." (README 2.1). Os outros termos continuam reconhecidos só pelo nome com a inicial maiúscula.
  - **Dado** uma carta de evento aleatório com limiar de fuga N, **então** a linha abaixo dos requisitos mostra "Limiar de fuga: N", com "Limiar de fuga" em destaque e o tooltip "Valor que o total da rolagem de fuga precisa superar para escapar do evento.". "Sem fuga" continua sem destaque.
- **REQ-251 — Regras executáveis dos eventos em tabela com etapas.** Altera o REQ-225 e o REQ-231 para as listas de eventos (D-132).
  - **Dado** o formulário de evento aleatório com "Usar regras executáveis" marcado, **então** "Requisitos executáveis", "Passos da coisa boa" e "Passos da coisa ruim" são tabelas (REQ-225, REQ-232), como "Habilidades" e "Efeitos": coluna "Ações" com "Ver", "Editar" e "Remover", alça de arrastar para reordenar, e "Como importar" ("?"), "Importar JSON" e "Adicionar" acima. O mesmo vale para "Passos da vitória" e "Passos da derrota" do evento de combate. "Subir" e "Descer" saem.
  - **Dado** "Requisitos executáveis", **então** as colunas são "Identificador", "Texto", "Tipo" e "Detalhe"; **quando** o autor clica em "Adicionar" ou "Editar", **então** abre um modal em duas etapas: "Descrição" ("Identificador do requisito" e "Texto do requisito") e "Configuração" ("Tipo de requisito" e os campos do tipo).
  - **Dado** uma lista de passos, **então** as colunas são "Tipo" e "Detalhe"; **quando** o autor clica em "Adicionar" ou "Editar", **então** abre um modal em duas etapas: "Tipo" ("Tipo de passo") e "Configuração" (os campos do tipo).
  - **Dado** a etapa "Configuração", **então** um resumo à direita lista os campos preenchidos como "rótulo: valor", o mesmo texto da coluna "Detalhe" (como "Recompensas" da missão, REQ-233). Nada é calculado.
  - **Dado** "Ver", **então** abre o modal só de leitura com os campos das colunas da tabela, cada um com o valor logo abaixo (REQ-232). **Dado** "Importar JSON", **então** aceita um requisito ou passo no formato do contrato, com exemplo em "Como importar".
  - **Dado** uma etapa inválida, **então** "Avançar" fica desabilitado, como no modal de efeito; "Concluir" grava o item na mesma posição da lista.
- **REQ-252 — Layout da carta de evento de combate.** Atualiza o REQ-13 para `combatEvent` e estende o REQ-245 a ela (D-133).
  - **Dada** uma carta `combatEvent`, **então** ela não tem a caixa de texto inferior nem a faixa rolante de estatísticas do inimigo. O corpo fica sobre a arte, como no REQ-245. A ordem é ícone da categoria e título, subtítulo "Criatura · Categoria" (sem mudança), ambientação, um bloco por inimigo, limiar de fuga ou "Sem fuga" (REQ-250), bloco "Coisa boa" e bloco "Coisa ruim". O conteúdo que exceder a carta rola na vertical.
  - **Dado** o bloco de um inimigo, **então** ele mostra "{count}× {name}" (só o nome quando `count` é 1). Abaixo vem uma grade de duas colunas com os 7 modificadores na ordem do CONTRATO §2.3, inclusive os de valor zero, cada um com o ícone de `modifierIcons`, o nome com destaque de termo e o valor recebido. Quando `vigor` não for nulo, o Vigor entra na grade. Depois vêm as habilidades e os efeitos do inimigo.
  - **Dados** os blocos "Coisa boa" e "Coisa ruim", **então** eles têm o mesmo visual e o mesmo comportamento do REQ-245 e do REQ-247: passos com ícones, texto do desfecho e animação de revelação desligada com movimento reduzido.
  - **Dada** a visão de edição (laboratório, Editor, visualizador e prévias), **então** os dois desfechos aparecem. **Dada** a visão in-game com o resultado do combate vindo do backend, **então** `victory` mostra só "Coisa boa", `defeat` mostra só "Coisa ruim", e `escaped` ou nenhum resultado não mostram desfecho.
  - **Dada** uma carta `combatEvent` fora do modo compacto, **então** o canto superior direito mostra uma fileira por inimigo, na ordem de `enemies`. Cada fileira tem um ícone por tipo, a vida, o comportamento e o elemento quando houver. Cada ícone fica sobre uma base no estilo do medalhão de Pico (REQ-220). Só a base da vida mostra número, o valor de `health`.
  - **Dado** o ponteiro ou o foco sobre um ícone do canto, **então** o tooltip mostra o nome dele: o tipo ("Humanoide"), "Vida 58", o comportamento ("Caçador") ou o elemento ("Fogo"). Com mais de um inimigo, o texto começa pelo nome do inimigo, como "Bruxa do Mangue: Caçador". Cada ícone tem nome acessível igual ao tooltip.
  - **Dado** que o autor ainda não entregou as artes, **então** os ícones de tipo, comportamento, elemento e vida usam os emojis provisórios de `docs/ICONES-DE-COMBATE.md` (§1, §2, §4 e ❤️ da §5). Depois, cada emoji será trocado pela arte correspondente, sem mudança de comportamento.
- **REQ-253 — Carta de combate no painel e no relatório de combate.** Complementa o REQ-252 (D-134).
  - **Dado** um combate em andamento, **então** o painel de combate mostra a carta do encontro (`combat.card`) na moldura PSX, na visão in-game, à esquerda do palco, com o cabeçalho e a ordem de combate à direita (REQ-311), sem "Coisa boa" nem "Coisa ruim".
  - **Dado** o relatório de combate com resultado, **quando** a carta `result.cardId` estiver no catálogo, **então** ele mostra a carta na visão in-game com o desfecho decidido pelo backend: `victory` mostra só "Coisa boa", `defeat` só "Coisa ruim" e `escaped` nenhum. A linha "{Resultado} · {causa}" continua acima da carta. **Quando** a carta não estiver no catálogo, **então** o relatório aparece como hoje, sem carta.
  - **Dado** o chefe final com o relatório oculto (comportamento atual), **então** nada muda.
- **REQ-254 — Carrossel de inimigos na carta de combate.** Atualiza o REQ-252 (blocos e fileiras de ícones por inimigo) (D-135).
  - **Dada** uma carta `combatEvent` com 2 ou mais inimigos em `enemies`, fora do modo compacto, **então** o corpo mostra um inimigo por vez: o bloco do inimigo (nome, grade de modificadores, habilidades e efeitos) e, no canto superior direito, só a fileira de ícones desse inimigo. Título, subtítulo, ambientação, limiar de fuga ou "Sem fuga" e os blocos "Coisa boa" e "Coisa ruim" ficam fixos. Ao abrir, aparece o primeiro inimigo de `enemies`.
  - **Dado** o carrossel, **então** dois botões de seta ficam sobre as laterais da moldura, na altura do bloco do inimigo, com nomes acessíveis e tooltip "Inimigo anterior" e "Próximo inimigo". **Quando** o jogador clica em "Próximo inimigo" no último inimigo, **então** volta ao primeiro; "Inimigo anterior" no primeiro vai ao último (carrossel infinito). Os botões funcionam por teclado, com foco visível.
  - **Dada** a troca de inimigo, **então** o bloco desliza na direção da seta (estilo PSX, sem bloquear a entrada); com movimento reduzido, a troca é imediata. O bloco visível tem nome acessível "Inimigo {n} de {total}: {name}". Não há indicador visível de posição.
  - **Dada** uma carta com 1 inimigo, **então** não há setas e o layout é o do REQ-252.
  - **Dado** o Vigor na grade de modificadores (REQ-252), **então** o ícone fica na mesma coluna e no mesmo tamanho dos ícones dos modificadores, na linha do rótulo "Vigor" e do valor.
- **REQ-255 — Desfechos opcionais na carta de combate.** Atualiza o REQ-252, o REQ-253 e a D-45 (README 14.1 e B.26 AA2; CONTRATO 1.92, aditivo FEAT-13 / FEAT-20) (D-137).
  - **Dada** uma carta `combatEvent` com um desfecho vazio (`text` vazio e sem passos), **então** o bloco desse desfecho não aparece em nenhuma visão: nem na edição, nem na in-game com o resultado (`victory` sem coisa boa ou `defeat` sem coisa ruim não mostram bloco).
  - **Dado** o formulário de evento de combate, **então** "Coisa boa" e "Coisa ruim" podem ficar em branco sem desabilitar "Salvar rascunho"; em branco e sem passos, o desfecho é gravado como `{ "text": "", "steps": [] }`. Texto em branco com passos mostra o erro do backend no campo (`CONTENT_INVALID`, caminho `goodOutcome.text` ou `badOutcome.text`). No evento aleatório os dois continuam obrigatórios.
- **REQ-256 — Ícones compostos no canto da carta de combate.** Atualiza o REQ-252 e o REQ-254 (D-138).
  - **Dado** um ícone do inimigo cujo glifo junta dois símbolos (ex.: caçador, tóxico, constructo, aberração, suporte), **então** ele ocupa o mesmo encaixe quadrado dos ícones simples: o primeiro símbolo no centro e o segundo como selo menor sobreposto no canto inferior direito. Nome acessível e tooltip não mudam.
  - **Dada** a fileira de ícones, **então** todos os encaixes têm a mesma largura e a mesma base, alinhados na mesma linha; só a vida mostra número. Os ícones nunca se sobrepõem entre si, na grade de cartas e na prévia do Editor.
  - **Dado** o cabeçalho, **então** o título mantém uma largura mínima e, se não couber, desliza (marquee); se a fileira não couber ao lado do título, os ícones quebram em mais de uma linha alinhada à direita.
- **REQ-257 — Ícones na linha do inimigo, rolagem e informações da carta de combate.** Atualiza o REQ-252, o REQ-254, o REQ-256 e o REQ-244 (D-139).
  - **Dada** uma carta `combatEvent` fora do modo compacto, **então** a fileira de ícones de cada inimigo sai do cabeçalho e fica na mesma linha do nome do inimigo, alinhada à direita do bloco, numa linha só (se faltar espaço, quem quebra é o nome); a vida vem primeiro, depois os tipos, o comportamento e o elemento. No carrossel (REQ-254), a fileira acompanha o inimigo visível. O título da carta ocupa o cabeçalho inteiro.
  - **Dada** uma carta na moldura PSX com corpo que rola, **quando** rola até o fim, **então** o último bloco termina com a mesma margem que o primeiro tem no topo, sem encostar na moldura.
  - **Dado** o popover de informações de uma carta de combate, **então** "Limiar de fuga", "Criatura", "Categoria", "Elemento", "Vigor", "Comportamento" e, em cada habilidade, "Vigor", "Poder", "Forma", "Momento de uso", "Recarga", "Usos por turno", "Alvo" e "Elemento" têm o destaque e o tooltip do glossário (REQ-03), com os textos de `termCatalog`.
  - **Dada** uma habilidade no popover, **então** ela aparece numa tabela de duas colunas (termo | valor), com o nome no título e a descrição logo abaixo.
  - **Dado** o popover de informações, **quando** abre, **então** entra com um leve deslocamento e esmaecimento, com sombra e realce de borda; com movimento reduzido, aparece sem animação.
- **REQ-258 — "Vez" com destaque.** Complementa o REQ-223 e o REQ-250 (D-140).
  - **Dado** um texto exibido com `TermText` (efeitos, habilidades, coisa boa e coisa ruim dos eventos, no popover de informações e no visualizador do Editor) com "vezes suas" ou "vez sua" como palavras inteiras, **então** o trecho aparece com o destaque de termo e o tooltip "Conta as vezes de jogar de quem recebeu o efeito: ele dura esse número de vezes dessa pessoa." (README 2.1, 13.4). Exemplo: em "A dificuldade de fuga aumenta em 2 por 2 vezes suas.", só "vezes suas" ganha destaque.
  - **Dado** "vez" ou "vezes" sem "sua(s)" logo depois (por exemplo "duas vezes", "na vez dele"), **então** não há destaque.
- **REQ-259 — Popover de informações horizontal.** Atualiza o REQ-257 (D-140).
  - **Dado** o popover de informações de qualquer carta, **então** a largura é a menor entre 60rem e a largura da janela menos 16px, e a altura máxima continua a da janela menos 16px.
  - **Dado** o popover de uma carta `combatEvent` com pelo menos 48rem de largura, **então** o conteúdo fica em duas colunas: à esquerda o texto do evento (sabor, coisa boa, coisa ruim, limiar de fuga e passos) e à direita os inimigos (ficha, modificadores e habilidades). **Dado** o popover de um equipamento com habilidades, **então** os dados ficam à esquerda e as habilidades à direita. As demais cartas ficam numa coluna.
  - **Dada** a lista de modificadores de um inimigo no popover, **então** ela aparece numa grade de duas colunas.
  - **Dado** menos de 48rem de largura disponível, **então** tudo volta a uma coluna, na ordem atual.
  - **Dado** o popover mais largo numa janela em que a lateral da carta de origem não comporta a largura, **então** vale o REQ-244 (maior espaço acima ou abaixo, depois centralizado) e ele não cobre a carta de origem. A medida de "48rem" usa o `rem` da tela (14 a 20px, `index.css`), e o popover entra com leve escala, então os testes medem depois que a posição estabiliza.
- **REQ-260 — Legibilidade dos desfechos.** Atualiza o REQ-245, o REQ-247 e o REQ-254 (D-141).
  - **Dados** os passos de "Coisa boa" ou "Coisa ruim" (evento aleatório e de combate), **então** os elementos da linha ficam separados por 1.75em (antes 1em), nos dois blocos.
  - **Dado** um passo de efeito sem ícone (texto), **então** o texto fica centralizado, com largura máxima de 80% do bloco e margens laterais iguais.
  - **Dado** o passo `drawRewards` com N cartas, **então** o ícone do deck de recompensas (D-143) aparece com o rótulo "N do deck de recompensas" (N = 1 inclusive), e "deck de recompensas" tem destaque de termo com o tooltip "Deck da zona com as cartas de recompensa. Cada tipo de zona tem o seu, e os efeitos compram dele." (README 3.4; glossário `rewardDeck`, CONTRATO §2.2).
  - **Dado** o efeito `loseMount`, **então** o ícone de montaria tem a seta vermelha para baixo (tendência negativa). Quebrar, abandonar e consertar equipamento não mudam.
  - **Dado** o efeito `drawCards` com N cartas, **então** o ícone é o do "Baralho de atributos" com a seta verde e o rótulo "+N"; o nome acessível é "Baralho de atributos: +N" e o tooltip continua o texto do efeito.
  - **Dado** um ícone de Vigor dentro dos ícones de efeito, **então** o desenho aparece 1.5× maior que hoje, sem mudar o tamanho do encaixe; fora dos efeitos o Vigor não muda.
  - **Dado** um glifo de modificador sobre fundo escuro (ícones de efeito nos desfechos e o `ModifierIcon`, cujo véu é escuro), **então** ele aparece clareado (brilho e contraste maiores) com um contorno claro de 1px. Sobre fundo claro o glifo fica sem filtro (hoje não há esse caso).
- **REQ-261 — Subtítulo do evento de combate sem tooltip.** Atualiza o REQ-13 (D-141).
  - **Dada** uma carta `combatEvent`, **quando** o mouse passa ou o foco chega ao subtítulo (inimigo · categoria), **então** nenhum tooltip aparece. O ícone de tipo no cabeçalho mantém sua ajuda. Nas demais cartas o tooltip do subtítulo continua.
- **REQ-262 — Ajustes do evento de combate e dos desfechos.** Atualiza o REQ-254, o REQ-257 e o REQ-260 (D-142).
  - **Dado** o popover de informações de uma carta `combatEvent`, **então** no bloco de cada inimigo o campo "Comportamento" aparece logo depois de "Elemento" (ou de "Categoria", sem elemento), antes de "Vida".
  - **Dado** um texto de desfecho com "recompensa da zona" ou "recompensas da zona", **então** o trecho tem destaque de termo com o tooltip de `rewardDeck` (REQ-260).
  - **Dado** um texto com "deck de atributos", **então** o trecho tem destaque de termo (`attributeDeck`) com o tooltip "Deck de cada jogador com as cartas de atributo. Você compra dele para a mão, e as cartas da mão pagam requisitos e custos e reforçam ataques." (README 2 e 19.3; CONTRATO §2).
  - **Dado** o bloco "Coisa ruim" (ou "Coisa boa") por último no corpo com rolagem, **então** a borda tracejada de baixo aparece inteira.
  - **Dados** os ícones da linha do inimigo, **então** cada rótulo (tooltip e nome acessível) segue "Propriedade: valor": "Vida: N", "Tipo: X", "Comportamento: X", "Elemento: X", sem o nome do inimigo; o nome fica no rótulo da fileira. Tipo e elemento de mesmo nome (ex.: Dracônico) continuam como dois ícones.
  - **Dada** uma carta `combatEvent` com mais de um inimigo, **então** na face o nome de cada inimigo vem precedido do índice "#n" (1 a N, na ordem do backend), ex.: "#1 Galinha de Estopim"; com um inimigo, sem índice. O popover não muda.
  - **Dado** um passo de efeito sem ícone na linha dos desfechos, **então** ele fica centralizado também na vertical em relação aos outros elementos.
  - **Dados** os passos de "Coisa boa" ou "Coisa ruim", **então** os elementos da linha ficam separados por 1em (antes 1.75em, REQ-260).
- **REQ-263 — Leitura da carta de equipamento e das habilidades.** Atualiza o REQ-237, o REQ-243, o REQ-257 e o REQ-260 (D-144).
  - **Dada** uma carta de equipamento com restrição de classe, **então** a face mostra "Apenas a classe {X} pode usar este equipamento." com uma classe, ou "Apenas as classes {X}, {Y} e {Z} podem usar este equipamento." com duas ou mais (vírgulas e "e" antes da última), com o destaque do termo "classe"/"classes" (os nomes das classes não são termos do glossário); **sem** restrição, o texto não aparece.
  - **Dado** um efeito com marcação (`mark` buff ou debuff) em qualquer carta, **então** a face não mostra "[Buff]" nem "[Debuff]": mostra só o texto do efeito, e cada número com sinal do texto (ex.: "+8", "-3", "+20%") fica verde no buff e vermelho no debuff; o resto do texto fica na cor normal. Efeito sem número com sinal fica sem cor. A polaridade dos efeitos de zona ("[Positivo]"/"[Negativo]") não muda.
  - **Dada** uma habilidade na face de qualquer carta, **então** o texto da habilidade aparece num parágrafo próprio logo abaixo da linha do título (nome, Vigor, Poder e ícones), com destaque de termos.
  - **Dada** uma carta de equipamento refinável, **então** a caixa "Refino" mostra "[Refino] Até +{N}" (atualizado pelo REQ-272), a nota "Materiais por tentativa" e cada material como miniatura igual às recompensas de "Coisa boa"/"Coisa ruim" (REQ-260): como nas recompensas, a imagem abre o popover de informações da carta do material no Editor, e o rótulo embaixo é "{quantidade}× {nome}". No Editor, nome e imagem vêm do rascunho da coleção (como as recompensas, `EditorRewards`); o id só aparece se a carta não existir.
  - **Dada** a coluna de modificadores na lateral da carta de equipamento, **então** cada ícone aparece sem o quadro de fundo, cerca de 1,5× o tamanho atual, com o filtro de destaque do REQ-260 e o valor ao lado; tooltip e nome acessível não mudam.
  - **Dado** o editor de uma carta de equipamento, **então** as tabelas "Materiais" e "Slots" ocupam toda a largura do grupo que as contém.

### REQ-264 — Realinhar no laboratório e estado da cópia (FEAT-41)

- **Dado** o grupo Ferreiro do REQ-77, **quando** carregar a configuração, **então** mostrar "Realinhar — ouro" (`realignGold`, inteiro 0–1000000, padrão 50) e "Realinhar — limiar no D20" (`realignThreshold`, inteiro 0–21, padrão 10). Salvar e restaurar seguem o REQ-77. Indicar que 0 é automático e 21 é impossível.
- **Dadas** duas cópias da mesma carta, **quando** exibir o estado do REQ-79 ou a linha do ferreiro, **então** identificar "Principal: {modificador}" pelo índice `primaryModifierIndex` em `modifiers` da carta e acrescentar "Realinhado" só para `realigned: true`. Preservar a ordem da carta e os demais indicadores. Para estado legado, usar índice 0 e `false`. Exibir os valores de `effectiveModifiers` recebidos, inclusive com principal negativo.

### REQ-265 — Escolher o principal no ferreiro (FEAT-41)

- **Dado** um alvo equipado ou no inventário com oferta `realign`, **quando** abrir o ferreiro (REQ-80), **então** mostrar materiais, ouro e limiar da oferta (0 como "Automático"), seletor "Novo principal" e botão "Realinhar". Listar apenas `modifierIndexes` na ordem recebida, com nome e valor da carta, primeira opção selecionada. Com oferta nula ou na Oficina, omitir esses controles.
- **Dado** um alvo quebrado com oferta, **quando** montar o lote, **então** manter a escolha disponível e avisar "Inclua Consertar antes de Realinhar.". A ordem é validada pelo backend.
- **Dada** uma escolha, **quando** acrescentar a operação, **então** identificar alvo e novo principal na lista do REQ-81, incluir o ouro no total previsto e preservar a escolha ao mudar o seletor ou reordenar. Ao confirmar, enviar em `visitBlacksmith.operations` na posição final `{ operation: "realign", target, modifierIndex }` com o índice original da carta, inclusive quando a primeira opção corresponde ao índice 1.

### REQ-266 — Resultado e recusas de Realinhar (FEAT-41)

- **Dado** um 200, **quando** mostrar o resultado do REQ-81, **então** identificar equipamento e modificador por `cardId` e `modifierIndex`, ouro efetivo e resultado. Mostrar D20 e limiar quando houver rolagem. Priorizar `skipped` ("Ignorada", zero ouro) sobre falha. Sem rolagem e sem `skipped`, mostrar "Automático". Atualizar a cópia pelo grupo devolvido. Sucesso mantém o refino e muda o principal. Falha consome materiais e ouro e permite nova tentativa quando houver oferta.
- **Dado** um 409 com `operationIndex`, **quando** receber a recusa, **então** manter e marcar o item conforme REQ-81 e acrescentar à mensagem o texto correspondente. Para `realignNotAvailable`, "A Oficina não realinha.". Para `notRealignable`, "{nome} não pode ser realinhado.". Para `alreadyRealigned`, "{nome} já foi realinhado.". Para `modifierIndexInvalid`, "Escolha outro modificador principal.". Demais erros seguem o REQ-81.

### REQ-267 — Termos de resistência e imunidade a elemento

Estende o REQ-223.

- **Dado** um texto com destaque de termo (REQ-223) que contém "resistência" ou "imunidade" seguida de "a", "ao" ou "à" e de {Elemento}, com a inicial maiúscula ou minúscula e com {Elemento} entre os rótulos de elemento do glossário (ex.: "resistência a Gélido", "Imunidade ao Fogo", "resistência à Água"), **então** a expressão inteira recebe um só destaque de termo, com o tooltip da resistência ou da imunidade a elemento (README 19.2, Apêndice E17).
- **Dado** "Resistência" sozinha, sem "a {Elemento}" logo depois, **então** o destaque continua sendo o do atributo Resistência (`endurance`).
- **Dado** uma expressão com um nome que não é rótulo de elemento (ex.: "resistência a dor"), **então** só "Resistência" com inicial maiúscula ganha destaque, como antes; com minúscula, nada é destacado.

### REQ-268 — Correções de leitura da carta de equipamento

Atualiza o REQ-263 e estende o REQ-223 e o REQ-267 (D-147).

- **Dada** a caixa de texto de uma carta de equipamento na face, **então** as caixas aparecem nesta ordem: classes, habilidades, "Encantamento", "Efeitos", "Refino" e o flavor text.
- **Dada** a coluna de modificadores na lateral da carta de equipamento, **então** o valor fica na frente do ícone (por cima do glifo), no canto inferior direito, maior que antes, em negrito e com contorno escuro; todos os glifos ocupam a mesma altura visual (o de Esquiva, alto e estreito, não fica maior que os outros). Tooltip e nome acessível não mudam.
- **Dado** um equipamento com `blocksShield`, **então** a face e o popover de informações mostram "Não pode ser usado junto com um escudo." no lugar de "Bloqueia escudo".
- **Dada** uma habilidade, **então** a apresentação do alvo segue o REQ-272, que substitui a linha de alvo da D-147.
- **Dado** um efeito com `mark` (REQ-263), **então**, além dos números com sinal, as expressões "{N}% a mais", "{N}% mais" e "{N}% menos" ficam verdes no buff e vermelhas no debuff. Sem `mark`, nada fica colorido.
- **Dado** um texto com destaque de termo (REQ-223), **então** também ganham destaque e tooltip: "Turno de combate" (formas "turno", "turnos", "Turno", "Turnos", "turno de combate", "turnos de combate"; README 2.1), "Ciclo de combate" (formas "ciclo", "ciclos", "Ciclo", "Ciclos", "ciclo de combate", "ciclos de combate"; README 2.1), cada elemento do glossário pelo rótulo com inicial maiúscula (ex.: "Arcano"; tooltip com a descrição de README 16.2), "vulnerabilidade a {Elemento}" com "a", "ao" ou "à" e inicial maiúscula ou minúscula (README 13.3, Apêndice B AB3) , "metade do dano" (forma Área, README 17.4) e "desvantagem elemental" (inicial maiúscula ou minúscula; README 16.1; D-151). A expressão mais longa vence: "resistência a Fogo" continua um só termo.

### REQ-269 — Amplificar na face da carta (FEAT-42)

Estende o REQ-263 e o REQ-268 (D-148).

- **Dada** uma habilidade executável com `amplify` não nulo, **então** a face mostra `amplify.text`, copiado do backend, no **mesmo parágrafo** do texto da habilidade, logo depois dele e separado por um espaço (atualizado pela D-150); "Amplificar" e "amplificar" têm destaque e tooltip do termo `amplify` (README 17.2, regra 8). Sem `amplify` (ou `null`, ou habilidade legada), nada aparece.
- **Dado** o popover de informações da carta, **então** o mesmo parágrafo único (texto da habilidade seguido de `amplify.text`) aparece na habilidade correspondente.

### REQ-270 — Usar habilidade amplificada (FEAT-42)

Estende o uso de habilidade em combate e fora dele (FEAT-13, FEAT-18) (D-148).

- **Dada** uma opção de habilidade (`combat.abilities` ou `usableAbilities`) com `amplify` não nulo, **quando** o jogador for usá-la, **então** mostra `amplify.text`, um seletor "Unidades de Amplificar" de 0 a `payableUnits` (padrão 0) e "Máximo: {maxUnits}". Com `payableUnits` 0, o seletor fica desabilitado em 0 e a habilidade continua usável.
- **Dadas** `units` > 0 e um `unitPaymentCosts` do tipo `handCards`, **então** mostra uma caixa por cópia de `eligibleCopyIds` (nome e número da cópia) e só permite confirmar com `count` × `units` cópias marcadas; cópias marcadas para o custo normal ficam indisponíveis para o Amplificar. Custos `automatic` (vida, ouro) mostram só o `text`. O frontend não filtra por atributo nem calcula o ganho.
- **Quando** confirmar com `units` > 0, **então** envia `amplify: { units, payment }` junto do pedido de habilidade (com `payment.handCards` só se houver cópias escolhidas); com 0, envia o pedido sem `amplify`, igual a antes.
- **Dado** `combatAbilityUsed` com `amplifiedUnits` > 0, **então** o registro do combate diz "{nome da habilidade} amplificada {N}×".
- **Dada** uma recusa (`notAmplifiable`, `amplifyUnitsExceeded`, `notEnoughAmplifyCost`, `paymentInvalid`), **então** mostra a `message` do backend e preserva o estado e a escolha, como nas demais recusas de combate.

### REQ-271 — Amplificar no editor de habilidade (FEAT-42)

Estende o fluxo em etapas de habilidade do editor (D-95) (D-148).

- **Dada** a etapa "Números e custo" de uma habilidade de equipamento ou montaria que não seja Passiva, **então** existe a seção opcional "Amplificar" com: custo de uma unidade (só descartar cartas da mão, doar vida ou pagar ouro, até 3 itens), "Máximo de unidades" (1 a 5), "Poder por unidade" (≥ 0), "Efeitos por unidade" (mesma lista de efeitos da habilidade) e "Texto do Amplificar". Desligada, grava `amplify: null`.
- **Dada** uma habilidade de inimigo ou Passiva, **então** a seção não aparece.
- **Dada** uma recusa `CONTENT_INVALID` do backend ao salvar, **então** o campo apontado em `details` é marcado com a mensagem, como nos demais campos do editor. A prévia da carta mostra o REQ-269.

### REQ-272 — Leitura das cartas

- **Dada** qualquer carta, **quando** o nome aparece, **então** seu centro vertical coincide com o do ícone, inclusive durante a rolagem.
- **Dada** uma habilidade, **quando** exibida na face ou no popover, **então** o cabeçalho omite o alvo e a descrição identifica quem recebe o efeito conforme a D-149.
- **Dados** habilidade e Amplificar, **quando** renderizados, **então** cada trecho (texto da habilidade e `amplify.text`, agora no mesmo parágrafo pela D-150) usa os termos, dicas e destaques numéricos dos efeitos conforme sua própria marcação.
- **Dado** um equipamento com essas seções, **então** [Encantamento], [Efeitos] e [Refino] aparecem em destaque em linhas próprias. [Encantamento] e [Refino] são termos do glossário, com tooltip; o título da caixa [Habilidades] também (termo Habilidade, 2026-12-18). [Efeitos] não é termo: recebe a mesma cor, sem tooltip.
- **Dada** a caixa [Refino], **então** o título e o limite ficam na mesma linha, "[Refino] Até +{N}", com o "+{N}" na cor de benefício. Com materiais, a nota "Materiais por tentativa" fica no canto inferior direito da caixa, em texto menor e discreto. Sem materiais, a caixa mostra "Materiais não definidos" e não mostra a nota.

### REQ-273 — Aba "Habilidades" no Editor (FEAT-43)

Lista global (README 17, B.29 AD1; CONTRATO FEAT-43). Global, como "Imagens" (REQ-156): fora das coleções.

- **Dado** o Editor de conteúdo, **então** há a aba "Habilidades" ao lado das coleções, com uma tabela paginada das habilidades de `GET /lab/content/abilities`: colunas "Nome", "Id", "Forma", "Elemento", "Momento", "Quem pode ter" ("Jogador", "Inimigo", "Ambos"), "Situação" ("Rascunho"/"Publicada"), "Em uso" (número de `usedByCount`) e "Ações".
- **Dado** a tabela, **então** há "Filtros" (mesmo painel do REQ da mesa de coleções) com "Buscar por nome ou id", "Situação", "Forma", "Elemento" (com "Sem elemento"), "Momento de uso", "Quem pode ter", "Classe", "Especialização", "Categoria", "Etiqueta", "Raridade" e "Em uso" ("Todas", "Em uso", "Sem uso"), e "Limpar filtros". Cada filtro vira o parâmetro da query; o frontend não filtra nada sozinho.
- **Dado** o rodapé da tabela, **então** mostra "{início}–{fim} de {total}", "Anterior", "Próxima" e "Por página" com 25 (padrão), 50 e 100. Mudar filtro ou tamanho volta à página 1.
- **Dado** "Ações" numa linha, **então** há "Ver" (popover do REQ-275), "Editar" (página do REQ-274), "Duplicar" e "Remover" (popover de confirmação do REQ-225). `CONTENT_IN_USE` mostra a mensagem e a lista de cartas de `details.usedBy`.
- **Dado** "Nova habilidade", **então** abre a página do REQ-274 vazia.

### REQ-274 — Página da habilidade (FEAT-43)

Substitui o modal em etapas de habilidade (REQ-231, REQ-271) por uma página. O `StepperModal` continua nos outros usos.

- **Dado** as rotas `/editor/habilidades/nova` e `/editor/habilidades/:abilityId`, **então** a página mostra, uma embaixo da outra, as seções "Descrição", "Uso", "Números e custo" (com "Amplificar", REQ-271) e "Efeitos", com os mesmos campos, ajudas "?" e textos de opção do REQ-231, e mais as seções "Quem pode ter" e "Restrições" (REQ-276). À direita, a prévia do parágrafo da habilidade como na face (REQ-269, REQ-272), fixa durante a rolagem.
- **Dado** "Quem pode ter" = "Inimigo", **então** "Amplificar" e as restrições de classe e de equipamento não aparecem (CONTRATO FEAT-43).
- **Dado** "Salvar rascunho" e "Publicar", **então** usam `POST`/`PUT` e `/publish`; `CONTENT_INVALID` marca os campos (REQ-229), inclusive `details.usedBy` como lista "Cartas afetadas". Saída com alterações não salvas pergunta "Sair sem salvar?".
- **Dada** a habilidade em uso, **então** o topo diz "Usada por {N} cartas: mudanças valem para todas." com a lista em "Ver cartas".

### REQ-275 — Escolha de habilidade por lista suspensa (FEAT-43)

Altera o REQ-225 na seção "Habilidades" do equipamento, da montaria e dos blocos de inimigo (evento de combate, etapa de missão e chefe final da Carta de Dimensão), e o encantamento `ability` do ferreiro na carta de zona.

- **Dado** "Adicionar" na seção "Habilidades" (ou o campo "Habilidade" de um encantamento de habilidade), **então** abre uma lista suspensa pesquisável com as habilidades de `GET /lab/content/abilities` com `fit*` tirados do formulário atual (categoria, etiquetas, raridade, classes e especializações do equipamento; `fitHolder=player` sem outros `fit*` na montaria; `fitHolder=enemy` em todo bloco de inimigo). Ela só mostra o que o backend devolveu. Já escolhidas não aparecem de novo.
- **Dado** um item da lista, **então** mostra nome, forma, elemento e situação, e dois botões: "Ver habilidade" (popover não modal com todos os campos em blocos — Descrição, Uso, Números e custo, Amplificar, Efeitos, Quem pode ter, Restrições — com rótulo e valor em pt-BR) e "Editar habilidade" (abre `/editor/habilidades/:abilityId` em nova aba). Ao voltar o foco para a aba da carta, a lista e as habilidades escolhidas são buscadas de novo.
- **Dada** a tabela "Habilidades" da carta, **então** cada linha mostra o nome e a situação da habilidade referenciada, com "Ver", "Editar" (nova aba) e "Remover" (tira só a referência); arrastar muda a ordem de `abilityIds`. Não há mais edição da habilidade dentro da carta.
- **Dada** uma habilidade em rascunho numa carta que vai ser publicada, **então** o erro do backend em `abilityIds.N` aparece na linha.
- **Dada** uma importação com substituição recusada com `CONTENT_INVALID` e `details.usedBy` (habilidade do arquivo que invalidaria cartas de fora dele), **então** a mensagem aparece com a lista "Cartas afetadas" (nome e coleção de cada uma).

### REQ-276 — Restrições da habilidade (FEAT-43)

- **Dada** a seção "Restrições" da página da habilidade, **então** tem "Quem pode usar" (seletor de classes e especializações do REQ-277, grava `classRestriction` e `specializationRestriction`) e "Onde pode ser colocada" com "Categorias", "Etiquetas", "Raridades" e "Classes do equipamento" (o mesmo seletor do REQ-277, grava `equipmentRestriction.classes` e `.specializations`). Cada um com "?" e o texto: "Preencha só o que quiser restringir. É preciso cumprir todos os itens preenchidos; dentro de cada um, basta um valor." (README 17.3).
- **Dada** a face e o popover da habilidade, **então** a restrição de uso por especialização segue o texto do REQ de restrição de classe (com os nomes das especializações). A restrição de equipamento só aparece no editor, nunca na face.

### REQ-277 — Classes e especializações agrupadas (FEAT-43)

Altera o campo "Restrição de classe" do equipamento (REQ-224) e vale para os seletores do REQ-276.

- **Dado** o seletor, **então** cada classe aparece com uma caixa de marcar e, logo abaixo e recuadas, as caixas das especializações dela (nomes vindos das classes do editor, `GET /lab/content/collections/:collectionId/classes` de todas as coleções).
- **Quando** marca a classe, **então** todas as especializações dela ficam marcadas; grava a classe em `classRestriction` e nenhuma especialização dessa classe em `specializationRestriction`.
- **Quando** desmarca uma especialização com a classe marcada, **então** a classe fica desmarcada e as especializações que continuam marcadas vão para `specializationRestriction`. Marcar todas as especializações sem marcar a classe grava só as especializações (classe sem especialização não equipa).
- **Quando** a classe está desmarcada e só algumas especializações marcadas, **então** a caixa da classe fica em estado misto (`aria-checked="mixed"`).
- **Dada** a face do equipamento, **então** o texto de restrição (REQ existente) lista as classes e, depois, as especializações com "{Especialização} ({Classe})".

### REQ-278 — Slot de habilidade no encantamento (FEAT-43)

Altera os REQs do encantamento no editor (REQ-225) e da carta (REQ-78).

- **Dado** o "Tipo" de um slot de encantamento no editor, **então** as opções são "Elemento", "Efeito" e "Habilidade", com o "?" atualizado (README 25.3).
- **Dado** um encantamento do ferreiro na carta de zona, **então** o tipo "Habilidade" mostra a lista suspensa do REQ-275 (`fitHolder=player`, sem outros `fit*`) e "Efeito" mostra só a lista de efeitos.
- **Dado** o bloco "Encantamento" da carta e a tela do ferreiro, **então** slots e encantamentos do tipo `ability` aparecem como "Habilidade" (termo com tooltip); as opções continuam vindo de `enchantOptions`.

### REQ-279 — «Enquanto esta habilidade contínua estiver ativa» na habilidade global (FEAT-43)

Altera a duração do efeito na seção "Efeitos" da página da habilidade (REQ-274). D-153.

- **Dada** uma habilidade cuja forma não é Contínua, **então** a "Duração do efeito N" oferece «Enquanto esta habilidade contínua estiver ativa», depois de «Habilidades usadas», sem campo extra. Escolher grava `{ kind: 'whileAbilityActive', cardId: null }`, e a prévia diz «… enquanto a habilidade contínua estiver ativa.».
- **Dada** uma habilidade de forma Contínua, **então** a opção não aparece (a duração da Contínua substitui a dos efeitos).
- **Dado** um efeito reaberto com `whileAbilityActive` (com `cardId` nulo ou com o id de uma carta, vindo da migração ou da importação), **então** a opção aparece selecionada mesmo que a forma tenha virado Contínua, e o `cardId` é gravado sem mudança até o autor trocar a duração.
- **Dado** o "?" da opção, **então** o texto é: "Dura enquanto uma habilidade Contínua da carta que usou esta habilidade estiver ativa. Se a carta não tiver uma Contínua ativa, o efeito acaba na primeira troca de turno."

### REQ-280 — Bloco do inimigo no popover de informações

Atualiza o REQ-262 (popover de uma carta `combatEvent`). D-155.

- **Dado** o bloco de um inimigo, **então** os tipos aparecem com rótulo: "Tipo: X" com um tipo e "Tipos: X, Y" com mais de um, no lugar da lista solta.
- **Dado** um inimigo com Vigor, **então** "Vigor N" aparece logo depois de "Vida N", antes dos modificadores.
- **Dado** o valor de "Comportamento", **então** ele tem destaque de termo e tooltip com o perfil (README 19.6): Agressivo "Ataca o jogador com menor Defesa e usa a habilidade de maior Poder disponível."; Defensivo "Ataca quem o atacou por último (se ninguém atacou, o jogador com menor Defesa) e prioriza buffs em si e habilidades Contínuas."; Suporte "Ataca o jogador com menor Defesa e prioriza curar ou fortalecer um inimigo aliado ferido; sem isso, age como o Agressivo."; Caçador "Ataca o jogador com menor vida atual e usa a habilidade de maior Poder disponível."

### REQ-281 — Saves em tabela paginada e ordenável

Atualiza o REQ-14. D-156. O backend filtra, ordena e pagina (CONTRATO §3, aditivo FEAT-05 de saves paginados); o frontend só envia a consulta e mostra a página recebida, na ordem recebida.

- **Dado** uma página com itens, **então** a seção mostra a tabela "Seus jogos" com as colunas "Grupo", "Personagens", "Situação", "Salvo em", "Criado em" e "Ações". Cada linha: `name` (cabeçalho da linha); os `characterNames` separados por ", "; a situação (REQ-14, REQ-96); `savedAt` e `createdAt` em data e hora (REQ-14); e, em "Ações", "Continuar" (exceto `frozen`, REQ-96) e "Abandonar" (REQ-17).
- **Dado** a tabela, **então** os cabeçalhos "Grupo", "Situação", "Salvo em" e "Criado em" são botões de ordenação; o padrão é "Salvo em" decrescente. **Quando** o jogador clica num cabeçalho que não é o atual, **então** a ordem passa a ser por ele, crescente em "Grupo" e "Situação" e decrescente em "Salvo em" e "Criado em"; clicar no atual inverte o sentido. O cabeçalho atual tem `aria-sort` (`ascending` ou `descending`). Mudar a ordem volta à página 1.
- **Dado** uma página com itens, **então** abaixo da tabela aparecem "{primeiro}–{último} de {total}", os botões "Anterior" (desabilitado na página 1) e "Próxima" (desabilitado na última página) e a seleção "Por página" com 10, 25 e 50 (padrão 10). Mudar "Por página" volta à página 1.
- **Dado** uma consulta nova em andamento (outra página, ordem ou filtro), **então** a página anterior continua na tela e a área de status mostra "Carregando jogos…" até a nova chegar.
- **Dado** uma página pedida além do fim (`items` vazio com `total` > 0, ex.: depois de abandonar o último save da última página ou uma URL antiga), **então** o app pede a última página que tem itens.
- **Dado** `total` 0, **então** a tabela e o rodapé não aparecem: sem filtro ativo, "Nenhum jogo salvo."; com algum filtro ativo, "Nenhum jogo encontrado.".

### REQ-282 — Filtros dos saves

D-156. Os filtros ficam acima da tabela, sempre visíveis, num grupo "Filtros de jogos".

- **Dado** a seção, **então** há os campos de busca "Grupo" e "Personagem", a seleção "Situação" ("Todas", "Em sessão", "Pausado", "Congelado"; padrão "Todas"), os campos de data "Salvo de" e "Salvo até" e o botão "Limpar filtros".
- **Quando** o jogador digita em "Grupo" ou "Personagem", **então** o texto é enviado 300 ms depois da última tecla, sem os espaços das pontas (`q` e `character`); campo vazio não envia o parâmetro. A comparação (contém, sem diferenciar maiúsculas e acentos) é do backend.
- **Quando** o jogador escolhe uma "Situação" diferente de "Todas", **então** o app envia `status` com o valor dela.
- **Quando** o jogador preenche "Salvo de" com o dia D, **então** o app envia `savedFrom` = início do dia D no fuso do jogador, em ISO 8601 UTC; "Salvo até" com o dia D envia `savedTo` = início do dia seguinte a D no fuso do jogador (o contrato trata `savedTo` como exclusivo, então o dia D entra inteiro). É só conversão de data, não regra do jogo.
- **Dado** qualquer mudança de filtro aplicada, **então** a consulta volta à página 1. **Quando** o jogador clica "Limpar filtros", **então** todos os filtros voltam ao padrão (ordem e "Por página" ficam) e a consulta volta à página 1.
- **Dado** `400` `PARTY_QUERY_INVALID` (ex.: "Salvo de" depois de "Salvo até"), **então** a área de status mostra a `message`, a tabela não aparece e os filtros continuam editáveis; outro erro §1.4, falha de rede ou resposta fora do contrato seguem o REQ-14.

### REQ-283 — Consulta dos saves guardada na URL

D-156. Na FEAT-48, vale também em `/jogar/campanha`, e a volta da partida é para a tela de onde se saiu (REQ-317).

- **Dado** a rota `/`, **então** filtros, ordem, página e tamanho ficam na query da URL: `q`, `character`, `status`, `from` e `to` (dias, `AAAA-MM-DD`), `sort`, `order`, `page` e `pageSize`. Valores padrão não aparecem na URL.
- **Quando** `/` abre (inclusive ao recarregar), **então** os campos, a ordem e a paginação refletem a query; um valor inválido (ex.: `status=x`, `page=0`, `pageSize=11`, data malformada) é ignorado e vale o padrão daquele parâmetro.
- **Dado** uma mudança aplicada (texto depois dos 300 ms), **então** ela cria uma entrada no histórico do navegador; **quando** o jogador usa "Voltar" do navegador, **então** a tabela volta à consulta anterior.
- **Dado** que o jogador chegou a `/grupo/:partyId` pelo "Continuar" da tabela, **quando** a tela volta a `/` ("Encerrar sessão", REQ-16; "Voltar ao início", REQ-16; "Continuar" do save congelado, REQ-96), **então** volta com a mesma query de antes, junto com a mensagem da área de status que já existia.

### REQ-284 — Novo jogo: fundo em movimento, troca de etapa e modal do avatar

D-157. Estende o REQ-212.

- **Dado** "Novo jogo", **então** a imagem de fundo (D-89) faz um zoom lento de 1,00 a 1,08 e volta, em ciclo de cerca de 30 s com suavização; com `prefers-reduced-motion`, fica parada.
- **Quando** o jogador troca de etapa, **então** o conteúdo da etapa nova entra com fade e um deslize curto (até 250 ms) no sentido da navegação; com `prefers-reduced-motion`, só troca. A animação nunca bloqueia cliques.
- **Quando** o jogador clica no círculo do avatar, **então** abre o modal "Avatar" com duas seções: "Escolher um avatar", uma grade de retratos redondos do catálogo (avatares do autor e os enviados por este jogador) com o nome abaixo de cada um e destaque no escolhido; e "Enviar do computador", uma área com o botão "Escolher arquivo" e os formatos aceitos ("PNG, JPEG ou WebP"). Escolher um retrato ou concluir o envio fecha o modal com o avatar escolhido. O erro do envio aparece dentro da seção de envio.

### REQ-285 — Novo jogo: apresentação da classe

D-157. Substitui o primeiro critério do REQ-213 e estende o REQ-218.

- **Dada** a etapa Classe, **então** a coluna esquerda (rolagem vertical sem barra visível) mostra, nesta ordem, para a classe selecionada: arte; nome; "Introdução" (`description`); "Atributos principais" (os de afinidade essencial e alta, cada um com a arte do atributo e o nome escrito abaixo); "Pontos fortes" e "Pontos fracos" (listas de frases vindas do backend); "Outras afinidades" (média e baixa, com o nível e ícones menores); o flavor text; "Especializações" (cartões como no REQ-213). Uma seção sem conteúdo não aparece.
- **Dado** qualquer ícone de atributo (`AttributeIcon`), **então** mostra a arte do atributo de `src/assets/attributes/` em vez da inicial; o nome continua como rótulo acessível e tooltip.
- **Dado** o formulário de classe no Editor, **então** há "Pontos fortes" e "Pontos fracos", listas editáveis de textos (como "Efeitos"); itens em branco não são enviados.

### REQ-286 — Novo jogo: ajuda e restauração da build

D-157. Estende o REQ-214.

- **Dada** a etapa Build, **então** acima do círculo aparece "Como montar: clique com o botão esquerdo num atributo para somar uma carta e com o botão direito para tirar. No teclado, Enter soma e Delete tira. O deck precisa de pelo menos o mínimo de cartas para criar o grupo." e, acima dos modificadores, "Modificadores base da classe. Passe o cursor para ver o efeito de cada um."
- **Dado** o círculo da Build, **então** cada botão mostra a arte do atributo com o brilho claro do REQ-260, e o contador da carta; os modificadores aparecem sem a moldura e com o mesmo brilho. Os ícones têm o mesmo tamanho aparente (a arte da Esquiva recebe escala própria). Fora da Build, os ícones não mudam.
- **Dados** "Salvar build", "Duplicar", "Atualizar com a build atual" e "Apagar", **quando** o cursor passa ou recebem foco, **então** um tooltip explica a ação: "Guarda a build atual neste navegador com o nome digitado.", "Cria uma cópia da build selecionada.", "Troca as cartas da build selecionada pelas da build atual." e "Apaga a build selecionada deste navegador.".
- **Quando** o jogador clica em "Restaurar padrão", **então** a build volta ao `starterDeck` da classe (vindo do backend), sem confirmação; o tooltip diz "Volta às cartas iniciais da classe.".

### REQ-287 — Retratos padrão e envio no Novo jogo

D-158. Complementa REQ-152, REQ-155, REQ-212 e REQ-284.

- **Dada** uma instalação nova com conteúdo padrão, **quando** o jogador abre a galeria de `/novo`, **então** vê os 12 retratos de `assets-src/avatars/` com seus nomes, na ordem do catálogo, sem cadastro manual. Cada imagem corresponde ao arquivo de origem. A galeria continua editável pelo Editor.
- **Dado** um catálogo existente, **quando** o conteúdo padrão for incorporado, **então** os uploads legítimos continuam disponíveis após os avatares da galeria. Só saem da galeria de jogo registros comprovadamente de teste, preservando referências de grupos existentes. Manter os casos de teste em ambiente isolado.
- **Dado** qualquer retrato disponível, **quando** o jogador o seleciona e escolhe outra classe, **então** o retrato continua selecionado e o grupo usa o mesmo `avatarId`, sem efeito nos atributos ou nas regras.
- **Dado** um PNG, JPEG ou WebP válido aceito pelo servidor, **quando** o envio termina com sucesso, **então** o modal fecha e o círculo exibe a imagem enviada. Ao reabrir a galeria e após recarregar a página e consultar o catálogo, a miniatura deve carregar. **Dado** um envio recusado, **então** o modal permanece aberto com o erro na seção de envio, sem criar uma opção vazia.

### REQ-288 — Novo jogo: classe enxuta e modal do avatar mais largo

**T-387 e T-413 (D-203):** a coluna esquerda traz nome, texto, trava, Atributos principais e Técnica de classe, com ajuda; as Especializações ocupam a direita. A trava da classe e a de cada especialização vêm prontas do catálogo e, sem o dado, não aparecem.

D-159. Substitui o primeiro critério do REQ-285 e altera o terceiro critério do REQ-284 quanto à largura.

- **Dada** a etapa Classe, **então** a coluna esquerda mostra, nesta ordem, para a classe selecionada: arte; nome; logo abaixo do nome, sem título próprio, o parágrafo da `description` (principais mecânicas e interações da classe); "Atributos principais" (essencial e alta, como no REQ-285) com um "?" de ajuda ao lado do título; "Pontos fortes" e "Pontos fracos"; o flavor text; "Especializações". "Introdução" e "Outras afinidades" não aparecem mais. Uma seção sem conteúdo não aparece.
- **Dado** o "?" ao lado de "Atributos principais" (`HelpBadge`, nome acessível "Ajuda: Atributos principais"), **quando** o cursor passa ou ele recebe foco, **então** aparece o tooltip: "Atributos principais são os que a classe usa melhor: o deck dela rende mais com cartas desses atributos. Você pode montar a build com outros atributos, mas fica mais difícil e talvez não encontre recursos para ela (cartas de equipamento, itens etc.)." (README 8.5).
- **Dada** a lista "Especializações", **então** cada especialização aparece como um parágrafo breve, sem cartão: o nome em destaque, a `description` e, abaixo, "Reforça:" com os ícones dos `reinforcedAttributes` e "Adiciona:" com os ícones dos `additionalAttributes`. Um rótulo sem atributos não aparece; sem `description`, só o nome e os ícones. O texto de ambientação da especialização não aparece nesta tela.
- **Quando** o modal "Avatar" abre, **então** ele tem até 56rem de largura (limitado pela tela) e a grade "Escolher um avatar" usa 4 colunas; em telas estreitas, as colunas diminuem sem rolagem horizontal.

### REQ-289 — Novo jogo: especializações com nome nos ícones e conteúdo padrão das classes

D-160. Altera o terceiro critério do REQ-288 quanto aos ícones. CONTRATO, Aditivo FEAT-39 "Conteúdo padrão das classes".

- **Dada** a lista "Especializações", **então** nas linhas "Reforça:" e "Adiciona:" cada ícone tem o nome do atributo embaixo, como em "Atributos principais". O nome fica `aria-hidden`, porque o ícone já tem nome acessível. O resto do REQ-288 continua igual.
- **Dada** uma instalação nova do backend, **quando** o jogador abre a etapa Classe e escolhe qualquer uma das 12 classes, **então** vê o parágrafo da classe logo abaixo do nome e as 4 especializações do README 8.6. Cada especialização tem o parágrafo (mecânica, comportamento e um exemplo) e os ícones de reforço e de adicionais. Os textos são os de `docs/CONTEUDO-CLASSES.md` e vêm do backend; o frontend não guarda nenhum.
- **Dado** um texto gravado pelo autor no Editor, **então** ele continua aparecendo no lugar do texto de fábrica.

### REQ-290 — Novo jogo: especializações só com ícones e ajuda no título

D-161. Substitui o terceiro critério do REQ-288 e o primeiro do REQ-289 quanto aos rótulos.

- **Dada** a lista "Especializações", **então** cada especialização mostra o nome em destaque, a `description` e, abaixo, uma única linha de ícones: primeiro os `reinforcedAttributes`, depois os `additionalAttributes`, na ordem recebida, sem rótulo e sem diferença visual entre reforço e adicional. Cada ícone tem o nome do atributo embaixo (`aria-hidden`), e a linha é um grupo com nome acessível "Atributos de <nome da especialização>". Um atributo que vier nas duas listas aparece uma vez só. Sem atributos, a linha não aparece. "Reforça:" e "Adiciona:" não aparecem mais.
- **Dado** o título "Especializações", **então** ao lado dele há um "?" (`HelpBadge`, nome acessível "Ajuda: Especializações"); **quando** o cursor passa ou ele recebe foco, **então** aparece o tooltip: "Uma especialização aprofunda a sua classe e muda o jeito de jogar com ela. Você não escolhe agora: nesta etapa, só a classe. Mais tarde na partida, você ganha uma especialização ao concluir a missão de provação e escolhe qual das especializações da classe quer seguir. Cada classe tem uma só especialização, e não dá para trocar depois. Os ícones mostram os atributos que ela pede no deck: os benefícios só valem quando a build tiver cartas suficientes desses atributos." (README 8.2, 8.3).

### REQ-291 — Novo jogo: classes em ordem alfabética e especializações separadas

D-162.

- **Dada** a etapa Classe, **então** a lista "Classe" mostra as classes em ordem alfabética do nome exibido (`name`), com `localeCompare` em `pt-BR` sem diferença de acento nem de maiúsculas (ex.: Alquimista, Artífice, Bardo, Bruxo, Clérigo, Druida, Feiticeiro, Guerreiro, Ladino, Mago, Monge, Patrulheiro). A ordem vale qualquer que seja a ordem recebida do backend.
- **Dada** a lista "Especializações", **então** entre duas especializações seguidas há um divisor horizontal fino (um `<hr>` decorativo, `aria-hidden`), com mais espaço acima e abaixo do que hoje. Não há divisor antes da primeira nem depois da última.
- **Dado** qualquer ícone de atributo (`AttributeIcon` e os botões da Build), **então** a imagem mantém a proporção original, sem esticar nem achatar (a de Sabedoria tem 279×180).

### REQ-292 — Novo jogo: tipografia de cada classe e cabeçalho da classe na Build

D-162.

- **Dada** cada uma das 12 classes, **então** ela tem uma fonte própria servida pelo frontend: Guerreiro Cinzel, Mago Almendra Display, Ladino IM Fell English SC, Clérigo Uncial Antiqua, Patrulheiro MedievalSharp, Druida Macondo, Monge Marcellus SC, Bardo Berkshire Swash, Alquimista Fondamento, Artífice Germania One, Bruxo Pirata One, Feiticeiro Eagle Lake. Cada especialização usa a fonte da sua classe com uma variação própria de cor, peso, itálico ou espaçamento. Uma especialização com `id` que o frontend não conhece usa o estilo da classe.
- **Dada** a lista "Especializações" da etapa Classe, **então** o nome de cada especialização aparece no estilo dela.
- **Dada** a etapa Build, **então** no topo, à esquerda, aparece o nome da classe escolhida como título (`h2`), grande e no estilo da classe. Ao lado ficam os ícones dos atributos da classe, num grupo com nome acessível "Atributos de <nome da classe>": primeiro os **principais** (afinidade `essential` e `high`, como no REQ-288), maiores e com brilho; depois os **secundários** (os outros atributos que aparecem em `reinforcedAttributes` ou `additionalAttributes` de alguma especialização), menores e esmaecidos. Cada atributo aparece uma vez, na ordem canônica do glossário dentro de cada grupo. Nenhum texto acompanha os ícones. Cada ícone tem o nome do atributo como nome acessível e, **quando** o cursor passa ou ele recebe foco, **então** aparece um tooltip com o nome do atributo.

### REQ-293 — Novo jogo: grafo de atributos em destaque, química, trava e "Como montar"

**Revisto pela D-203:** ver REQ-214, REQ-321 e REQ-358. O brilho de química e o anel da trava continuam.

D-162. Altera o REQ-214 quanto ao layout e ao texto de ajuda.

- **Dada** a etapa Build, **então** o card "Builds salvas" fica encostado à esquerda da área da tela, e o grafo de atributos ocupa o resto da largura. O círculo e os ícones dos atributos são maiores do que hoje, e o grafo é o elemento visual dominante da etapa.
- **Dado** um atributo do grafo que é principal da classe ou aparece em alguma especialização dela (os mesmos do cabeçalho, REQ-292), **então** o nó tem destaque (brilho na cor da classe). **Quando** o cursor passa ou ele recebe foco, **então** o tooltip traz, além do que já mostra, um texto em destaque: "Tem química com <nomes>.", onde `<nomes>` lista a classe (se o atributo for principal dela) e as especializações em que ele aparece, na ordem recebida, separados por vírgula e "e" antes do último (ex.: "Tem química com Guerreiro, Cavaleiro e Bárbaro."). Atributos sem química não têm destaque nem esse texto.
- **Dado** um atributo com mínimo em `BuildCheck.lockMinimums` (trava da classe, README 8.2), **então** o nó tem um anel que se preenche na proporção das cópias até o mínimo e fica completo quando as cópias chegam a ele. O tooltip traz "Trava: mínimo <N>". O frontend não decide se a build cumpre a trava: isso continua vindo de `deckLockMet` e `issues`.
- **Dada** a etapa Build, **então** acima do grafo aparece o título "Como montar" (`h3`) e, abaixo dele, o parágrafo: "A build é o deck de cartas de atributo que você leva para a partida. Cada círculo do grafo é um atributo: clique com o botão esquerdo para somar uma carta dele e com o botão direito para tirar uma. No teclado, Enter soma e Delete tira. O número no centro mostra quantas cartas o deck tem e o mínimo para criar o grupo. Os atributos com anel formam a trava da classe: a quantidade mínima de cartas deles que ativa a classe. Você pode criar o grupo sem cumprir a trava, mas, enquanto ela não for cumprida, você não tem os efeitos, os modificadores base nem as habilidades restritas da classe. Os atributos em destaque têm química com a sua classe e as especializações dela. As outras cartas são livres. Comece pelo deck padrão da classe e salve as suas builds neste navegador." O texto antigo "Como montar: clique com o botão esquerdo…" sai.
- **Dada** a lista "Modificadores base", **então** o ícone de Esquiva fica alinhado aos outros: o desenho centrado na moldura e o número na mesma posição dos demais.

### REQ-294 — Mapa: peças maiores com a arte inteira

D-163. Altera o REQ-208 quanto ao tamanho e à composição da peça; o resto do REQ-208 e o D-102 (arte de pé) não mudam.

- **Dada** a área do mapa, **então** cada peça de zona tem tamanho fixo de cerca de 9rem, que acompanha a escala do monitor (README II.1) e não encolhe com a quantidade de zonas. O mapa pode passar do quadro e é percorrido pela câmera (REQ-140).
- **Dada** uma zona com `imageUrl`, **então** a arte ocupa a peça inteira, opaca e de pé (orientação de leitura, D-102). O título aparece inteiro numa faixa na base da peça, com até 2 linhas e sem cortar palavras. Setas e fichas ficam sobre a arte sem cobrir o título. Sem arte, a peça mostra a textura de madeira e o título.

### REQ-295 — Mapa: onde estou

**T-404 (D-205):** na vez de outro, a câmera acompanha a zona dele e não obedece a quem assiste; os controles dela saem.

> **Alterado pela D-200:** a câmera centra a zona na área livre, a parte do mapa que inventário, mão e pilhas não cobrem.

D-163.

- **Dada** a zona atual do host (`aria-current="location"`), **então** a peça tem moldura dourada que pulsa (fixa com movimento reduzido), a ficha do host é maior que as outras e aparece o selo visível "Você está aqui".
- **Dada** a tela da partida recém-aberta, **então** a câmera já abre centrada na zona atual do host. **Quando** `turn.memberId` passa a ser o host, **então** a câmera volta a centrar nessa zona. Fora desses dois momentos, a câmera não se move sozinha.

### REQ-296 — Destaque de interação e mini menu

D-163. Complementa o REQ-139; os controles existentes (seção "Ativar efeitos", habilidades, popover da zona) continuam valendo.

- **Dada** uma carta da mesa com interação disponível agora para o host, **então** ela tem um contorno luminoso de interação, diferente do destaque da zona atual (REQ-295), e o nome acessível termina com ", tem ação". Só essas cartas têm o contorno. As interações vêm prontas do backend, sem regra no frontend:
  - zona: está em `moveTargets` com `move` em `availableActions`, ou é a zona atual do host e há ações nela (REQ-139);
  - carta do inventário, do equipamento ou a montaria: tem item em `activatableEffects` (com `prepare` em `availableActions`) ou em `usableAbilities`.
- **Quando** o jogador clica numa carta com destaque (ou usa Enter ou Espaço nela), **então** abre um mini menu ancorado na carta com um botão por interação, na ordem recebida: "Movimentar para {título}" e as variantes "passando por" (REQ-86), as ações da zona (REQ-139), "Ativar efeito {n}" (n = `effectIndex` + 1) e "Usar {nome da habilidade}". Cada botão envia a mesma intenção que o controle existente correspondente, com os mesmos passos de pagamento (`handPayment`) e amplificação (`amplify`). Na zona, o mini menu é o popover do REQ-139, que continua mostrando a arte da zona e as travessias (REQ-307).
- **Dado** o mini menu aberto, **quando** o jogador aperta Esc, clica fora ou envia uma ação, **então** ele fecha e o foco volta à carta.
- **Dado** o destaque, **então** a carta é: na zona, o botão da peça; no equipamento, o espaço do visualizador "Equipamentos em uso"; no inventário, a linha do modal "Inventário"; na montaria, o título "Montaria: {nome}" do mesmo modal, que ganha foco (Tab) e abre o mini menu. Na linha do inventário, os controles da linha (Equipar, Levar…) continuam valendo e o clique neles não abre o mini menu. "Há ações na zona" é haver ao menos um botão do popover do REQ-139 (o controle de troca não conta).
- **Dada** uma carta sem destaque, **quando** clicada, **então** o comportamento atual se mantém (zona: popover do REQ-139; equipamento em uso que se pode guardar: menu só com "Guardar {nome}", REQ-309; demais cartas: nenhum mini menu). O detalhe pelo botão direito (REQ-129) não muda.

### REQ-297 — Destaque nas cartas da mão (depende de contrato)

D-163.

- **Dada** uma carta da mão com item em `activatableEffects` de `source: 'hand'` (aditivo FEAT-11, CONTRATO v1.130) e `prepare` em `availableActions`, **então** ela recebe o destaque e o mini menu do REQ-296, com "Ativar efeito {n}". A "carta" é a carta da mão em leque (grupo com o nome da carta); clicar nela abre o mini menu no lugar do detalhe. Efeitos de outra origem não destacam carta da mão; as cópias da mesma carta recebem todas o destaque.

### Revisão da partida de 22/12 — Momento 2 (D-164, devlog 451)

Critérios aprovados pelo autor em 2026-12-22. A execução segue a ordem T-316 a T-321.

#### REQ-298 — Navegação e espaço do mapa (REQ-140, REQ-294 e REQ-295)

- **Dado** o mapa, **quando** arrasto sobre peças, títulos e espaços entre elas, **então** a câmera se move sem selecionar texto ou imagens nem acionar a zona ao soltar. Clique simples, teclado e zoom continuam funcionando. A seleção de texto fora do mapa é preservada.
- **Dada** a exploração sem painel ativo, **quando** abro o mapa ou volto a ele, **então** a câmera ocupa toda a largura do palco, sem coluna vazia. Mercado, ferreiro, ajuste de deck e demais painéis continuam acessíveis sob demanda. Ao fechar, o mapa recupera o espaço sem perder zoom e posição na mesma zona.

#### REQ-299 — Desfecho no encontro (REQ-245 e REQ-260)

- **Dado** um evento aleatório, **quando** a resolução ou fuga produz um desfecho, **então** a carta e o resultado permanecem no palco do encontro, com escolhas obrigatórias acessíveis. Se o encontro continua, o fluxo ativo prevalece.
- **Dado** o desfecho sem pendências, **quando** clico em “Voltar ao mapa”, **então** volto à exploração sem repetir a ação, gastar PA ou exibir o resultado na lateral. Atualizar a partida depois disso não reabre o resultado antigo. Testar eventos consecutivos da mesma carta.
- **Dado** um desfecho já gravado na partida, **quando** abro ou recarrego a partida sem encontro em andamento, **então** vejo o mapa: só é apresentado o desfecho de um encontro visto desde que a tela da partida foi aberta (comparação por `encounterId`).
- **Dado** o desfecho no palco em 1280×720 ou 2560×1440, **então** a carta ocupa a coluna central e “Voltar ao mapa” fica à vista sem rolar.

#### REQ-300 — Mão legível e movimento contínuo (REQ-198 e REQ-297)

- **Dada** a mão em repouso, **quando** vejo o leque, **então** título, moldura e símbolos deixam a arte identificável. Reservar mais altura se necessário sem encobrir os controles da mesa. Na mão, atributo básico sem imagem própria mantém a arte padrão e dispensa o ícone lateral abaixo do título. Preservar os demais tipos e o detalhe fora da mão.
- **Dada** uma carta, **quando** entro, troco rapidamente de carta ou saio com ponteiro ou foco, **então** posição, escala e rotação transitam sem saltos, oscilação ou deslocamento das vizinhas. A carta ampliada cabe na tela inclusive nas pontas. Respeitar movimento reduzido e manter o mini menu utilizável.

#### REQ-301 — Objetivos da coleção (FEAT-19)

D-166. Depende do aditivo FEAT-19 "Objetivos da coleção" (CONTRATO v1.134, acordado): as etapas são as dimensões concluídas e os passos da atual (reunir os itens; concluir na zona, com chefe se houver), com a contagem de cada membro, como chegam em `Party.objectives`. No popover, zona e chefe só aparecem quando o passo de concluir chega. O histórico de saves antigos pode ter lacunas: a tela lista só o que chega, sem numerar nem deduzir dimensões.

- **Dada** a partida, **quando** aciono o ícone “Objetivos” no lugar do atual “Objetivo”, **então** abre um popover navegável por teclado com etapas obrigatórias em ordem de progressão. Identificar “Concluído” e “Atual” por texto, detalhar a condição atual e o que falta conforme dados confirmados. Ocultar etapas futuras. Escape fecha e devolve o foco.
- **Dado** um avanço confirmado, **quando** reabro o popover ou retomo o save, **então** vejo o progresso persistido. Não deduzir cumprimento pela ordem de publicação, por visita ou pela posse de itens já consumidos. Se a dimensão não tiver conclusão cadastrada, informar isso. Confirmar a fonte da sequência e do histórico antes da implementação.

### REQ-302 — Fases e habilidade anunciada na carta e no Editor (FEAT-47)

Base: README 18.1, 19.6 e B.30 (c); CONTRATO FEAT-47. O backend valida; o frontend não confere limites, ordem nem repetição.

- **Dado** um inimigo com `phases`, em evento de combate, etapa de missão ou chefe final, **quando** o Editor abre, salva ou exporta a carta, **então** as fases continuam iguais e na mesma ordem. Sem `phases`, a chave continua ausente.
- **Dado** o bloco de inimigo no Editor, **então** há o campo "Fases do inimigo {n} (JSON)" (com "do chefe final" quando for o caso), logo abaixo de "Regras de combate … (JSON)". Vazio, a chave não é enviada. Texto que não é uma lista JSON desabilita o envio. A recusa da API em `phases`, ou num item dela, aparece no campo, e o texto digitado fica.
- **Dado** um inimigo com `phases`, **quando** a carta mostra o bloco dele, **então** há a lista "Fases" com um item por fase: "Fase {n} · abaixo de {x}% da vida", seguido só do que a fase definir: "Comportamento: …", "Modificadores: +2 Ataque, −1 Defesa", "Libera: {habilidades}", "Prioridade de alvo: …" e "Prioridade de habilidade: …", com os critérios em pt-BR.
- **Dada** a página da habilidade com "Quem pode ter" = "Inimigo", **então** a seção "Uso" tem a caixa "Anunciar antes de usar" (`telegraphed`). Ao trocar para "Jogador" ou "Ambos", a caixa some e o valor marcado volta a falso. A recusa em `telegraphed` aparece junto da caixa.
- **Dada** uma habilidade com `telegraphed: true`, **então** a ficha dela na carta tem a linha "Anunciada: Sim", e "Ver habilidade" no Editor mostra "Anunciada antes de usar" ("Sim" ou "Não") nas habilidades de inimigo.

### REQ-303 — Fases e anúncio no combate (FEAT-47)

- **Dado** um inimigo com `phase` maior que 0, **então** a linha dele em "Participantes" mostra "Fase {phase}". Com `phase: 0`, nada aparece.
- **Dado** um inimigo com `announcement`, **então** a linha dele mostra "Anunciou {habilidade} em {alvos}", com os nomes da carta e dos participantes, inclusive depois de recarregar. Com `null`, nada aparece.
- **Dadas** as transições, **então** o relatório e a apresentação dos ajudantes mostram, na ordem recebida: "{inimigo} entrou na fase {n}"; "{inimigo} anunciou {habilidade} em {alvos}"; "{inimigo} · anúncio de {habilidade} cancelado · {motivo}", com "silenciado", "perdeu o turno", "nenhum alvo de pé" ou "habilidade indisponível".
- **Dada** uma habilidade de inimigo usada, **então** a transição "{inimigo} usou {habilidade}" mostra o nome dela, e não o id.
- **Dado** um save ou recibo sem `phase` e `announcement`, **então** o cliente lê `0` e `null`.

### Revisão da partida pela pasta FIXES (D-171)

#### REQ-304 — Espaço da partida e cabeçalho (REQ-141, REQ-142, REQ-145, REQ-207 e REQ-210)

> **Alterado pela D-200:** na exploração o mapa vai dos equipamentos à borda da janela, por baixo do inventário e da mão. As laterais têm as mesmas medidas em toda fase.

- **Dada** a exploração, um evento ou um combate, **então** a lateral esquerda não mostra o registro do último combate, nem do host nem dos ajudantes: sem carta, sem "Transições de combate" e sem linha de resultado.
- **Dado** o espaço liberado, **então** os equipamentos em uso ocupam a altura da lateral, com espaços maiores, e o nome de cada espaço vazio ("Acessório", "Inferior", "Calçado"...) aparece inteiro, sem quebrar no meio da palavra. O mapa continua com a maior parte da largura: a lateral não fica mais larga do que é hoje.
- **Dado** um evento, **então** os equipamentos ficam na mesma lateral da exploração, sem segunda cópia, e a coluna de inventário sai do palco. O inventário continua no botão "Inventário", com os mesmos controles permitidos pelo backend.
- **Dada** uma decisão obrigatória do host (responder a uma troca, efeito disparado, escolha de recompensa), **então** ela aparece no alto do palco. As habilidades de Preparar continuam acessíveis pela carta do equipamento (REQ-296) e, quando houver, abaixo dos equipamentos.
- **Dado** o cabeçalho, **então** o avatar do jogador da vez aparece maior e sem o quadrado de moldura atrás da imagem; os ícones de ouro, vida, pico e vigor e o de pontos de ação aparecem maiores. Nomes acessíveis e tooltips não mudam.
- **Dado** 1280×720 ou 2560×1440, **então** nada disso cria rolagem da página nem cobre a mão ou "Encerrar a vez".
- **Dado** um combate em andamento, **então** as transições recebidas aparecem no fim do painel do combate, no palco. A decisão obrigatória usa um painel compacto, e o mapa ou o combate ocupa o resto do palco (T-330).

#### REQ-305 — Resultado do combate no palco (REQ-61, REQ-112 e REQ-299)

- **Dado** um combate do host visto nesta sessão, **quando** ele termina, **então** o palco mostra o resultado (resolução, causa, Pico, desfecho por participante, transições e a carta com o desfecho decidido) até "Voltar ao mapa", com o botão à vista sem rolar.
- **Quando** clico "Voltar ao mapa", **então** volto à exploração sem enviar ação; o resultado não reabre em atualizações seguintes. Ao recarregar a partida sem combate em andamento, vejo o mapa.
- **Dado** o combate de um ajudante sem participação do host, **então** ele só aparece na apresentação das vezes dos ajudantes (REQ-107).
- **Dado** o chefe final vencido, **então** "Ver conclusão da dimensão" continua disponível no resultado, e "Voltar ao mapa" também leva ao resumo da dimensão. Ao recarregar, o resumo abre direto sobre o mapa, sem o resultado (T-330, alinha o REQ-94).
- **Dado** o fim do combate do host e o combate de um ajudante na mesma resposta, **então** o palco mostra o resultado do host, lido de `combatEnded`. Escolher a recompensa não apaga as transições do resultado (T-330).

#### REQ-306 — Detalhe da carta (REQ-129, REQ-138, REQ-196 e REQ-300)

**T-407 (D-202):** na partida, a miniatura de uma carta listada num desfecho ou nos materiais de refino abre as informações com clique, Enter ou Espaço, e o detalhe dela com o botão direito. A compra sem carta definida não tem consulta.

- **Quando** abro o detalhe de qualquer carta da partida (botão direito, tecla de menu ou Shift+F10), **então** vejo só a carta, na moldura usada no Editor, na maior escala que cabe na janela com margem, sem caixa, título nem barra. Os textos crescem junto com a carta.
- **Dada** uma carta de material, **então** o fundo atrás do ícone gira uma volta a cada 60 s e o ícone fica parado. Com movimento reduzido, nada gira (T-426).
- **Então** fora da carta há só "Fechar" (X) e, nas cartas com explicação, "Ver informações da carta" (ícone de interrogação), os dois com nome acessível. Esc, "Fechar" e clique fora fecham e devolvem o foco.
- **Dada** uma carta de evento na partida, **então** o detalhe mostra a visão da partida: os desfechos só aparecem depois de decididos pelo backend (REQ-245 e REQ-253). O detalhe abre também pela carta do encontro e do resultado, no evento e no combate, e "Ver informações da carta" não revela os desfechos (T-331).
- **Dadas** as informações abertas sobre o detalhe, **então** Esc e o clique fora fecham primeiro só as informações (T-331).
- **Dada** uma carta de atributo com efeitos, **então** os atributos e os efeitos do REQ-182 ficam em "Ver informações da carta"; sem efeitos, o ícone não aparece (T-331).
- **Dado** um atributo básico sem imagem própria, **então**, em qualquer lugar da partida, a carta mostra a arte padrão com o ícone do atributo no centro, uma vez só. Os demais atributos não mudam.

#### REQ-307 — Popover da zona e setas (REQ-34, REQ-139 e REQ-294)

- **Quando** clico numa zona, **então** o popover é horizontal: à esquerda a arte da zona; à direita o nome, o tipo e o local, e os botões das ações no espaço restante. Os botões e as intenções são os do REQ-139 e do REQ-296. A lista de ações só de leitura e "Setas de conexão: {n}" saem do popover; continuam no detalhe da carta.
- **Dado** um botão de ação, **então** ele tem dentro da sua área um ícone de interrogação que, com ponteiro ou foco, explica a ação; acionar o ícone não executa a ação. Em HTML o ícone é um controle irmão do botão, nunca um botão dentro de outro. O texto é o do catálogo de ações (REQ-150) e só o ícone o mostra: o botão do popover não tem tooltip próprio. O nome acessível do ícone é "Ajuda: {texto do botão}". "Movimentar" também tem o ícone (T-332).
- **Dada** uma peça do mapa, **então** cada seta recebida aparece com a imagem do autor na borda correspondente (norte, sul, leste, oeste), no lugar dos caracteres e dos traços entre as peças. Seta com travessia em `crossings` usa a imagem normal; seta sem travessia usa a desabilitada; direção sem seta não mostra nada. O nome acessível "Setas: ..." não muda.
- **Dado** o popover, **então** "Travessias com" mostra cada zona vizinha com a imagem da direção.
- **Dada** a arte do popover, **então** ela recebe foco e abre o detalhe da carta (REQ-129), onde continuam o mercado, o ferreiro e os efeitos da zona (T-332).
- **Dado** o selo da zona ("Você está aqui", "Destino disponível") e as fichas, **então** eles não escondem nenhuma seta, e nenhuma seta cobre o título (T-332).

#### REQ-308 — Fluidez da mão (REQ-300)

- **Dada** a mão em repouso, **então** o espaço entre as cartas é um pouco maior que o atual e o leque inteiro cabe na janela, encolhendo o espaço em mãos grandes.
- **Quando** o ponteiro entra, passa de uma carta a outra ou sai, **então** a ampliação e o retorno são graduais, com desaceleração, e revertem do ponto em que estão. A carta que volta não passa na frente da que cresce. Com movimento reduzido, a troca é imediata.
- **Dada** uma carta ampliada, **então** ela fica acima da faixa de baixo do leque, e levar o ponteiro de lado por essa faixa passa de uma carta à vizinha. Uma carta que só mantém o foco continua aberta, mas fica atrás da que está sob o ponteiro (T-333).

#### REQ-309 — Inventário em grade e largura dos modais (REQ-44, REQ-85, REQ-137 e REQ-146)

- **Quando** abro "Inventário", **então** vejo só o inventário, sem a lista de equipamentos, num modal largo com uma grade de blocos: um por slot ocupado, com arte, nome, quantidade, estado do equipamento e os controles permitidos (Equipar, Abrir, Levar...), e blocos vazios até a capacidade. A montaria e o inventário extra ficam em seção própria, no mesmo formato.
- **Quando** quero guardar um equipamento em uso, **então** "Guardar {nome}" fica no menu da carta, nos equipamentos em uso, quando o backend permite.
- **Dado** um equipamento em uso sem efeito nem habilidade, **então** o menu dele abre só com "Guardar {nome}", sem o destaque do REQ-296 (T-334).
- **Dado** o estado recebido de um equipamento em uso (REQ-264), **então** ele aparece no tooltip do equipamento na lateral; o nome acessível "{categoria}: {nome}" não muda. A lista "Equipamentos" continua só na ficha de um ajudante (T-334).
- **Dados** os modais, **então** cada um usa uma largura conforme o conteúdo: estreita (confirmações e Menu), média (formulários) ou larga (Inventário, Cofre, Pasta TCG, ficha do jogador), sempre com margem na janela e sem rolagem horizontal. Mantêm largura própria os fluxos em etapas (REQ-201), a galeria de avatares e o menu do laboratório (T-334).

#### REQ-310 — Pasta TCG como pasta de cartas (REQ-40, REQ-84, REQ-85 e REQ-146)

- **Quando** abro "Pasta TCG", **então** vejo uma pasta aberta com duas páginas de 3×3 bolsos e as divisórias "Build ({n} cartas)", "Pasta ({n} de {capacidade})" e, com montaria, "Pasta extra ({n} de {capacidade})".
- **Dadas** as cartas, **então** cada cópia ocupa um bolso, na ordem recebida; os bolsos livres aparecem vazios. O detalhe do REQ-306 abre pela carta.
- **Quando** passo o ponteiro ou o foco no canto externo da página e há outra página, **então** o canto dobra; **quando** aciono, a página vira. Há "Página anterior" e "Próxima página", setas do teclado e o texto "Páginas {a}–{b} de {n}". Com movimento reduzido, a página troca sem animação.
- **Dada** a transferência para a montaria permitida, **então** o controle fica junto da carta escolhida, com a mesma intenção e quantidade do REQ-85.
- **Dadas** as divisórias, **então** cada uma tem paginação própria e volta às primeiras páginas quando é escolhida; a pasta abre em "Build", com o foco nela (T-335, D-173).
- **Dados** os bolsos, **então** a Pasta e a Pasta extra têm bolsos até a capacidade recebida; a Build completa o par de páginas com bolsos vazios. {n} da Pasta é o total de cópias (T-335).
- **Dados** "Página anterior" e "Próxima página", **então** são botões com texto abaixo da pasta, indisponíveis nos extremos; o canto dobrado é um atalho de ponteiro, fora do teclado e do leitor de tela (T-335, D-173).
- **Dada** a carta escolhida, **quando** a escolho de novo, viro a página ou troco de divisória, **então** o controle some. A Build não tem controle (T-335).

#### REQ-311 — Palco do combate e convite (REQ-61, REQ-110, REQ-111 e REQ-133)

- **Dada** uma carta de combate revelada com convite, resposta ou desempate pendente, **então** o palco mostra a carta e, ao lado, a decisão, sem voltar ao mapa. As intenções são as da FEAT-22. A carta vem de `pendingCombatDecision` ou do estado recebido; se faltar no contrato, a tarefa para e avisa o backend.
- **Dado** o combate, **então** a carta fica à esquerda do palco e, à direita, de cima para baixo: ciclo e turno, ordem de combate, participantes separados em aliados e inimigos (com vida em barra e número) e as ações. As ações do turno ficam à vista sem rolar em 1280×720 com até 3 inimigos.

#### REQ-312 — Um inimigo por bloco (REQ-254, REQ-262, REQ-60; depende de contrato)

- **Dada** uma carta com dois inimigos iguais, **então** a carta tem dois blocos e o carrossel mostra dois itens, "#1 Goblin Salteador" e "#2 Goblin Salteador". O texto "2×" deixa de existir. Vale para evento de combate, missão com combate e chefe final.
- **Dado** o Editor, **então** o inimigo não tem quantidade; "Duplicar inimigo" cria uma cópia editável logo depois do original.
- **Dado** um arquivo de coleção antigo com `count` maior que 1, **então** o backend o importa como blocos iguais, um por inimigo (D-175, aditivo do CONTRATO).
- **Dado** um combate com mais de um inimigo, **então** a ordem, os participantes, os alvos, os botões "Atacar", o relatório e a apresentação dos ajudantes usam o mesmo "#n" da carta (posição do bloco, a partir de 1); com um só inimigo, o nome vem sem índice (T-338).
- **Dada** uma resposta gravada antes da mudança, **então** o cliente ignora `count` e `copyIndex` (T-338).

#### REQ-313 — Prévia estável e decks da dimensão (REQ-236, REQ-49, REQ-56)

- **Dado** qualquer editor de carta, **quando** aberto ou rolado, **então** a prévia usa desde o início o tamanho máximo da posição fixa, sem variar com o scroll. Ao redimensionar, respeita coluna, altura e proporção.
- **Dada** a edição de dimensão, **quando** abertas as seções de recompensas e eventos, **então** cada tabela mostra zona, cartas distintas por ID, total de cópias e ações. Ao adicionar ou editar um deck, o modal mostra zona e tabela de nome, ID, cópias e ações. Sem nome disponível, o ID continua visível.
- **Dada** qualquer dessas tabelas, **quando** houver mais registros do que o limite, **então** a paginação local permite navegar com 5 (padrão), 10 ou 20 por página. Adição, edição, exclusão e reordenação preservam índices globais, validações e ordem salva.

### Modo de jogo, continuar campanha, tempo da partida e início da vez (D-177)

Pedido do autor de 2026-12-26, com um protótipo da tela de modo de jogo. Do protótipo valem os elementos e a organização das informações, não a aparência. REQ-314 a REQ-319 dependem da FEAT-48 (CONTRATO v1.159). O REQ-320 é só do frontend.

```mermaid
flowchart LR
    A["/ inicial"] -->|Jogar| B["/jogar<br/>modo de jogo"]
    B -->|Campanha| C["/jogar/campanha"]
    C -->|Novo jogo| D["/novo<br/>fluxo atual"]
    C -->|Continuar| E["/grupo/:partyId"]
    A -->|Continuar| E
    D --> E
```

#### REQ-314 — Modo de jogo (REQ-14)

**T-421 (D-208):** a explicação da Campanha vem em três parágrafos curtos. A ordem da campanha fica numa faixa própria, centralizada, abaixo dos modos e da explicação, com as artes alinhadas pelo topo.

- **Dada** a rota `/`, **então** o link principal é "Jogar", no lugar de "Novo jogo", e leva a `/jogar`. A seção "Seus jogos" continua.
- **Dada** a rota `/jogar`, **então** ela mostra o cabeçalho do jogo ("Misadventures", "Configurações" e "Regras"), o título "Modo de jogo", a lista de modos à esquerda, a explicação do modo à direita e "Voltar" embaixo à esquerda (leva a `/`).
- **Dada** a lista, **então** há quatro botões, nesta ordem: "Campanha" e três "Em breve". Os "Em breve" têm aparência e estado acessível de desabilitado (`aria-disabled`), mas recebem ponteiro e foco para mostrar a explicação. Acioná-los não faz nada.
- **Dada** a abertura da tela, **então** a direita mostra a Campanha.
- **Quando** passo o ponteiro ou o foco num modo, **então** a direita mostra a explicação dele, que fica até eu passar por outro modo.
- **Dada** a Campanha, **então** o texto é "Jogue sozinho ou com ajudantes de IA. O grupo coopera para concluir cada dimensão, na ordem de lançamento, e leva tudo o que conquistou para a próxima. Uma dimensão concluída não pode ser jogada de novo pelo mesmo grupo.", seguido da ordem da campanha (REQ-315).
- **Dado** um "Em breve", **então** o texto é "Este modo ainda não está disponível.", sem a ordem da campanha.
- **Quando** aciono "Campanha", **então** vou a `/jogar/campanha` (REQ-316).
- **Dado** 1280×720 ou 2560×1440, **então** modos, explicação, ordem e "Voltar" cabem sem rolar a página.

#### REQ-315 — Ordem da campanha

- **Dada** a Campanha à direita, **então** abaixo do texto aparece "Ordem atual da campanha", com uma lista ordenada das dimensões de `GET /catalog/dimensions`, na ordem recebida. Cada item tem a imagem da dimensão, o nome da coleção e o nome da dimensão. Não há data de lançamento.
- **Dada** a lista, **então** há uma seta decorativa depois de cada item, inclusive do último, porque a campanha não tem dimensão final (README 28.1).
- **Dada** uma dimensão sem imagem, ou com imagem que não carrega, **então** o item mostra o substituto padrão de arte, com os dois nomes.
- **Dadas** mais dimensões do que cabem na linha, **então** só a lista rola na horizontal, também pelo teclado; a página não rola.
- **Dada** a consulta em andamento, **então** a área de status mostra "Carregando a ordem da campanha…". Lista vazia mostra "Nenhuma dimensão lançada.". Erro segue o REQ-14 (a `message` ou "Servidor indisponível. Tente novamente."). Em todos os casos, "Campanha" continua acionável.

#### REQ-316 — Campanha: novo jogo ou continuar (REQ-15)

- **Dada** a rota `/jogar/campanha`, **então** ela mostra o mesmo cabeçalho do REQ-314, o título "Campanha", o link "Novo jogo" (leva a `/novo`), o botão "Continuar jogo" e "Voltar" (leva a `/jogar`). "Continuar jogo" abre a seção "Continuar um jogo" (REQ-317) num modal grande, que abre também com uma consulta na URL ou ao voltar da partida (T-424, D-207).
- **Dada** a rota `/novo`, **então** as etapas não mudam, e "Voltar" leva a `/jogar/campanha`.

#### REQ-317 — Jogos da campanha (REQ-281 a REQ-283, REQ-17 e REQ-96)

- **Dada** a seção "Continuar um jogo", **então** ela usa a mesma tabela de "Seus jogos", com os mesmos filtros, ordenação, paginação, consulta na URL, "Continuar" e "Abandonar". Mudam as colunas, nesta ordem: "Grupo", "Coleção e dimensão", "Membros", "Rodada", "Tempo na dimensão", "Dimensões concluídas", "Situação", "Salvo em", "Criado em" e "Ações". A tabela da inicial não muda.
- **Dado** um save, **então** "Coleção e dimensão" mostra os dois nomes; "Membros", os `characterNames` separados por ", "; "Rodada", "Tempo na dimensão" e "Dimensões concluídas", os valores recebidos.
- **Dado** `currentDimension: null`, **então** "Coleção e dimensão", "Rodada" e "Tempo na dimensão" mostram "—", com o nome acessível "Sem dimensão em andamento".
- **Dado** um tempo, **então** ele aparece como "menos de 1 min", "{m} min" ou "{h} h {m} min", com os segundos ignorados e sem converter horas em dias.
- **Dadas** as colunas novas, **então** elas não filtram. Ordenação conforme REQ-323 e FEAT-49 acordada.
- **Dado** 1280×720, **então** as dez colunas cabem sem rolagem horizontal, com quebra de linha nas células.
- **Dado** um "Continuar" desta tela, **quando** saio da partida (os casos do REQ-283), **então** volto a `/jogar/campanha` com a mesma consulta e a mensagem na área de status dela. Quem saiu da inicial, ou abriu a partida direto pela URL, volta à inicial.
- **Dados** os saves, **então** a lista é a de todo o servidor até a autenticação (FEAT-25), como na inicial. Todos são de campanha, então não há filtro por modo.

#### REQ-318 — Contar o tempo da partida

- **Dada** a partida em sessão e a página visível, **então** o app envia `POST /parties/:partyId/play-time` com `active` na hora e a cada 30 s, inclusive na apresentação dos ajudantes. O backend faz a conta.
- **Dada** uma abertura de sessão (ao entrar na partida ou ao reabri-la nela), **então** o `active` só sai depois da resposta aceita, e na hora, com a contagem dos 30 s recomeçando. O backend zera o início da contagem a cada abertura (CONTRATO v1.159).
- **Quando** a página deixa de estar visível, ou saio da tela da partida, **então** o app envia `paused` uma vez e para os avisos. O envio sobrevive ao fechamento da aba (`keepalive`). Ao voltar a ficar visível, recomeça com `active`.
- **Dado** o painel "Dimensão concluída" aberto, **então** nenhum aviso é enviado; eles recomeçam em "Continuar", se a partida seguir em sessão.
- **Dada** uma falha num aviso, **então** nada aparece na tela, nenhuma ação é bloqueada e o próximo aviso segue no horário. Depois de `404` ou `409`, os avisos param até a sessão abrir de novo.
- **Dada** a partida, **então** nenhum tempo aparece nela: o valor só é mostrado na tabela (REQ-317) e na conclusão (REQ-319).

#### REQ-319 — Tempo na conclusão da dimensão (REQ-95)

- **Dado** o painel "Dimensão concluída" com `playTimeSeconds`, **então** ele mostra "Tempo na dimensão: {tempo}", no formato do REQ-317. Com `null`, a linha não aparece.
- **Quando** clico "Continuar", **então** o app envia `POST …/dimension-completion/acknowledge`, e o backend apaga o tempo. A tela segue na hora, sem esperar a resposta.
- **Dada** uma falha nesse envio, **então** nada aparece; o tempo continua gravado, e o próximo "Continuar" do painel tenta de novo.
- **Dado** um resumo com `null`, **então** "Continuar" não envia o pedido.

#### REQ-320 — Overlay de início da vez (REQ-36, REQ-107 e REQ-108)

**T-419 (D-202):** retrato e mensagem entram e saem juntos, em 340 ms, sobre uma sombra que os separa de qualquer cenário.

- **Dado** um grupo com dois ou mais membros, **quando** a vez de um membro começa, **então** um overlay sobre a tela da partida mostra o avatar dele, "Vez de {personagem}" e "Rodada {n}". Na vez do jogador, o texto é "Sua vez".
- **Dado** um ajudante, **então** o overlay aparece no passo `turnStarted` da apresentação, dentro do tempo desse passo; a sequência não fica mais longa.
- **Dado** o jogador, **então** o overlay aparece quando a vez dele começa: depois da apresentação dos ajudantes, concluída ou pulada; na primeira vez de um grupo recém-criado; e na primeira vez de uma nova dimensão, depois de fechar o painel de conclusão.
- **Quando** abro ou recarrego uma partida com a vez já em andamento, **então** o overlay não aparece. Se a abertura trouxe vezes de ajudantes, ele aparece depois delas.
- **Dado** um grupo de 1, **então** o overlay nunca aparece.
- **Dado** o overlay, **então** ele entra, fica legível e sai sozinho em até 1,5 s. Ele não recebe foco nem ponteiro: cliques e teclado chegam à tela embaixo, e o jogador já pode agir.
- **Dada** uma vez nova com o overlay anterior ainda na tela, **então** o novo o substitui, sem fila. "Pular apresentação" pula também os overlays dos ajudantes.
- **Dado** o leitor de tela, **então** cada início de vez é anunciado uma só vez, sem repetir o anúncio que a apresentação ou a área de status já faz.
- **Dado** movimento reduzido, **então** há só um fade curto, sem deslocamento.
- **Dados** os turnos de combate, **então** eles não usam este overlay.

### Revisão visual solo

- **REQ-321 — Build.** Dada a build aberta, então painel à esquerda, ajuda até a direita, círculo, modificadores e navegação cabem sem rolagem. Quando altero por mouse ou teclado, então o contador reage e aparece +1 com atributo subindo em verde ou −1 descendo em vermelho, inclusive em sequência. Em zero, remover não gera aviso.
  - **T-396 (D-203):** o círculo e o contador central saem. A mensagem "+1" ou "−1" aparece embaixo do ícone, e o quadro, em cima.
- **REQ-322 — Modo.** Dado o modo de jogo, então o fundo e o zoom suave são os de Novo jogo.
- **REQ-323 — Campanha.** Dada a campanha, então usa o mesmo fundo e pagina conforme a altura sem rolagem. A quantidade de linhas é medida antes do primeiro pedido, sem páginas provisórias (T-425). Quando clico em cabeçalho de dados, então alterno a ordem global mantendo filtros desde a primeira página. Ações fica de fora.
- **REQ-324 — Classe.** Dada a classe selecionada, então habilidades, equipamentos, classes e navegação ficam acessíveis sem rolagem vertical.
- **REQ-325 — Mão.** Dada a mão em leque, quando passo entre cartas, então a carta sob o ponteiro começa a ampliar na hora, num movimento curto e sem oscilação, e a anterior volta devagar. Uma carta sozinha fica no centro, sem giro; com várias, o giro e a sobreposição crescem aos poucos até as pontas. Quando a mão ou a janela muda, então as cartas deslizam de onde estão até o novo lugar. Quando arrasto uma carta, então só ela acompanha o ponteiro, pelo ponto em que foi pega. Dentro do leque, abre-se o lugar em que ela entrará, e soltar ali reordena a mão, sem jogada nem custo. Fora do leque, o espaço fecha; soltar num destino que a aceita (REQ-336) o aciona uma vez, e soltar em outro lugar ou usar Esc devolve a carta. Shift + setas movem a carta em foco. A ordem é só visual: vale enquanto a partida está aberta, acompanha cada cópia pelo id recebido, e as cartas novas entram no fim. Durante a escolha do Reforço (REQ-361), a mão não é arrastada.
- **REQ-326 — Objetivos.** Quando abro ou fecho objetivos, então há transição. O painel usa as fontes do projeto e mostra o objetivo atual, a contagem de cada membro e as dimensões concluídas, nesta ordem (revisto pela T-402, implementação pendente). Termos destacados mostram ao foco ou cursor apenas fontes e condições conhecidas, sem spoilers.
- **REQ-327 — Mapa.** Dada a região visível, então setas ocupam intervalos entre zonas. Tiles de madeira têm espessura, sombra e elevação suave ao foco ou cursor, preservando conexões e destinos.
- **REQ-328 — Encontro.** Dado o encontro, então equipamentos compactos e inventário paginado ladeiam arte à esquerda e ações à direita sobre fundo desfocado, sem rolagem. Na exploração o inventário permanece recolhível. O avatar escolhido persiste. Indicadores do painel de laboratório pulsam em amarelo na antecipação e encontro, verde no êxito e vermelho no revés.
- **REQ-329 — Ativação e pagamento.** Dada uma carta autorizada, então pulsa e oferece confirmação Sim/Não com nome, escolha de efeito e custos aplicáveis. Quando solto uma cópia da mão em requisito compatível, então envio imediatamente se permitido. Recusa devolve a cópia, aceite é irreversível e atualiza contadores animados pagos e restantes. Preservar pagamentos em lote, aleatórios e por teclado.

### Revisão do autor de 2026-12-28 (FIXES, D-183)

Onze pontos do autor, com imagens de referência. Das imagens vale só o arranjo dos elementos. REQ-344 e REQ-345 dependem da FEAT-50 (CONTRATO v1.168, `acordado`).

- **REQ-330 — Leitura geral.** Dado o jogo, então os textos são cerca de 12% maiores que antes, em todos os tamanhos. Dado qualquer modal ou popover, então fechar é um botão só com o ícone "X", de nome acessível "Fechar", que ganha destaque com ponteiro ou foco. Dado 1280×720, então as telas da partida e do Novo jogo continuam sem rolagem da página.
- **REQ-331 — Novo jogo: classe** (altera REQ-285, REQ-290, REQ-291 e REQ-324). Dada a classe selecionada, então o painel com a classe e as especializações ocupa a altura livre até a navegação, com mais espaço entre textos, seções e ícones de atributo, e os nomes dos atributos não se encostam. Dadas as especializações em duas colunas, então há divisor vertical em todas as linhas, inclusive na de baixo.
  - **T-387 (D-203):** as três etapas têm as mesmas medidas entre título, quadros e navegação.
- **REQ-332 — Novo jogo: build** (altera REQ-286 e REQ-321). Dada a build, então os modificadores base ficam na altura do nome da classe, no lado oposto, em uma linha só, sem moldura, com a explicação junto.
- **REQ-333 — Cabeçalho da partida** (altera REQ-141 a REQ-147, REQ-206 e REQ-304). Dado o cabeçalho, então ele mostra: o avatar e o nome do jogador da vez; ouro, vida, Pico e Vigor do host, com o valor sobreposto ao ícone; os sete modificadores do host, maiores; pontos de ação e rodada; e os botões. O botão com o nome do grupo abre a lista de membros na ordem das vezes, com a vez marcada, e cada nome abre a ficha. A esteira ao lado da rodada, a faixa de status e a coluna de modificadores deixam de existir. O nome da dimensão fica no alto do popover "Objetivos".
  - **T-393 (D-201):** o centro traz o nome do grupo e o tambor com quem jogou antes, quem joga e quem joga depois. A lista de membros do botão deixa de existir. O nome do host e o dos ajudantes abrem a ficha; o de outro humano, nada. Em combate o tambor não aparece.
- **REQ-334 — Mapa** (altera REQ-140, REQ-294, REQ-295, REQ-304 e REQ-327). Dada a exploração, então o mapa não tem o título visível "Mapa" (o nome acessível fica) e, com os equipamentos, preenche a largura da tela. "Aproximar", "Afastar" e "Centralizar em mim" são botões só com ícone, no canto superior direito, sobre a borda do painel e fora do tabuleiro, com tooltip. As peças e as fichas são maiores. As setas são nítidas, opacas e proporcionais; a sem travessia se distingue pela forma apagada, não por transparência. "Inventário" e "Pasta TCG" ficam no canto inferior esquerdo, abaixo dos equipamentos.
- **REQ-335 — Popover da zona** (altera REQ-307). Dado o popover, então "Tipo" e "Local" aparecem com rótulo, e os valores são termos com tooltip (o que é, como funciona, exemplo). As seções são: arte, nome, tipo e local, ações, e travessias em lista com a direção. Entra com transição curta; com movimento reduzido, na hora.
- **REQ-336 — Evento aleatório** (altera REQ-58, REQ-328 e REQ-329). Dado um requisito que pede cartas da mão, então a área de soltar preenche a altura livre do painel e não há caixas de seleção da mão. Quando clico numa carta que pode pagar, ou uso Enter ou Espaço nela, então o mini menu oferece "Pagar com esta carta". Em lote, a carta entra na seleção e pode ser tirada dela. Equipamentos, recursos e sorteio não mudam. Dado um evento ou combate, então o inventário fica à vista à direita e os botões "Inventário" e "Pasta TCG" não aparecem.
  - **T-406 (D-202):** a faixa do topo tem três etapas, e a última vira "Êxito", "Revés" ou "Fuga". Cada requisito ocupa uma linha com o que falta. No resultado a carta fica à esquerda; à direita, o desfecho e os indicadores "Reposição" e "Variação de Pico", com ajuda. As cartas usadas no pagamento não são listadas. A fuga aceita mostra "Fuga!" por até 1,5 s, no evento e no combate; clique ou tecla dispensam.
- **REQ-337 — Desistir e Fugir.** Quando aciono "Desistir" ou "Fugir", no evento ou no combate, então um popover explica o que é, o que acontece e o que custa, com os valores recebidos (Vigor, limiar ou "automática"), e tem "Cancelar" e "Confirmar". Só "Confirmar" envia a ação. Esc e clique fora cancelam e devolvem o foco.
- **REQ-338 — Inimigo na carta durante a partida** (altera REQ-254, REQ-257 e REQ-302). Dada uma carta com inimigo, então o nome ocupa uma linha só, com o carrossel de texto ao passar o ponteiro ou focar quando não cabe, e os ícones de vida, tipo, comportamento e elemento ficam na linha de baixo. Dada a partida, então modificadores, habilidades, Vigor e fases não aparecem, e uma linha diz "Outras informações deste inimigo estão ocultas." No Editor e no catálogo, tudo continua visível. No detalhe ampliado, os textos do corpo são um pouco menores.
- **REQ-339 — Arena do combate** (altera REQ-61, REQ-112, REQ-303, REQ-304 e REQ-311; destaque de quem age revisto pela T-411). Dado um combate do host, então a carta fica à esquerda e, à direita: no alto, a linha do tempo da ordem de ataque (número, nome e setas; na minha vez, o meu número e o meu avatar têm o mesmo brilho, que pulsa de leve; na vez dos outros, o número de quem age tem só um contorno parado, e a arena não marca ninguém; com movimento reduzido, o brilho fica parado); no meio, os aliados à esquerda, com avatar, e os inimigos à direita, cada um num círculo 3D com o nome; embaixo, "Ciclo n/máximo", com "Ciclo" como termo com tooltip, e à direita "Fugir" e "Encerrar turno". Cada participante tem barra e número de vida. A lista de transições não aparece no combate nem no resultado. A linha do tempo cabe no espaço; quando não cabe, é percorrida por arrasto e pelo teclado. Nada disso rola a página em 1280×720 com até 3 inimigos. Com quatro ou mais participantes de um lado e pouco espaço, o nome fica embaixo do círculo.
- **REQ-340 — Agir sobre um inimigo.** Dado o turno do host, quando clico num inimigo (ou uso Enter ou Espaço), então abre um menu ancorado nele: "Atacar" sempre primeiro, "Reforçar ataque" quando possível (REQ-361) e depois cada habilidade ("Usar {habilidade} de {carta}") e efeito ("Usar efeito de {carta}: {texto}") que o aceita como alvo. O alvo já vai escolhido; custos que pedem escolha e Amplificar aparecem no próprio menu antes de confirmar. Quando clico no meu avatar, então o menu traz as opções em mim ou sem alvo. Opção de área aparece nos inimigos. Esc e clique fora fecham e devolvem o foco. "Atacar" indisponível aparece desabilitado, com o motivo quando recebido.
  - **T-386 e T-412 (D-206):** no meu turno, só o menu do meu avatar oferece "Usar {Técnica}", com o custo; a escolha das cartas abre num modal. Nomes iguais levam a classe entre parênteses, e a classe indisponível não aparece. "Reforçar ataque" só aparece nos inimigos que o backend lista como aceitos.
- **REQ-341 — Ver o combate acontecer.** Dada uma resposta com transições de combate do host, então a arena as mostra em ordem, uma de cada vez, antes de liberar a próxima ação: quem age é destacado, um balão sobre ele diz o que usou, o golpe vai até o alvo, e a barra de vida desce até o valor recebido com o número do dano ("Errou" quando erra). Uma mudança de ciclo mostra um overlay "Ciclo {n}". O cliente não calcula: usa `targetHealth` e `actorHealth`. "Pular" leva direto ao estado recebido. Com movimento reduzido não há deslocamento, e os textos continuam. O fim do combate só aparece depois da última transição. Ao recarregar, nada é repetido. Cada passo é anunciado uma vez ao leitor de tela.
- **REQ-342 — Voltar ao mapa** (altera REQ-299 e REQ-305). Dado o resultado de um evento ou combate, então "Voltar ao mapa" fica centralizado dentro do painel do resultado, longe da mão e à vista sem rolar.
- **REQ-343 — Objetivos e retomada** (altera REQ-301, REQ-326 e REQ-105). Dado o popover "Objetivos", quando passo o ponteiro ou foco num requisito, então ele ganha destaque e a dica aparece flutuando, sem mudar a altura do popover. Dada uma ação em andamento, então "Reenviar ação" e "Retomar sessão" não aparecem; surgem só se a resposta falhar.
- **REQ-344 — Informações reveladas e opções bloqueadas (FEAT-50).** Dado `revealedInfo` de um inimigo, então a carta mostra as informações reveladas dele, e a linha de oculto some quando não resta nenhuma. Dadas `unavailableOptions`, então o menu do inimigo as mostra desabilitadas, com `reasonText` no tooltip, alcançável pelo teclado. Dadas as transições novas, então o balão usa o texto recebido, a cura sobe a barra e a revelação tem aviso próprio.
- **REQ-345 — Dicas, avatar dos ajudantes e 40 ciclos (FEAT-50).** Dado um item com `hint`, então a dica do requisito é esse texto; com `null`, a genérica atual. Dada a Carta de Dimensão no Editor, então cada item exigido tem o campo "Dica", cuja ajuda pede o tipo de zona ou perto de quê procurar, sem os nomes da zona, do evento e do inimigo (README B.34, AH4). Dado um efeito no Editor, então "Revelar informação do inimigo" está entre as ativações. Dado um ajudante com `avatarId`, então a ficha dele no mapa mostra o retrato.

### Textos crus (2026-12-28, D-185)

Achados da T-365 (devlog 527). Nenhum código do contrato aparece para quem joga, e nenhum campo do Editor aparece sem nome em pt-BR.

#### REQ-346 — Motivo da fuga indisponível

Complementa o REQ-339.

- **Dado** um combate com `escape.unavailableReason` `escapeForbidden`, **então** o rodapé da arena mostra "Fuga indisponível: não é possível fugir deste combate agora.".
- **Dado** `notEnoughVigor`, **então** mostra "Fuga indisponível: Vigor insuficiente.".
- **Dado** qualquer outro motivo, **então** mostra só "Fuga indisponível.", sem o código recebido.
- **Dado** `null`, ou a apresentação das transições em andamento (REQ-341), **então** a linha não aparece, como hoje.

#### REQ-347 — Nome em pt-BR para todo campo do Editor

Complementa o REQ-229. Vale para o detalhe do toast e para a lista de erros da página de habilidade.

- **Dado** um erro em `effects.0.activation.0.info.0`, **então** o nome é "Efeito 1 › Ativação 1 › Informação 1".
- **Dado** um erro em `effects.0.activation.0.target`, **então** o nome é "Efeito 1 › Ativação 1 › Alvo".
- **Dado** um erro em `completion.requirement.0.hint`, **então** o nome é "Conclusão › Requisito 1 › Dica".
- **Dado** um erro em `effects.0.cost.0.amount`, **então** o nome é "Efeito 1 › Custo 1 › Valor".
- **Dado** qualquer campo dos esquemas de carta, habilidade e classe do contrato, **então** ele tem nome em pt-BR; se for uma lista, também tem o nome do item no singular (D-185). Um campo novo sem nome faz o teste falhar.
- **Dado** um caminho fora desses esquemas, **então** continua valendo o texto legível do REQ-229.

### Segunda revisão do autor de 2026-12-28 (FIXES, D-186)

Quatorze pontos do autor, com imagens de referência. Das imagens vale só o arranjo dos elementos. REQ-360 a REQ-362 dependem das FEAT-51 a FEAT-53 (CONTRATO v1.173, `acordado`).

- **REQ-348 — Avisos em toast** (altera REQ-16, REQ-304 e REQ-343). Dado o resultado de uma ação na partida (do host ou de um ajudante, quando a apresentação dele termina), então ele aparece num toast centralizado no topo, com ícone, animação de entrada e saída e os termos importantes em destaque. Há dois níveis: **normal**, que some sozinho em 5 s (9 s quando traz detalhes), e **atenção** (recusas, erros, nocaute, perda), com cor e ícone próprios, que some em 9 s. O tempo para enquanto o ponteiro ou o foco está no toast, e há um botão "Fechar aviso". No máximo três ficam à vista; o mais antigo sai primeiro. Uma ação nova troca o aviso da anterior. Dado um toast novo, então ele é anunciado na área de status e não tira o foco nem bloqueia a tela. Dado um evento ou combate novo, então nenhum aviso de antes continua na tela. Nenhum resultado de ação fica escrito na lateral.
  - **T-404 (D-205):** o aviso "terminou a vez" sai. Durante a vez dos outros, cada evento, combate ou negociação entre eles gera dois avisos curtos, sem detalhe. Ao pular, um único aviso resume, numa linha por ajudante, o que faltava. A carta achada em Vasculhar aparece no centro da mesa e some sozinha, no lugar do aviso.
  - **T-389 e T-398 (D-201):** o aviso normal dura 3,5 s e o de atenção, 6 s. Ele surge e some no lugar, em fade, e flutua de leve enquanto está na tela. O mesmo resultado não reaparece quando o estado em volta muda nem quando a pilha é remontada. Interações distintas com o mesmo texto aparecem todas.
- **REQ-349 — Playmat: deck e descarte** (altera REQ-40). Dada a partida, então à esquerda da mão há um tapete com duas áreas marcadas, "Deck" e "Descarte", cada uma com a sua pilha e a quantidade recebida; pilha vazia mostra só a área. O tapete não aumenta a altura da página. Quando chegam cartas novas à mão, então cada uma sai do deck até a mão; quando cartas saem da mão, então cada uma é arremessada, girando, para o descarte (ou volta ao deck, se foi para lá). Com movimento reduzido, nada se desloca. A entrada nunca é bloqueada, e o que se anima vem só da comparação entre o estado anterior e o recebido.
  - **T-394 (D-204):** a pilha de descarte abre um carrossel com as cartas na ordem de entrada, sempre com a última no centro. Sem a lista no estado recebido (backend anterior à FEAT-57), a pilha só mostra a contagem.
- **REQ-350 — Resultado do combate** (altera REQ-305 e REQ-342). Dado o fim de um combate, então a carta fica no centro do painel, maior que durante a luta, com o texto do resultado acima e "Voltar ao mapa" abaixo, sem rolar em 1280×720. A mão sai de cena até eu voltar ao mapa. Havendo recompensa a decidir, a escolha fica ao lado da carta.
- **REQ-351 — Popovers** (altera REQ-137 e REQ-307). Dado qualquer popover, então ele abre e fecha com animação. Dado o popover da zona, então ele abre do lado da zona que fica mais perto do centro da janela e sempre inteiro dentro dela, sem cobrir a zona quando houver espaço.
- **REQ-352 — Quem está na zona.** Dada uma zona com outros membros do grupo, então o popover tem a seção "Nesta zona", com o avatar de cada um e o nome embaixo; sem outros membros, a seção não existe. Quando clico num avatar, então abre um menu com "Ver ficha" e, quando o backend permite negociar com ele, "Negociar", que já abre a negociação com esse membro escolhido. "Negociar" sai da lista de ações da zona.
- **REQ-353 — Recuperar e Vasculhar em modal** (altera REQ-41, REQ-51 e REQ-139). Quando aciono "Recuperar", então abre um modal com um cartão por opção, com título e explicação, e "Cancelar". Quando aciono "Vasculhar", então o modal lista as ferramentas utilizáveis recebidas. Só escolher um cartão envia a ação.
- **REQ-354 — Cartas na área de pagamento** (altera REQ-58 e REQ-334). Dado um evento em que paguei com cartas, então cada carta paga aparece inteira dentro da área de soltar, na altura dela. Quando elas não cabem, então a área vira um carrossel horizontal sem barra visível, com um botão de cada lado que só aparece quando há mais cartas naquele lado; também se percorre por arrasto e pelas setas do teclado.
  - **T-391 (D-202):** com o evento resolvido, as cartas pagas se dissolvem onde estavam, sem voar para o descarte.
- **REQ-355 — Inventário em slots** (altera REQ-304, REQ-309 e REQ-334). Dado o inventário em qualquer lugar (lateral do evento e do combate, modal e ficha), então ele tem o mesmo desenho: um recipiente com aparência de fundo e um slot por espaço, com a arte da carta dentro. Na lateral, ele começa no topo. Quando passo o ponteiro ou o foco num slot ocupado, então vejo o nome da carta e, em destaque, o efeito que pode ser ativado. Dado um item que o backend permite usar agora, então o slot tem um brilho difuso pulsante, parado com movimento reduzido.
- **REQ-356 — Negociação em modal** (altera REQ-121 a REQ-127). Dada a montagem de uma oferta ou uma oferta a responder, então ela aparece num modal grande sobre a tela, com um lado para cada jogador. A oferta a responder não fecha com Esc nem com clique fora: exige "Aceitar" ou "Recusar".
- **REQ-357 — Rodapé do combate** (altera REQ-339). Dado um combate, então a linha "Turno de … · … · Ataques restantes: …" não aparece. "Ciclo n/máximo", os avisos e os botões continuam.
- **REQ-358 — Grafo da build** (altera REQ-214 e REQ-293). Dado o grafo, então a quantidade de cartas de cada atributo usa uma fonte grande, legível de longe. Quando o ponteiro repousa num atributo, então o quadro de informações abre junto do ponteiro, sem cobri-lo, sem cobrir o contador do centro (REQ-321) e dentro da janela, com animação de entrada e de saída; com foco pelo teclado, ele abre junto do atributo.
  - **T-395 (D-203):** o quadro abre parado acima do ícone e continua aberto com o ponteiro ou o foco dentro dele. Mostra a afinidade; no atributo essencial, também a trava e "Química com" as especializações, no estilo de cada uma.
- **REQ-359 — Telas cheias da zona** (altera REQ-42, REQ-52, REQ-73 a REQ-81, REQ-87 e REQ-139). Quando aciono "Ir ao Mercado", "Ir ao Ferreiro", "Oficina do Artífice", "Usar cofre" ou "Ajustar deck", então a ação abre numa tela que cobre a partida inteira, com título, ouro e "Voltar ao mapa", que volta sem enviar nada. Dado que a ação só gasta pontos ao confirmar, então a tela diz isso junto do botão de confirmar. Dado o Mercado, então as ofertas ficam em grupos (Estoque, Boosters, Singles, Vender, Serviços e, quando houver, Estábulo), escolhidos por abas, em cartões com arte, nome e preço; a lista de operações, o total previsto e a confirmação ficam fixos ao lado. Trocar de aba não perde a lista. Preços, limites e intenções não mudam.
- **REQ-360 — Só recuperar e dicas (FEAT-51).** Dado o modal do REQ-353, então há um quarto cartão, "Só recuperar": "Recupera vida e Vigor sem mexer nas cartas.".
- **REQ-361 — Reforço de ataque (FEAT-52)** (escolha pela mão, T-410). Dado o menu de um inimigo, então "Atacar" ataca direto e, com `boostableCards`, "Reforçar ataque" vem logo depois. Quando aciono "Reforçar ataque", então o menu fecha, o inimigo fica marcado e as cartas válidas da mão acendem; as outras ficam apagadas e não respondem. Clique, Enter ou Espaço marcam e desmarcam a carta, e o papel (principal ou secundária) aparece na dica dela. Durante a escolha, a carta não amplia sozinha; o botão direito continua ampliando. No rodapé da arena, no lugar de "Ciclo", uma faixa mostra "Ataque {antes} → {depois}" da prévia do backend, com "Atacar" e "Cancelar"; o bônus, as combinações e a explicação ficam na dica de "Reforço". "Atacar" da faixa só fica ativo com carta escolhida e prévia recebida, e trava quando troco as cartas até a prévia nova chegar. Prévia ou ataque recusado mostra o motivo específico em pt-BR (motivo sem texto próprio mantém a mensagem do backend), e as cartas continuam escolhidas. "Cancelar" e Esc desfazem tudo sem enviar nada e devolvem o foco ao inimigo. Se o combate mudar, então a escolha se desfaz. A prévia não fica guardada: a mesma escolha é pedida de novo, porque um efeito no mesmo turno muda o ataque. Dado um ataque reforçado, então a apresentação mostra "Reforço +n%" em quem ataca, antes do golpe. Dado o laboratório, então o grupo "Combate" termina com os 11 valores do Reforço.
  - **T-412 (D-206):** com `boostTargetIds`, "Reforçar ataque" só aparece nos inimigos da lista, e a prévia leva o alvo. Nenhum texto explica a falta. A recusa `boostForbidden` tem texto próprio. No Editor, "Impedir Reforço" só entra em habilidade Passiva de inimigo.
- **REQ-362 — Técnica de classe (FEAT-53)** (altera REQ-145, REQ-155 e REQ-288; uso pelo resumo revisto pela T-408, implementação pendente). Dada a etapa Classe do Novo jogo, então ela mostra a Técnica com nome, texto e custo; com mais de uma, uma lista suspensa escolhe qual. Dado o meu avatar no cabeçalho, quando clico nele, então abre um modal central com o resumo em seções separadas por divisórias (identidade e classe, energia, modificadores, Técnica, travas), e a Técnica pode ser usada dali: escolho as cartas a descartar e confirmo. Indisponível, mostra o motivo recebido. Na etapa Classe, a Técnica fica no topo da coluna direita, e tudo continua cabendo sem rolar em 1280×720 (REQ-324). Só uma escolha feita vai no pedido de criação; sem ela, vale o primeiro atributo essencial, e trocar de classe a desfaz. Dada a recusa `notEssential`, então a tela volta à etapa Classe com o texto junto da lista. O meu avatar chama-se "Resumo de {nome}"; a minha ficha se abre pela lista do grupo, e o avatar de outro membro, na vez dele, abre a ficha dele. "Usar {Técnica}" só fica ativo com a quantidade exata de cartas; com ela completa, só dá para desmarcar. Depois do uso, o resumo fecha e o aviso diz "{Técnica} usada."; numa recusa, ele continua aberto com a escolha. A Técnica também pode ser usada durante o encontro de um evento. Backend sem técnicas: a seção não existe. Dado o laboratório, então o grupo "Build e deck" termina com os 2 valores da Técnica (o limite de uso é fixo, D-206).
  - **T-386 (D-206):** a Técnica também é usada no combate, pelo menu do próprio avatar, sem gastar a ação nem encerrar o turno. O limite é de um uso por classe, fixo: o ajuste sai do laboratório.
  - **T-408 (D-202):** o uso sai do resumo e vai para uma barra acima da mão, no mapa e no encontro. O botão abre a escolha das cartas; indisponível, mostra o motivo recebido. No resumo a Técnica é só informação.
- **REQ-363 — Design system.** Dado `docs/DESIGN-SYSTEM.md`, então ele lista tokens, componentes, variantes e quando usar cada um. Dado o laboratório, então a vitrine (REQ-07) mostra todos eles. Dada uma tela nova, então ela usa esses componentes; um teste falha quando um componente de `src/ui` não está no catálogo. A vitrine fica em `/lab/componentes`, no item "Componentes" do menu do laboratório. Cada componente e cada variante do documento tem uma demonstração, ou aponta para o componente que o mostra; as sobreposições abrem por botão. O teste também falha quando falta um componente ou um token no documento (D-187).

### FEAT-60 — Efeitos das especializações (lotes 0 a 9, D-210 e D-212)

- **REQ-369 — Efeitos de especialização.** Dado um efeito com os gatilhos, as ativações ou o `limit` da FEAT-60, então o catálogo, a partida e o Editor o aceitam. Dado um status com `sourceCardId: null`, então "Origem:" mostra o nome da especialização de `sourceSpecialization`. Dada uma opção de efeito com origem `specialization`, então ela mostra o nome da especialização no lugar do da carta. Dado um `combatEffectActivated` com `cardId: null`, então o aviso mostra o `text` recebido. Dado um efeito desses aberto e salvo no Editor, então nada dele se perde, inclusive o `limit`. Os valores vêm prontos: a tela não confere a trava, não soma bônus e não conta usos.
- **REQ-370 — Texto da especialização.** Dada uma especialização com `description`, então o texto aparece na escolha da provação, no resumo do host, na ficha completa do host e na ficha do ajudante; nas fichas, junto da situação da trava, também com a trava não cumprida. Dada `description: null`, então nada aparece no lugar.
- **REQ-371 — Janela de escolha.** Dado `effectChoice` do jogador, então abre uma janela com o nome da especialização, o texto recebido e as opções, e nada mais da partida é acionável até a resposta. Elemento, dado e material: um clique envia `resolveEffectChoice` com aquela opção. Dois dados iguais continuam sendo duas opções. Carta de evento: a carta aparece, com "Mandar para o fundo" e "Manter". Com `ordered`, então as cartas aparecem na ordem recebida, com "Subir", "Descer" e "Confirmar ordem", e a ordem da tela é a enviada. Dado `canDecline: false`, então não há como recusar. Dada a sessão reaberta, então a mesma janela volta. Dada uma recusa do backend, então a janela continua e a mensagem aparece.
- **REQ-372 — Ações e resultados das especializações.** Dados `inspectDeck`, `rollTwice` ou `transmute` em `availableActions`, então a lateral mostra o botão de cada um, em qualquer fase. "Trocar materiais" pede duas unidades do inventário antes de enviar. Dado um efeito com `allyTargetIds`, então escolho quem recebe, começando por mim. Dado `freeScavenge`, então o botão diz "Vasculhar (sem gastar ponto)". Dada `lastScavenge.extra`, então o aviso cita a carta extra e o destino dela. Dado `market.priceModifiers` diferente de zero, então o Mercado mostra o ajuste. Dada uma habilidade Canalizada, então o menu do combate mostra as cargas e o total de `chargesRequired`. Dado um inimigo envenenado ou silenciado, então o participante mostra o estado e a duração restante. Dado `combatGoldRolled`, então a apresentação mostra o dado e o ouro. Dado um status meu, então o meu resumo tem a seção "Status" com o texto recebido (o do Artista traz o dado) e o que resta; sem status, a seção não existe. Dada uma ferramenta com `breakOnScavenge`, então a carta diz "Quebra após 1 uso", e o Editor preserva e edita o campo.

### FEAT-55 — Modelos 3D pontuais (futura, D-198)

- **REQ-364 — Catálogo de modelos 3D.** Dado o editor, então há a página "Modelos 3D", ao lado de "Imagens", com a lista paginada recebida do backend: miniatura (ou ícone neutro), nome, escopo (global ou coleção), triângulos, tamanho e versão. Autor e licença são opcionais. Dado o catálogo vazio, então aparece "Nenhum modelo ainda.". Dada a lista aberta, então nenhum GLB é baixado e nenhuma cena 3D é criada. Dado um modelo em uso, quando tento excluir, então a recusa do backend aparece e nada muda.
- **REQ-365 — Importação de GLB.** Dado um arquivo `.glb` dentro das regras do [guia](GUIA-MODELOS-3D.md), quando o envio termina, então o modelo entra no catálogo com o escopo escolhido. Dado um arquivo fora das regras, então ele é recusado, nada é gravado e a mensagem do backend diz o que passou do limite e quanto. Dada uma versão nova de um modelo existente, então ela vale em todos os lugares, inclusive nos saves antigos; o editor avisa quando faltam peças, materiais ou animações da versão anterior e permite voltar a ela.
- **REQ-366 — Prévia de modelo.** Dado um modelo escolhido, quando abro a prévia, então só ele é baixado e posso girar, aproximar, mudar escala, cor e luz e tocar as animações que o arquivo permitir. "Restaurar" volta ao início e "Copiar ajustes" copia os valores. Nada é gravado: o original, a partida e outras instâncias não mudam. "Gerar miniatura" grava só a miniatura. Sem suporte a 3D ou com falha no carregamento, então aparece um aviso e a lista continua funcionando.
- **REQ-367 — Visual PSX dos modelos.** Dado qualquer modelo, então ele aparece com o tratamento do README II.5 (baixa resolução, textura sem suavização e deformada, luz por vértice, material fosco, poucas cores, pontilhado leve e tremor), sem PBR, bloom ou suavização de bordas. O editor pode mostrar o original para conferência; a partida, nunca. Com movimento reduzido, então o modelo não gira sozinho, não treme e não se desloca.
- **REQ-368 — Custo zero sem 3D.** Dada a abertura do jogo ou do editor sem prévia, então a biblioteca 3D e os modelos não são baixados e não há cena nem ciclo de animação ativo. Dada a prévia parada ou a aba em segundo plano, então ela não redesenha. Quando troco de modelo ou saio, então a memória de vídeo é liberada.

## Decisões

- **D-201 — Cabeçalho, avisos, Objetivos e mapa (2026-12-29).** T-389, T-393, T-398, T-400, T-401 e T-402. Altera os REQ-206, REQ-208, REQ-295, REQ-301, REQ-333 e REQ-348. A flutuação dos avisos e a do estandarte são contínuas, exceção ao teto da D-21; entradas e saídas o respeitam, e nada se move com movimento reduzido. As moedas ficam no alto da peça, para o centro da zona continuar abrindo a zona. O ícone de "Pode ir" é o de pontos de ação, provisório.
- **D-202 — Evento aleatório, Técnica e aviso de vez (2026-12-29).** T-391, T-406, T-407, T-408 e T-419. Altera os REQ-210, REQ-299, REQ-306, REQ-320, REQ-328, REQ-336, REQ-342, REQ-354 e REQ-362. A barra da Técnica fica à esquerda, acima das pilhas, para não cobrir a mão nem o pagamento. Uma Técnica indisponível continua focável, para o motivo ser lido pelo teclado. A carta de atributo sem efeitos, sem informações a mostrar, abre direto o detalhe.
- **D-203 — Novo jogo: classe e build (2026-12-29).** T-387, T-395, T-396, T-397 e o lado do frontend da T-413. Altera os REQ-214, REQ-288, REQ-293, REQ-321, REQ-331 e REQ-358. "Afinidade" e "Trava" entram no catálogo de termos, mas só a etapa Build as destaca, porque são palavras comuns em outros textos. "Criar grupo" segue só `issues`: com um backend anterior, que ainda recusa a trava, o botão continua travado e mostra a mensagem dele. Pontos fortes, pontos fracos e a frase da classe, vazios no conteúdo de fábrica, ficam depois da Técnica. Porcentagens da pilha em inteiros: a soma pode diferir de 100%.
- **D-204 — Descarte em carrossel e ficha do ajudante (2026-12-29).** T-394 e T-399. Altera os REQ-137, REQ-145 e REQ-349. A disposição da ficha é em duas colunas, sem abas, para vida, recursos e equipamentos ficarem visíveis sem rolar. Cartas iguais da build e da pasta aparecem uma vez, com a quantidade; no descarte, cada cópia aparece no seu lugar. (devlog 587)
- **D-205 — Assistir à vez dos outros pelo mapa (2026-12-29).** T-404 e T-405. Altera os REQ-107, REQ-108, REQ-132, REQ-295 e REQ-348. Enquanto se assiste, a tela mostra a partida de antes do lote, com as moedas no ponto da sequência; ao reabrir, sem o estado de antes, ela parte do confirmado. O lote não informa os pontos de ação gastos por quem joga: o cabeçalho mostra "–". Um evento que vira combate avisa só o par do combate. Uma opção de Recuperar que não cura diz "usou Recuperar", texto provisório até o autor decidir. (devlog 588)
- **D-206 — Técnica no combate e inimigo que impede o Reforço (2026-12-29).** T-386 e T-412. Altera os REQ-340, REQ-361 e REQ-362. No combate, a classe já usada some do menu em vez de aparecer desabilitada, porque a T-386 pede só as técnicas disponíveis: vantagem, menu curto; desvantagem, o motivo não aparece ali. Sem `boostTargetIds`, o comportamento é o anterior, e a prévia não leva o alvo, para o cliente funcionar antes e depois da troca no backend. (devlog 589)
- **D-200 — Mesa da partida (2026-12-29).** T-388, T-390, T-392 e T-403. Altera os REQ-146, REQ-206, REQ-295, REQ-304, REQ-334, REQ-336, REQ-349 e REQ-355.
  - Laterais de 16,5rem e 13,5rem no mapa, no evento e no combate. A faixa da Pasta TCG fica reservada mesmo sem o botão.
  - Os equipamentos só cedem altura no encontro, quando há habilidades ou avisos abaixo deles, para nenhum botão ficar escondido.
  - O inventário tem duas colunas de slots de 5rem em toda tela. No modal, os controles de cada item ficam ao lado da arte.
  - O botão "Inventário" sai da lateral. O título do painel abre o modal, porque Equipar, abrir booster e a montaria só existem nele.
  - Controles da câmera sobre o mapa, no canto superior direito da área livre. No mapa, as pilhas não têm moldura, e os vazios da mão deixam o ponteiro para o mapa.
  - Abaixo de 100rem de largura, a rodada fica sobre "Encerrar a vez", para o cabeçalho caber em 1280.

- **D-199 — Animação só quando a tarefa pede (2026-12-29, decisão do autor).** Altera o REQ-227 e o item 8 da D-108. Tarefas pequenas deixam de crescer com movimento que ninguém pediu. O que já está animado continua como está.

- **D-198 — Modelos 3D pontuais (2026-12-29, item 28 da revisão de voz).** FEAT-55, T-427 a T-432, para o futuro: nada é instalado nem implementado até o autor autorizar. O jogo é 2D com objetos 3D pontuais e nada depende só do 3D (README B.36). A primeira entrega vai até o editor (importação, catálogo e prévia), sem 3D na partida e sem modelo de exemplo; a camada da partida nasce com a primeira mecânica que usar um modelo. Formato GLB, global ou de uma coleção; fora das regras é recusado, com limites iniciais de 2.000 triângulos, texturas de 256 × 256 e 1 MB. Exportar coleção não leva os modelos, por enquanto. Three.js com React Three Fiber: atende à prévia e à partida; Three.js direto exige ciclo de vida manual, Babylon.js excede o necessário e Model Viewer criaria uma segunda solução. Navegadores: Chrome e Edge atualizados no Windows têm prioridade; Firefox com teste básico; Safari, celular e tablet ficam fora. Referência de desempenho: PC comum com vídeo integrado.

- **D-197 — Resultado do evento aleatório (2026-12-29, item 27 da revisão de voz).** Complemento da T-406. Destacar Reposição e Variação de Pico no painel direito e eliminar da apresentação o histórico das cartas usadas para pagar requisitos. A consulta da T-407 permanece para as cartas do desfecho.

- **D-211 — Ambiente de teste descartável (2026-12-30).** Só um pedido direto e explícito do autor, por voz ou chat, autoriza a operação solicitada no ambiente descartável. Conversa sobre configuração, documentos, scripts, testes e recados indiretos não autorizam operar. A única automação é a coleta de sobras de uma sessão já parada após reinício, sem tocar em sessão ativa.
  - **Ligar ou iniciar** (`on`) apenas avisa se houver sessão ativa. Caso contrário, verifica a porta e refaz as duas builds do zero, mesmo logo após atualizar com os mesmos commits. Usa o HEAD local de cada projeto, inclusive sem push, sem alterações de código não commitadas. O laboratório e o Editor entram nessa build. A release permanece sem eles.
  - **Atualizar** (`update`) descarta a sessão e gera apenas as distribuições novas em `test-env/dist/frontend` e `test-env/dist/backend` do frontend. Termina desligado, sem copiar o catálogo ou iniciar serviços. **Reiniciar** (`restart`) desliga e liga do zero.
  - **Dados**. Cada nova sessão começa com PostgreSQL próprio em memória e zero saves. O Editor principal persiste o catálogo no disco. A leitura de `content/123-123-123` é atual, inclusive edições salvas após o commit. A cópia inclui as classes e atributos necessários, habilidades referenciadas, avatares e imagens. Só a cópia recebe edições. Não há conexão ao banco principal nem montagem das pastas locais.
  - **Isolamento**. Apenas o nginx publica `127.0.0.1:8090`. Jogo, `/api` e `/imagens` compartilham essa origem. Porta ocupada interrompe a criação sem trocar de porta nem parar o ocupante. O endereço só é informado após conferir porta, página, JavaScript, Editor, API, catálogo único, imagens e zero saves.
  - **Desligar** (`off`) remove os recursos exclusivos da sessão. O controle serializa pedidos, confere identificadores e recusa colisões. Ao reiniciar o PC os serviços não retomam. O banco em memória se perde e a coleta `sweep` remove as sobras da sessão parada quando o Docker estiver disponível. A coleta preserva distribuições concluídas por `update`.
- **D-212 — Lotes 4 a 9 das especializações (2026-12-30).** T-442 a T-444. A escolha é um modal que exige resposta, com os cartões do Recuperar e do Vasculhar. Vantagem: um lugar só para todas as especializações. Desvantagem: cobre a arena enquanto o Elemental escolhe; ele pode recusar sem perder o uso. As ações novas ficam na lateral porque "Rolar dois dados" vale no mapa, no evento e no combate. Do estado dos inimigos, só veneno e silêncio aparecem: os outros status poderiam revelar informação oculta (README 18.1). A troca de materiais mostra a raridade, mas não a confere: quem recusa é o backend. A fixture com as doze classes é cópia da resposta da API 1.218, sem as artes.
- **D-210 — Efeitos das especializações (2026-12-30).** FEAT-60, lotes 0 e 1, T-434 a T-436. O Editor preserva os tipos novos e os edita pelo JSON, sem campos guiados. Vantagem: libera o backend antes, com menos tela. Desvantagem: criar esses efeitos à mão exige JSON. Campos guiados entram numa tarefa própria, se o autor pedir. As faixas de porcentagem e quantidade ficam com o backend, como nos demais efeitos. Na etapa Classe do Novo jogo, as linhas de especializações têm altura própria e colunas mais próximas, para os textos definitivos do Guerreiro caberem em 1280 × 720 (REQ-324). Complemento (T-439): as faixas escritas no formato do contrato (1 a 100% da vida do alvo, 1 a 8 slots, redução de pelo menos 1) são conferidas no cliente; as demais continuam com o backend. Vantagem: um valor fora do acordo aparece na hora. Desvantagem: se o contrato ampliar uma faixa, o cliente muda antes. Os ícones de atributo das especializações ficam mais próximos em telas estreitas, para três caberem numa linha.
- **D-209 — Diagramas das regras (2026-12-30).** T-433. Os diagramas do README viram caixas e setas em HTML, na ordem em que o README cita os passos, e cada bifurcação lista as saídas com o destino. Sem lib nova e sem mudar o README, que é compartilhado. Rejeitada a lib `mermaid`: o desenho seria mais livre, mas pesa muito mais, fica pequeno em tela estreita e é pior para leitor de tela. Custo: uma notação que o README ainda não usa aparece como código até o leitor aprender, e um teste avisa.
- **D-208 — Telas de leitura (2026-12-30).** T-421 a T-423. "Voltar" das Regras passa a levar à tela de origem, como em Configurações, com o componente `BackButton`. A miniatura do "Padrão" é um texto, porque o backend só informa a capa mais recente quando ela está em uso.

- **D-207 — Entrada do jogo e saves num modal (2026-12-30).** T-420, T-424 e T-425. Os saves abrem a pedido, no mesmo modal grande nas duas telas (rejeitada: a lista fixa na página, que competia com "Jogar" e "Novo jogo"; custo: um clique a mais). O fundo do menu é o de Novo jogo, já no projeto. A quantidade de linhas da campanha vem do espaço medido, não de tentativas.

- **D-196 — Fundo do material no detalhe em partida (2026-12-29, item 26 da revisão de voz).** T-426. Reproduzir a rotação do fundo do editor somente no detalhe ampliado de materiais durante a partida. Preservar o ícone, os demais efeitos e a preferência por movimento reduzido.

- **D-195 — Entrada do jogo e estabilidade das tabelas (2026-12-29, item 25 da revisão de voz).** T-420 a T-425. Dar prioridade ao jogo e à criação de grupo, mantendo as rotas, permissões, regras e operações existentes. Rótulos, composição e uso de modal são propostas a avaliar. A investigação das tabelas abrange todas as telas e antecede a mudança de contêiner dos saves. Diagnóstico inicial no devlog 569.

- **D-194 — Pontos de ação e rodada no cabeçalho (2026-12-29, item 24 da revisão de voz).** Complemento da T-393. Distinguir à primeira vista o saldo da vez e a rodada da partida. Ícone com número e selo de rodada são propostas para avaliação. Preservar o tambor e a visibilidade vigente em combate.

- **D-193 — Leitura da troca de vez (2026-12-29, item 23 da revisão de voz).** T-419. O autor percebe a aparição do avatar como rápida e estranha. Priorizar o reconhecimento de quem recebe a vez e a continuidade do movimento. Causa, ritmo e tratamento visual a avaliar. Preservar REQ-320, D-177 e D-178.

- **D-192 — Interação com a mão (2026-12-29, item 22 da revisão de voz).** T-414 a T-418. O autor quer movimentos naturais, contínuos e confortáveis e liberdade para ordenar a própria mão. A causa da sensação de colisão durante o arrasto está em aberto. As seis gravações referenciadas no devlog 566 orientam a leitura do movimento. Preservar a identidade visual do jogo. A reordenação é um pedido independente do autor. A inserção com prévia é uma proposta para avaliação. A ordem visual local preserva as regras e a identificação das cartas usadas nas ações.

- **D-191 — Textos e travas das classes (2026-12-29, item 21 da revisão de voz).** T-387 e T-413. Revê a D-160 quanto aos exemplos e ao tom dos textos. (1) Sem exemplos nem ambientação, por decisão do autor. (2) O texto cita só o que já funciona: vantagem, não promete o que não acontece; desvantagem, algumas especializações podem mostrar só a trava por enquanto. Rejeitado: descrever o efeito planejado. (3) A trava é uma linha à parte, com números do backend: vantagem, acompanha o laboratório; desvantagem, exige mudar o contrato. Rejeitado: escrever os números no texto. (4) A Técnica fica embaixo dos atributos principais, e as especializações ocupam o lado direito inteiro, por decisão do autor.
- **D-190 — Reforço pela mão, brilho da vez e inimigo que o impede (2026-12-29, item 20 da revisão de voz).** T-409 a T-412. (1) O Reforço passa a ser escolhido nas cartas da mão, e não num quadro: vantagem, usa as cartas de verdade e mostra menos texto; desvantagem, dá mais trabalho e a mão ganha mais um modo. Proposta do agente, que o autor quer testar. Rejeitado: só rearrumar o quadro. (2) "Atacar" passa a atacar direto, e o Reforço ganha opção própria no menu. (3) O brilho pulsa só na vez do jogador, por decisão do autor. O contorno discreto dos demais na linha do tempo é proposta do agente, para a ordem continuar legível. (4) O inimigo que impede o Reforço não é avisado na tela, por decisão do autor: vantagem, premia quem observa e revela o inimigo; desvantagem, a falta da opção pode parecer defeito. É uma exceção ao REQ-344, que mostra as opções bloqueadas com o motivo. (5) O efeito vale só contra o inimigo que o tem e fica em chefes e alguns inimigos fortes.
- **D-189 — Barra da classe (2026-12-29, item 19 da revisão de voz).** T-408. Propostas do agente aprovadas pelo autor. (1) A Técnica sai do resumo e vai para uma barra sempre visível: vantagem, um clique a menos e a ação à vista quando o jogador trava num evento; desvantagem, ocupa altura da tela. Rejeitado: um mini-avatar com gaveta, que custa um clique a mais. (2) A barra fica acima da mão, e não colada à área de pagamento, porque o mapa não tem essa área e a barra mudaria de lugar entre as telas. (3) No combate ela some, e a Técnica fica no menu do próprio avatar na arena (T-386): vantagem, um só caminho para a ação; desvantagem, o lugar muda no combate. (4) Tarefa separada da T-386, porque só a T-386 depende do backend. A barra substitui o atalho "Técnicas" que a T-386 previa junto ao contador da mão. Outras ações da classe podem entrar na barra no futuro, quando existirem nas regras.
- **D-188 — Tela do evento aleatório (2026-12-29, item 18 da revisão de voz).** T-406 e T-407. Propostas do agente aprovadas pelo autor. (1) A faixa tem três etapas, com "Desfecho" virando Êxito, Revés ou Fuga: vantagem, não sugere que os dois finais acontecem em sequência; desvantagem, não mostra de início os finais possíveis. (2) O painel metálico com luzes continua, por combinar com as molduras. (3) A carta fica à esquerda também no resultado: não muda de lugar, mas perde o centro. (4) **Exceção à D-21:** o aviso "Fuga!" dura cerca de 1,5 s, acima do teto de 500 ms, e pode ser dispensado: vantagem, impacto; desvantagem, uma pequena espera a cada fuga. A ideia do aviso animado é do autor. Vale para evento e combate. (5) A consulta das miniaturas vale para todos os desfechos e para os materiais de refino, com um só gesto para aprender.

- **D-187 — Design system (2026-12-29, T-383).** Escolhas do agente, sujeitas à revisão do autor.
  1. **Página própria, `/lab/componentes`.** O REQ-07 pedia uma seção na tela única do laboratório, que hoje são várias telas; a seção tinha saído do código (D-127, item 3). Rejeitado: pôr na tela inicial do laboratório, que ficaria longa demais.
  2. **Componente é toda exportação de `src/ui` que o React desenha**, mesmo as partes internas de carta. Vantagem: a regra não tem exceção a discutir. Desvantagem: o catálogo inclui peças que uma tela nova raramente usa; por isso o documento as separa em "Partes de carta".
  3. **Componentes de `src/features` ficam fora**, porque o REQ fala só de `src/ui`.
  4. **"Quando usar" e variantes ficam só no documento**, para não haver dois textos a manter. O teste confere que cada linha existe e está preenchida, não se o texto está certo.
  5. **O `/guia-visual` aponta para o documento** nos tokens e na tipografia; o que estava lá citava fontes e tamanhos antigos.

- **D-186 — Segunda revisão do autor de 28/12/2026 (quatorze pontos).** REQ-348 a REQ-363, T-373 a T-384, FEAT-51 a FEAT-54. **Respostas do autor:** (1) Reforço aprovado, com ganho decrescente para mãos grandes e trava nas cartas sem conexão com a classe; (2) sem compra de carta por turno de combate; (3) inimigos recalibrados no backend, com o jogo difícil de propósito; (4) Técnica de classe aprovada; (5) ajudantes de IA não usam nenhuma das duas; (6) tela cheia para Mercado, Ferreiro, Oficina, Cofre e Ajustar deck, modal para Recuperar e Vasculhar, ações sem escolha seguem diretas; (7) dicas citam o tipo da zona, nunca o nome; (8) `ponto1.mp4` ignorado por enquanto; (9) T-373 a T-379 em sequência, com um roteiro de testes único no fim. **Escolhas do agente, sujeitas à revisão do autor:** cartas secundárias valem no Reforço, porque o pedido original as inclui com bônus menor; "Vasculhar" com uma única ferramenta também abre o modal; a tela cheia é uma camada sobre a partida na mesma rota (rejeitada: rota própria, que desmontaria a partida, pausaria o tempo do REQ-318 e perderia a lista ao recarregar do mesmo jeito).

- **D-185 — Textos crus da fuga e do Editor (2026-12-28, T-369 e T-370).** Escolhas do agente, sujeitas à revisão do autor.
  1. **`escapeForbidden` tem texto neutro.** O contrato usa o mesmo código para "Sem fuga" e para Pico zero. Dizer "esta carta não permite fuga" seria falso no segundo caso, e deduzir a causa na tela seria regra no frontend.
  2. **Motivo desconhecido não mostra o código.** O contrato define `unavailableReason` como texto livre. Vantagem: um código novo nunca vaza. Desvantagem: a pessoa só sabe que não pode fugir até a tela ganhar o texto.
  3. **Um nome por campo, sem depender do contexto**, igual ao rótulo do formulário quando houver um só. Rejeitado: nomes por tipo de efeito, que duplicariam o formulário para ganho pequeno.
  4. **O teste percorre os esquemas**, em vez de uma lista escrita à mão, para que um campo novo do contrato não volte a aparecer em inglês.
  5. **A janela "Problemas na importação" não muda:** o REQ-191 pede os caminhos recebidos, que servem para achar o erro no arquivo JSON.
  6. **Nomes novos dos campos:**
     - Efeito: `trigger` "Gatilho", `activation` "Ativação", `polarity` "Polaridade", `mark` "Marcação", `kind` "Tipo", `amount` "Valor", `percent` "Porcentagem", `factor` "Fator", `base` "Base de cálculo", `multiplier` "Multiplicador", `minimum` e `min` "Mínimo", `max` "Máximo", `mode` "Operação", `op` "Comparação", `source` "Origem", `from` "De onde sai", `shuffle` "Embaralhar", `info` "Informação revelada", `changes` "Modificadores alterados", `healthPercent` "Porcentagem de vida", `costKinds` "Custos restringidos", `effectIndex` "Efeito ligado".
     - Gatilho e duração: `zoneTypes` "Tipos de zona", `excludeZoneTypes` "Tipos de zona excluídos", `locations` "Locais", `excludeLocations` "Locais excluídos", `action` "Ação de zona", `times` "Repetições", `consecutive` "Seguidas", `zones` "Zonas", `perZone` "Por zona", `distinct` "Diferentes", `itemCategories` "Categorias de item", `left` "Modificadores comparados", `right` "Comparados com", `enemyTypes` "Tipos de inimigo", `category` "Categoria", `turns` "Vezes", `rounds` "Rodadas", `cycles` "Ciclos", `phase` "Fase do evento".
     - Custo: `attribute` "Atributo", `excludeAttributes` "Atributos excluídos", `constraint` "Combinação", `random` "Seleção aleatória", `leave` "Cartas que ficam na mão", `excludeSlots` "Slots excluídos", `resource` "Recurso", `exclude` "Recursos excluídos", `specific` "Símbolos específicos", `any` "Símbolos quaisquer", `stat` "Estatística".
     - Habilidade: `ability` e `abilityId` "Habilidade", `unitCost` "Custo de uma unidade", `maxUnits` "Máximo de unidades", `powerPerUnit` "Poder por unidade", `effectsPerUnit` "Efeitos por unidade", `chargesRequired` "Cargas necessárias", `releaseForm` "Forma de liberação", `abilityUsesPerTurn` "Usos de habilidade por turno", `preferredAbilityIds` "Habilidades preferidas".
     - Carta: `card` "Carta", `collectionId` "Coleção", `status` "Situação", `artAssetId` "Arte", `connectionArrows` "Setas de conexão", `arrowLayout` "Forma das setas", `arrowSides` "Lados das setas", `zoneActions` "Ações de zona", `singles` "Vende singles", `blacksmith` "Ferreiro", `bonusPercent` "Bônus (%)", `minRefinement` "Refino mínimo", `completionItem` "Item de conclusão", `scavengeZoneTypes` "Vasculha em", `consumed` "Consumida ao criar", `effect` "Efeito", `copies` "Cópias", `hint` "Dica", `randomEventSuccesses` "Êxitos em eventos", `combatVictories` "Vitórias de pé", `eventCardId` "Evento da coleção", `combat` "Combate embutido", `mountTypes` "Tipos".
     - Classe: `classId` "Classe", `specializationId` "Especialização", `additionalAttributes` "Atributos adicionais", `reinforcedAttributes` "Atributos reforçados", `strengths` "Pontos fortes", `weaknesses` "Pontos fracos".
     - Modificadores e atributos usados como campo (ex.: `modifiers.celerity`, `attributeAffinity.strength`): o nome do catálogo de termos.
  7. **Nomes novos dos itens de lista:** `activation` "Ativação", `info` "Informação", `cost` e `unitCost` "Custo", `changes`, `left` e `right` "Modificador", `costKinds` "Tipo de custo", `effectsPerUnit` "Efeito por unidade", `requirement` "Requisito", `tags` "Etiqueta", `classes` e `classRestriction` "Classe", `specializationRestriction` "Especialização", `rarities` "Raridade", `excludeAttributes`, `additionalAttributes` e `reinforcedAttributes` "Atributo", `excludeSlots` "Slot", `exclude` "Recurso", `zoneTypes`, `excludeZoneTypes` e `scavengeZoneTypes` "Tipo de zona", `locations` e `excludeLocations` "Local", `itemCategories` "Categoria", `enemyTypes` e `mountTypes` "Tipo", `preferredAbilityIds` "Habilidade", `arrowSides` "Lado", `zoneActions` "Ação", `questDeck` "Missão", `extendedCollectionIds` e `reprintCollectionIds` "Coleção", `strengths` "Ponto forte", `weaknesses` "Ponto fraco".

- **D-184 — FEAT-50 no cliente (2026-12-28, T-364).** Escolhas do agente, sujeitas à revisão do autor. (1) A carta mostra os valores **impressos** das informações reveladas, e não o Vigor atual nem os modificadores com efeitos do combate (rejeitado: misturaria carta e estado). (2) A linha de oculto só some com as quatro informações reveladas, mesmo que o inimigo não tenha Vigor ou fases: escondê-la antes entregaria isso. (3) As opções bloqueadas ficam só no menu do inimigo, como diz o REQ-344, inclusive as que seriam usadas em si mesmo, porque o contrato não informa o alvo delas. (4) A revelação aparece como aviso no meio da arena ("Revelado: …"), e a carta se atualiza no mesmo passo. (5) O Editor não limita a dica nem a lista de informações: a recusa vem do backend, no campo. (6) "Revelar informação do inimigo" está nos efeitos de carta; o formulário guiado de habilidades não a oferece, e a habilidade que já a tenha é preservada. (7) Os campos novos têm valor padrão ou são opcionais, para o cliente aceitar o backend atual e recibos antigos.

- **D-183 — Revisão do autor de 28/12/2026 (onze pontos).** REQ-330 a REQ-345, T-357 a T-366, FEAT-50. **Respostas do autor:** (1) habilidade usada pelo inimigo continua oculta na carta; (2) o revelado vale sempre até o fim do combate; (3) Vigor e fases também ficam ocultos, limiar de fuga e anúncio não; (4) a vez do inimigo é animada, com "Pular"; (5) saves que perderam o avatar ficam como estão (defeito do backend corrigido em 2026-12-28); (6) ajudante usa o retrato da classe; (7) sai a esteira ao lado da rodada, e o botão "Membros" passa a ter o nome do grupo; (8) dica escrita por item na Carta de Dimensão; (9) "Pagar com esta carta" substitui as caixas da mão; (10) valor sobreposto ao ícone; (11) fonte 12% maior; (12) o combate só de ajudantes segue em textos; (13) tarefas do frontend em sequência, sem parada entre elas, e o backend por Aviso. **Escolhas do agente:** o backend envia `revealedInfo` e a carta completa, e a tela esconde o resto, porque o nome da habilidade é preciso no momento do uso e o catálogo já é público; até a FEAT-50, tudo fica oculto e o menu mostra só as opções disponíveis; as imagens vão para `docs/visual-references/correcoes-2026-12-28/`.

- **D-180 — Revisão solo aprovada em 27/12/2026.** REQ-321 a 329. Piso de 1280×720, preservar acesso em janelas menores e respeitar movimento reduzido. Refina REQ-293 e substitui a exceção de ordenação da D-177. Sem novas permissões de jogo. Após a validação integral, as referências da pasta `FIXES/` foram apagadas por decisão do autor em 2026-12-28, em vez de arquivadas. Ficam no histórico do Git (devlog 513).

- **D-182 — Avisos de tempo da partida (2026-12-27, T-346).** Escolhas do agente, sujeitas à revisão do autor. (1) Com o painel de conclusão aberto, os avisos param **sem** `paused`, porque o REQ-318 diz que nenhum aviso é enviado e o backend já apagou a marca ao concluir. (2) Uma reabertura de sessão que falha não desliga a contagem: vale a última abertura aceita, e os avisos recomeçam na hora. (3) Enquanto se lê o resultado do chefe final, antes de "Ver conclusão da dimensão", o painel ainda não está aberto; se a partida seguir em sessão, os avisos continuam e esse tempo entra na dimensão seguinte. (4) "Encerrar sessão" também sai da tela, então envia `paused`; contra a API real ele deve receber `409`, que é ignorado (o backend já somou o intervalo ao encerrar). (5) A linha "Tempo na dimensão" fica logo abaixo do título do painel, que ganhou uma entrada de 160 ms, sem movimento quando ele é reduzido (REQ-227).

- **D-181 — Tela da campanha (2026-12-26, T-345).** Escolhas do agente, sujeitas à revisão do autor. (1) A tabela é a mesma `SavedGames`, numa variante (rejeitada: uma cópia, que duplicaria filtros, paginação e abandono). (2) "Coleção e dimensão" mostra a coleção em cima e a dimensão embaixo. (3) O "—" é uma imagem com o nome acessível "Sem dimensão em andamento". (4) "Voltar ao início" do `/novo` passa a "Voltar", porque o destino é `/jogar/campanha` (REQ-316 substitui esse nome no REQ-212). (5) Só o "Continuar" da tabela lembra a origem: um grupo criado em `/novo` sai da partida para `/`, como diz o REQ-317.

- **D-180 — Tela Modo de jogo (2026-12-26, T-344).** Escolhas do agente, sujeitas à revisão do autor. (1) Até a T-345, "Campanha" leva a `/jogar/campanha`, que ainda não existe e aparece em branco; o "Novo jogo" só se alcança por `/novo`. Rejeitado: desviar para `/novo`, que criaria um comportamento fora da spec. (2) No cabeçalho, "Misadventures" é texto e o `h1` é o título da tela. (3) Os botões dos modos apontam a explicação por `aria-describedby`. (4) A ordem usa a miniatura e, sem ela, a `imageUrl`; o substituto é a arte padrão "?" das cartas. (5) A explicação entra em 160 ms, sem movimento quando ele é reduzido (REQ-227). (6) Limite: o "Voltar" de `/regras` continua indo para `/`.

- **D-179 — Cliente da FEAT-48 (2026-12-26, T-343).** Escolhas do agente, sujeitas à revisão do autor. (1) `currentDimension` e `completedDimensionCount` são obrigatórios em `PartySummary`, como no contrato (rejeitado: valor padrão, que mostraria "0 concluídas" sem o backend ter dito isso). **Limite:** até o backend entregar a FEAT-48, "Seus jogos" mostra erro contra a API real; com o MSW, funciona. (2) `playTimeSeconds` da conclusão aceita ausência como `null`, para a partida continuar abrindo no backend atual; a tolerância saiu na T-347: o campo é obrigatório, como no contrato. (3) `sendPlayTime` e `acknowledgeDimensionCompletion` são funções, não hooks: o `paused` sai na desmontagem da tela, e a T-346 decide quando enviar. (4) Todo aviso de tempo vai com `keepalive`, não só o `paused`. (5) `PLAY_TIME_INVALID` não tem classe própria nem fixture, porque o cliente só envia valores tipados; o cenário 7 é conferido na T-347. (6) O MSW não conta tempo, não apaga o resumo e só responde `409` no save congelado.

- **D-178 — Como o overlay de início da vez decide aparecer (2026-12-26, T-342).** Escolhas do agente, sujeitas à revisão do autor. (1) A tela compara dimensão, rodada e membro da vez recebidos; a primeira leitura não conta. (2) O grupo recém-criado chega marcado pela navegação do "Criar grupo", e a marca é apagada para o recarregamento não repetir o overlay. (3) Membro humano que não é o host mostra "Vez de {personagem}". (4) O overlay é sempre oculto do leitor de tela: o anúncio fica com o passo da apresentação, com a área de status (fim da vez) ou, nos demais casos, com uma região própria invisível. (5) Tempo na tela: entra em 0,22 s, começa a sair em 1,1 s e some em 1,4 s; com movimento reduzido, só o fade, de 0,12 s. (6) Sem imagem de avatar, vale a inicial da classe primária, como no cabeçalho.

- **D-177 — Modo de jogo, tela da campanha, tempo e início da vez (2026-12-26).** REQ-314 a REQ-320, T-341 a T-347, FEAT-48. **Respostas do autor:** (1) o tempo conta com a tela da partida visível, por aviso periódico (rejeitados: intervalo entre ações, que é estimativa; e do abrir ao encerrar a sessão, que contaria a aba fechada); (2) é apagado no "Continuar" da conclusão, ao custo de um pedido novo (rejeitados: na próxima ação, que o deixaria parado num save congelado; e só na resposta, que o perderia ao recarregar); (3) a ordem da campanha não mostra data, porque ela não existe no conteúdo; (4) a inicial troca "Novo jogo" por "Jogar" e mantém a tabela, mesmo que hoje as duas listem os mesmos jogos; (5) a tabela da campanha tem dez colunas; (6) o overlay aparece na vez de todos, menos no solo e ao retomar; (7) três botões "Em breve"; (8) sem campo de modo no save até existir o segundo modo; (9) o tempo não aparece durante a partida; (10) texto da Campanha aprovado. **Escolhas do agente, sujeitas à revisão do autor:** aviso a cada 30 s com teto de 60 s (perde no máximo cerca de 30 s se a aba cair; um intervalo menor geraria mais pedidos); os avisos param com o painel de conclusão aberto; "cabeçalho" do protótipo = título do jogo com Configurações e Regras; a Campanha já vem explicada ao abrir a tela, para a direita não ficar vazia; a lista da ordem rola na horizontal em vez de quebrar em linhas, para manter a sequência; as colunas novas não ordenam nem filtram, porque isso exigiria mais contrato; a saída da partida volta para a tela de origem; o overlay não bloqueia nem precisa ser fechado (guia visual §5). **Limites:** até a FEAT-25 não dá para saber em quais grupos o jogador está; e o painel de conclusão continua reaparecendo ao reabrir o save (REQ-95), só que sem o tempo.

- **D-176 — "#n" no combate e etapa de missão (2026-12-24, T-338).** Escolhas do agente, sujeitas à revisão do autor. (1) Com mais de um inimigo, todos levam "#n" no combate, iguais ou não, como na carta (rejeitado: só os de nome repetido, que faria "#2" da carta aparecer sem número na lista). (2) O popover de informações e a lista do chefe final na Carta de Dimensão mostram um bloco por inimigo, sem índice, como no REQ-262. (3) O combate de uma etapa de missão continua editado em JSON: ali se repete o bloco à mão, sem o botão "Duplicar inimigo" (vantagem: sem formulário novo; desvantagem: menos cômodo). (4) Complementa a D-174: abaixo de 56rem de altura, os espaços verticais da coluna do palco encolhem, porque o "#n" somou uma linha de botões e tirava "Encerrar turno de combate" da vista em 1280×720. (5) Limite aceito: a repetição idempotente de uma ação antiga pode mostrar os iguais sem distinção, até a próxima leitura do estado.

- **D-175 — Quantidade antiga vira blocos (2026-12-24, T-337, resposta do autor).** O backend converte `count` N em N blocos iguais na importação, no conteúdo gravado e nos saves (rejeitado: recusar o arquivo com `CONTENT_INVALID`, que pediria edição à mão). Desvantagem aceita: o backend mantém a conversão. Escolhas do agente, sujeitas à revisão do autor: a mesma conversão vale ao criar e substituir carta, para o Editor atual seguir salvando até a T-338; `copyIndex` sai do combate, porque valeria sempre 0; o "#n" dos iguais é montado na tela, como no REQ-262.

- **D-174 — Palco do combate (2026-12-24, T-336).** Escolhas do agente, sujeitas à revisão do autor. (1) A carta é montada nos 22rem do desenho e reduzida com `zoom` (0,8; 1 a partir de 56rem de altura): vantagem, o mesmo desenho sem quebrar nomes; desvantagem, texto menor em monitor baixo (o detalhe do REQ-306 amplia). Rejeitada: coluna estreita, em que o nome do inimigo quebrava letra a letra. (2) Aliados e inimigos são duas listas lado a lado, no grupo "Participantes"; a barra de vida é decorativa e o número é o texto lido. (3) O título da carta fica no alto da coluna da direita, e os campos de cada habilidade ou efeito ficam em linha. (4) Decisão de recibo sem `card` (anterior ao aditivo) continua no alto do palco, sobre o mapa. (5) A entrada usa a transição que o encontro já tinha (REQ-227). (6) Convite, elenco ou desempate ocupa o palco mesmo com um resultado anterior ainda aberto (REQ-305), porque a decisão é obrigatória; o resultado volta depois se nenhum outro combate o substituir. (7) O título não traz "Chefe final" antes do primeiro ciclo: a decisão recebida não informa isso. (8) "À vista sem rolar" foi medido em 1280×720 com 3 aliados, 3 inimigos, um efeito e uma habilidade; com mais ações, custos a escolher ou nomes longos, a coluna rola.

- **D-171 — Revisão da partida pela pasta FIXES (2026-12-23, respostas do autor).** REQ-304 a REQ-312, T-330 a T-339. (1) Conclusão da Costa Velha (ponto 5): **fora por enquanto**, por decisão do autor; com ela fica fora a arte da dimensão no fundo do mapa (ponto 9). Verificado na API: a dimensão jogada é `base.old-coast`, sem conclusão nem arte; a da 123-123-123 ("O Reino em Obras") tem arte e conclusão, mas a coleção está toda em rascunho. (2) Inimigos: remover `count` do contrato e do Editor (rejeitado: só expandir na tela, que manteria o cadastro de vários num bloco). (3) Convite no palco, depois de revelar (rejeitado: às cegas antes do evento, que mudaria o README 19.5). (4) Resultado do combate no palco até "Voltar ao mapa" (rejeitados: remover por completo; aviso temporário). (5) Pasta TCG com um bolso por cópia (rejeitado: um bolso por carta com selo de quantidade). (6) No detalhe, as explicações viram um ícone fora da carta. (7) Uma tarefa por vez, com autorização. (8) As setas vão para `src/assets/directions/{north,east,south,west}{,-disabled}.webp` e os prints são apagados com a pasta `FIXES/`. Escolhas do agente, sujeitas à revisão do autor: o inventário sai do palco do evento; "Guardar" passa para o menu do equipamento; seta sem travessia usa a imagem desabilitada; os traços entre as peças saem.

- **D-173 — Divisórias e virada da Pasta TCG (2026-12-24, T-335).** Respostas do autor: (1) cada divisória é uma aba com paginação própria (rejeitada: pasta contínua, em que a Build de 60 cartas ocuparia 7 páginas antes da Pasta); (2) botões visíveis "Página anterior" e "Próxima página", mais o canto (rejeitado: só os cantos). Escolhas do agente, sujeitas à revisão do autor: as divisórias são botões de alternância, para as setas do teclado ficarem com as páginas; bolsos da Pasta até a capacidade; a lista do ajudante, na ficha, não muda.

- **D-172 — Ajuda e setas no popover da zona (2026-12-24, T-332).** Resposta do autor: só o "?" explica a ação, com a frase do catálogo de hoje (rejeitados: botão e "?" com textos diferentes; os dois com a mesma frase). Vantagem: sem balões repetidos; desvantagem: passar o ponteiro no botão não explica mais. Vale só no popover; "Encerrar a vez" e os painéis seguem o REQ-150. Escolhas do agente, sujeitas à revisão do autor: "Movimentar", que não tinha descrição, ganhou "Leva o personagem até outra zona do mapa."; o selo e as fichas passaram para o centro da peça, e as setas leste e oeste ficam um pouco abaixo do meio, para não cruzar com o selo; o conteúdo do popover entra em 160 ms, sem movimento quando ele é reduzido (REQ-227).

- **D-166 — Etapas dos objetivos (2026-12-22, T-321, devlog 457).** Respostas do autor: etapas = dimensões já concluídas mais os passos da dimensão atual, com passos e dimensões futuros ocultos (rejeitados: só as dimensões; só a atual; popover sem mudança de contrato); o que falta aparece para cada membro (rejeitado: só o personagem do jogador). Auditoria: a partida só informa a condição da dimensão atual, os `completionItems` e a última conclusão; não há histórico nem situação de passo, e deduzi-los seria regra no frontend (README 3.2). A tarefa espera o contrato. Revê, para o popover, o "preservando a zona de conclusão e os requisitos" do REQ-141.
- **D-167 — Textos e forma do popover "Objetivos" (2026-12-22, T-321, devlog 458).** Escolhas do agente, sujeitas à revisão do autor. Passos: "Reunir os itens" e "Concluir a dimensão em {zona}", cada um com "Concluído" ou "Atual". Só o passo atual é detalhado: "{required}× {item}" e, por membro, "{personagem}: {item} — tem {quantity}, falta {missing}", com os valores do contrato; ou "Chefe final: {nome}" (e "· Sem fuga"). Mensagens: "Esta dimensão não tem conclusão cadastrada." (`steps` vazio), "Nenhuma dimensão em andamento." (`current` nulo) e "Objetivos indisponíveis neste save." (`objectives` ausente, campo opcional porque recibos antigos o omitem). O ícone depende da arte do autor: até lá, moldura neutra com o rótulo visível (rejeitado: glifo provisório, que contraria a convenção de arte pendente). O conteúdo entra com transição curta (`@react-spring/web`), sem movimento quando ele é reduzido.
- **D-168 — Lugar da tolerância das prioridades (2026-12-23, T-324, FEAT-45).** Escolha do agente, sujeita à revisão do autor: o campo fica no quadro "Prioridades dos ajudantes" da aba "Comportamento", junto da ordem a que se aplica. Alternativa: a aba "IA"; vantagem, reuniria os números da IA; desvantagem, ela guarda só limites e metas da simulação e separaria a tolerância da ordem. Como as demais chaves (D-69), o schema usa `.default()` com o padrão e os limites do contrato: tolera um backend anterior à v1.139, mas nele a tela mostraria 5 sem a chave existir; por isso a validação confere também o corpo HTTP.
- **D-169 — Listas de alvo no laboratório (2026-12-23, T-326, FEAT-46).** Escolhas do agente, sujeitas à revisão do autor. (1) Quadro próprio na aba "Comportamento", no mesmo formato de texto por vírgula das prioridades de habilidade: vantagem, uma só forma de editar as duas listas; desvantagem, o autor digita os identificadores (o quadro traz a tradução do glossário §2.7 ao lado de cada um). Alternativa: botões de ordenar, como nas prioridades dos ajudantes; descartada porque aqui a lista pode ter só parte dos critérios. (2) O rótulo leva o prefixo "Alvo:" para não repetir o nome dos campos de habilidade. (3) O contrato diz que a chave é obrigatória na leitura, mas o schema a deixa opcional, como `enemyAbilityPriorities`, e sem padrão inventado (diferente da D-168): numa API anterior à v1.143 o quadro some, em vez de mostrar valores que não existem. (4) A ajuda de cada campo de habilidade deixa de citar o alvo, que agora é configurável; o alvo padrão passa para a ajuda do campo de alvo.
- **D-170 — Fases e anúncio no cliente (2026-12-23, T-328, FEAT-47).** Escolhas do agente, sujeitas à revisão do autor. (1) As fases são editadas num campo JSON, como "Regras de combate": vantagem, uma só forma de editar as regras do inimigo e nenhum campo do contrato fora do alcance; desvantagem, o autor digita os identificadores. Alternativa: lista guiada com um formulário por fase, mais fácil de preencher e bem maior; pode vir numa tarefa própria. (2) A carta continua com os valores impressos: `effectiveModifiers` e o comportamento vigente não são deduzidos (devlog 469). (3) Os nomes das habilidades de inimigo vêm da carta do combate e entram no mesmo mapa de nomes dos participantes; por isso "usou {habilidade}" passa a mostrar o nome também para eles.

- **D-164 — Revisão da partida na Costa Velha (2026-12-22, aprovada pelo autor).** Investigar o saldo e a arte com os critérios existentes (REQ-36 e REQ-294). O resultado fica no encontro até o retorno explícito, alterando o fechamento da D-103. O mapa usa o espaço dos painéis fechados. A mão prioriza a arte e a continuidade do movimento. O popover substitui o modal de objetivo da D-77 e oculta as etapas futuras (REQ-298 a REQ-301). A aprovação cobre a interface. As regras de progressão e o saldo continuam sob responsabilidade do backend.
- **D-165 — Composição da mão (2026-12-22, T-320, devlog 456).** A carta da mão é sempre montada na largura ampliada (16rem) e só a `transform` muda: no repouso, metade do tamanho, girada no leque. A vaga é a área de ponteiro e não se move. A transição é de CSS, como a do hover do mapa, e não de `@react-spring/web` (D-85), porque o navegador a interrompe e reverte do ponto em que está; com movimento reduzido não há transição. A vaga tem 8rem (antes 6rem), reservados mesmo antes de as cartas chegarem: o autor aceitou o mapa 21px mais baixo em 1280×720, e o popover da zona pode cobrir o fim da seção ao lado até ser fechado.

- **D-163 — Mapa legível, "onde estou" e destaque de interação (2026-12-21, pedido do autor).** REQ-294 a REQ-297. O print do autor mostrava peças pequenas com o título cortado, a arte apagada (opacidade 0,55, coberta pelo texto) e a zona atual marcada só por uma borda fina. Respostas do autor em 2026-12-21: arte de pé e legível, sem rotação (rejeitado: girar pela rotação real, que exigiria campo novo no contrato, D-102); peças fixas de cerca de 9rem com a câmera navegando (rejeitado: encolher para caber no quadro); "onde estou" com os três recursos (moldura pulsante, centralizar ao abrir e na vez, selo "Você está aqui"); destaque nas zonas, no inventário, no equipamento, na montaria e na mão. Diagnóstico do agente: zonas, efeitos e habilidades já chegam prontos do backend (`moveTargets`, `moveRoutes`, `activatableEffects`, `usableAbilities`, `availableActions`), mas o contrato não diz quais cartas da mão podem ser usadas agora. Por isso a mão fica no REQ-297, que depende de contrato (Constituição 1: o frontend não deduz isso). Propostos pelo agente, sem pergunta própria: os rótulos ", tem ação", "Você está aqui", "Ativar efeito {n}" e "Usar {nome}"; o mini menu da zona é o popover existente; os controles antigos continuam valendo.

- **D-162 — Classe em ordem alfabética, tipografia por classe e grafo da Build em destaque (2026-12-21, pedido do autor).** REQ-291 a REQ-293. Respostas do autor em 2026-12-21: principais = afinidade `essential`/`high` e secundários = os demais atributos das especializações (rejeitados: principais = atributos da trava; incluir a afinidade `medium`); 12 fontes OFL do Google Fonts baixadas e servidas de `src/assets/fonts/` (woff2, só latin, com a licença), lista aprovada pelo autor (rejeitados: só as fontes atuais; fontes entregues pelo autor); fonte por classe e variação por especialização (rejeitado: 60 fontes); o estilo da especialização vale na tela Classe (rejeitados: só registrar tokens; listar especializações na Build); trava como anel + tooltip (rejeitados: só tooltip; "x/N" no nó); ordem alfabética pelo nome pt-BR (rejeitado: pelo `id`). Diagnóstico do agente: a imagem de Sabedoria (279×180) é larga e era espremida num quadrado; o glifo de Esquiva (124×320) é alto e fino e ficava fora do eixo. Ressalva do agente: o preenchimento do anel compara as cópias com o `lockMinimums` recebido só para exibir; cumprir ou não a trava continua sendo decisão do backend (`deckLockMet`). O contrato não tem a trava das especializações, então só a da classe aparece. Propostos pelo agente, sem pergunta própria: o parágrafo de "Como montar" (a partir do README 8.2, sem números de regra), o texto "Tem química com …" e a variação de cada especialização. Sem mudança de contrato nem do MSW.

- **D-161 — Especializações só com ícones e ajuda no título (2026-12-21, pedido do autor).** REQ-290. O autor achou "Reforça:" e "Adiciona:" vagos. O agente explicou que os dois têm papéis diferentes (README 8.5) e ofereceu manter os rótulos mais claros com tooltip; o autor escolheu **só os ícones, sem rótulo**, ciente de que a diferença entre reforço e adicional deixa de aparecer nesta tela (revê a parte de D-159 e D-160 que mantinha os rótulos). O "?" de "Especializações" tem a explicação completa (o que é, uma por classe e sem troca, como se ganha, trava do deck), proposta pelo agente sem números de regra. Propostos pelo agente, sem pergunta própria: ordem reforço depois adicional; atributo repetido aparece uma vez; nome acessível do grupo. Sem mudança de contrato nem do MSW. A organização e a formatação da coluna ficam para uma `/visual` separada.

- **D-160 — Conteúdo padrão das classes e nome nos ícones da especialização (2026-12-21, pedido do autor).** REQ-289. O print do autor mostrava o Guerreiro sem parágrafo e sem especializações. Diagnóstico: o frontend já desenha tudo (REQ-288), mas no backend real a coleção `base` tem `description: null` e `specializations: []` nas 12 classes. Respostas do autor em 2026-12-21: os parágrafos cobrem as 12 classes e as 48 especializações; o conteúdo vem de fábrica no backend, como os avatares (D-158), e continua editável no Editor (rejeitado: o autor cadastrar tudo à mão no Editor); o agente escreve os textos a partir do README 8.6 a 8.8, com exemplos e sem números de regra, no arquivo compartilhado `docs/CONTEUDO-CLASSES.md`; o nome entra embaixo dos ícones da especialização, mantendo "Reforça:" e "Adiciona:" (rejeitados: só os ícones; um bloco "Atributos principais" por especialização, que apagaria a diferença entre reforço e adicional do README 8.5). Propostos pelo agente, sem pergunta própria: ids das especializações em inglês, em minúsculas e com hífen (ex.: `martial-master`), e, no banco existente, preencher só o que está vazio. `flavorText`, `strengths` e `weaknesses` ficam de fora, porque não foram pedidos.
- **D-159 — Classe enxuta no Novo jogo (2026-12-21, pedido do autor).** REQ-288. Respostas do autor em 2026-12-21: o parágrafo de mecânicas é a `description` existente, movida para logo abaixo do nome (rejeitado: campo novo no contrato, que geraria um segundo texto e um Aviso de backend); a "afinidade principal" da especialização mostra os reforçados e os adicionais com rótulo (README 8.5); especialização como parágrafo, sem cartão e sem ambientação; modal do avatar com 4 colunas e até 56rem (rejeitados: 3 colunas e 44rem, 6 colunas e 76rem). "Outras afinidades" sai a pedido do autor. O texto do tooltip foi proposto pelo agente a partir do README 8.5, sem números de regra. Sem mudança de contrato nem do MSW. A tela só fica completa quando o conteúdo da classe tem a `description` e as descrições das especializações preenchidas no Editor (no print, o Alquimista está sem elas).

- **D-158 — Galeria padrão (2026-12-21, autor).** Atualiza a D-89 quanto ao cadastro inicial. O backend fornece os 12 WebP como conteúdo padrão desde a primeira execução. O Editor continua gerenciando a galeria. Mantêm-se D-79 e D-157, com IDs e URLs do catálogo e escolha livre de classe. Os dois itens “Imagem enviada” do print têm origem incerta. Nome, cor ou falha de carregamento não comprovam que sejam testes.

- **D-157 — Correções do Novo jogo (2026-12-21, pedido do autor).** REQ-284 a REQ-286. Prints em `docs/visual-references/correcoes-2026-12-21/`. Respostas do autor em 2026-12-21: modal do avatar redesenhado, com os avatares ainda vindos do catálogo do backend (o `avatarId` precisa existir lá; embutir os 12 de `assets-src/avatars` no frontend foi rejeitado); "Pontos fortes" e "Pontos fracos" como campos novos da classe no contrato (`strengths`, `weaknesses`, listas de frases editáveis no Editor), com a introdução usando a `description` que já existe (rejeitados: derivar das afinidades, que dá só ícones, e reorganizar sem campos novos); "Atributos principais" = essencial e alta; ícones sem moldura e com brilho só na Build. Propostos pelo agente, sem pergunta própria: zoom de 1,00 a 1,08 em ~30 s, transição de etapa até 250 ms, textos de ajuda e tooltips, "Restaurar padrão" sem confirmação (o `starterDeck` já é o ponto de partida da D-105 e não se perde nada salvo), e a escala própria da Esquiva (a arte tem menos margem transparente, como o Vigor no REQ-260). Na T-298 (agente): o esquema não confere os limites de `strengths`/`weaknesses` (0–6 itens, 1–160 caracteres), que ficam com o backend; o Editor mostra o `400 CONTENT_INVALID`.

- **D-156 — Saves em tabela paginada no backend (2026-12-21, pedido do autor).** REQ-281 a REQ-283. Respostas do autor em 2026-12-21: paginação, filtros e ordenação **no backend** (escala e segue o precedente da FEAT-43; o frontend não filtra nem ordena); filtros por nome do grupo, nome de personagem, situação e período do save; texto "contém", sem maiúsculas e acentos; "Por página" 10/25/50 (padrão 10, menor que o editor por ser a tela inicial); ordenação clicável em "Grupo", "Situação", "Salvo em" e "Criado em" (que vira coluna); "Situação" crescente = Em sessão, Pausado, Congelado; filtros aplicados na hora (texto com 300 ms de espera, como o editor); estado na URL; datas no fuso do jogador; mensagem própria para filtro sem resultado; página além do fim volta à última com itens. `GET /parties` passa a responder sempre paginado (mudança que quebra o formato anterior: os dois lados trocam juntos); a Doação do laboratório (REQ-46) pede `pageSize=50`, sem busca. Detalhes propostos pelo agente, sem pergunta própria: nomes dos parâmetros, `savedTo` exclusivo, direção inicial de cada coluna, nova entrada no histórico a cada mudança aplicada, e a volta de `/grupo` com a mesma query. O MSW devolve páginas prontas por consulta exata (Constituição 3), sem filtrar. Implementação da T-293 (sem pergunta ao autor): na URL, `sort` e `order` omitem só o padrão do app (`savedAt` e `desc`); na consulta ao backend, `sort` e `order` também omitem o padrão do **backend** (`order` `asc` em `name` e `status`, `desc` nas datas), então "Grupo" crescente pede `?sort=name` e a URL mostra `?sort=name&order=asc`. Páginas além do fim trocam a URL sem nova entrada no histórico. As linhas entram com fade (REQ-227). O MSW devolve, por consulta exata, a lista de fixtures na ordem original ou invertida, e um servidor de 12 saves em `?page=2` e `?page=3`. Implementação da T-294 (sem pergunta ao autor): "Grupo" e "Personagem" são campos de busca com rascunho local; a URL guarda o texto já aparado e, quando muda por fora ("Voltar", "Limpar filtros"), o campo acompanha. Datas inválidas na URL (formato ou dia inexistente) são ignoradas. As datas se aplicam na hora, e um par invertido segue para o backend, que responde `PARTY_QUERY_INVALID`. O MSW responde `?q=Teimosos` e `?q=zzz`; outras consultas de filtro caem no 400 de fixture. Implementação da T-295 (sem pergunta ao autor): o "Continuar" da tabela leva a query em `state.homeSearch` (só aceita se começar com `?`); sem ela (link direto, recarga em `/grupo`), a volta é a `/` sem query. Rejeitados: paginar no cliente (não escala), rota nova só para a tela (duas rotas para a mesma lista), Doação com busca (escopo).

- **D-155 — Comportamento com tooltip e tipo com rótulo no popover (2026-12-21, pedido do autor).** REQ-280. Os quatro perfis ficam num mapa próprio (`behaviorDescriptions` em `src/ui/terms.ts`) e não no `termCatalog`: o destaque automático do texto (`splitTerms`) marcaria "Caçador" (também especialização, README 8.8) e "Suporte" (palavra comum) em qualquer frase. O destaque aparece só no valor do campo. Textos propostos a partir do README 19.6, sem números; aprovados pelo autor em 2026-12-21 (D-20). O rótulo do tipo é texto simples ("Tipo"/"Tipos"), como "Tipo: X" dos ícones da face (REQ-262), sem tooltip próprio. Rejeitados: termos no catálogo (falso destaque), tooltip nos tipos (não pedido).
- **D-154 — Fundo da carta de montaria (2026-12-21, decisão do autor).** Estende o REQ-242 e o REQ-167. A montaria usa as mesmas camadas do item no frame PSX: atrás, o fundo `src/assets/card-backgrounds/mount.webp` (arte do autor, antes `docs/montaria.webp`); na frente, a arte da carta inteira e centralizada; mesmos filtros, animação (fundo gira em 60 s, arte oscila em 12 s) e regra de movimento reduzido. Sem arte ou com falha de carga, aparece só o fundo, como no item. Vale só onde o item tem fundo (frame PSX: mesa, mão, tabela e prévias); a visão detalhada antiga (`MountCard`) não muda, como a do item. O campo da face passa de `itemCategory` a `artBackground` (categoria de item ou `mount`). Sem mudança de contrato. Rejeitados: arte padrão "pendente" sem imagem (diverge do item) e guardar o fundo junto de `item-backgrounds/` (nome impreciso).
- **D-153 — `whileAbilityActive` relativa à carta que usa a habilidade (2026-12-20, decisão do autor).** Numa habilidade global não existe carta de origem. `cardId: null` quer dizer "a carta que usou a habilidade", e o backend resolve isso no uso (CONTRATO FEAT-43). Assim a habilidade continua reutilizável. O editor não confere se as cartas que usam a habilidade têm uma Contínua. Rejeitados: escolher uma carta fixa no editor, porque prende a habilidade global a uma carta, e tirar a opção.
- **D-152 — Lista global de habilidades e especializações nas restrições (2026-12-19, decisão do autor).** README B.29 (AD1 a AD4), CONTRATO FEAT-43. Referência viva por id; rascunho e publicação; uma lista para jogador e inimigo com `holder`; restrição de equipamento por categoria, etiqueta, classe/especialização e raridade ("e" entre critérios, "ou" dentro); slot `ability`; especializações agrupadas na restrição de classe (marcar a classe marca todas e quer dizer "toda a classe", inclusive sem especialização); "Editar habilidade" abre nova aba para não perder a carta; tabela paginada no backend com 25/50/100; migração e relatório no backend. Rejeitado: cópia da habilidade na carta (desatualiza), lista só de jogador, limite de habilidades impressas, custo próprio do slot de habilidade.
- **D-151 — Desvantagem elemental como termo (2026-12-19, pedido do autor).** Estende o REQ-268. Habilidades como "ignora a desvantagem elemental" (efeito `ignoreElementalDisadvantage`) precisam explicar o conceito: "desvantagem elemental" e "Desvantagem elemental" ganham destaque e o tooltip "O elemento do ataque é fraco contra o elemento do alvo, e o dano fica menos efetivo." (README 16.1; texto proposto, a confirmar pelo autor, D-20). Sem o percentual, porque é valor de regra configurável no backend. Só a expressão completa: "desvantagem" sozinha continua texto comum (ex.: a desvantagem impressa de armas Pesadas). "Vantagem elemental" fica fora até o autor pedir. Sem mudança de contrato.
- **D-150 — Amplificar emendado no texto da habilidade (2026-12-18, decisão do autor).** Atualiza o REQ-269 e o REQ-272. Dois parágrafos deixavam a habilidade com leitura picada; o texto da habilidade e o `amplify.text` passam a formar um parágrafo só, e a forma minúscula "amplificar" também é termo, para frases como "Ao amplificar, descartando…". A redação continua sendo do conteúdo (campo "Texto do Amplificar" do editor, REQ-271); o frontend não monta nem altera o texto. Sem mudança de contrato: `amplify.text` já é texto livre. Rejeitado: só aproximar os dois parágrafos (continuam dois blocos).
- **D-149 — Leitura das cartas (2026-12-17).** Substitui o alvo no cabeçalho da D-147. O backend redige o sujeito pelo alvo real. A interface preserva o texto e usa a marca dos efeitos do respectivo parágrafo quando unânime e definida. Casos ambíguos ficam sem cor semântica até revisão do backend.

- **D-148 — Amplificar e efeitos que olham a mão (FEAT-42, 2026-12-17, decisão do autor, README B.28).** Para dar mais uso às cartas de atributo da mão, o autor escolheu duas saídas: o Amplificar (custo opcional por unidades nas habilidades de jogador: cartas, vida ou ouro; ganho em Poder e/ou efeitos por unidade) e efeitos que olham a mão (só conteúdo). Rejeitados: converter cartas em Vigor como ação universal (o ciclo com o Recuperar, README 12.5, tiraria a escassez do Vigor) e pagar Vigor com cartas como regra global (esvazia o Bruxo). Tudo o que é regra chega pronto: `payableUnits`, cópias elegíveis e o texto. O frontend só escolhe unidades e cópias e mostra o resultado. Detalhes P-03 a P-06 (ROADMAP §4) aprovados pelo autor em 2026-12-17 (README B.28, AC3 a AC6). O conteúdo existente é revisado no backend na última tarefa (T-276), com o prompt registrado no devlog 392.

- **D-147 — Correções de leitura da carta de equipamento (2026-12-17, pedidas pelo autor com prints).** A ordem das caixas põe o encantamento logo abaixo das habilidades. A cor de "X% mais/menos" segue o `mark` do backend e não a palavra, porque "custam 20% menos Vigor" é bom para o jogador. O alvo vem do campo `target` já existente no contrato, sem regra no frontend. Os textos de habilidades e efeitos ("usuário", "enquanto estiver nela", "metade do dano", cura sem valor) são dados do backend: o autor leva um pedido de reescrita ao backend, e o prompt de geração de cartas passa a pedir o sujeito pelo alvo real ("Você", "o aliado escolhido", "o alvo"), nunca "usuário". A vulnerabilidade a elemento sai do adiamento da D-146 com a regra AB3 do README. Contrato sem mudança de forma.

- **D-145 — Realinhar (FEAT-41, aprovada em 2026-12-17).** Estende D-63 conforme CONTRATO v1.97. A oferta determina as opções e o alvo distingue cópias. Guardar no lote o índice original evita trocar o modificador ao excluir o principal atual da lista. Elegibilidade, ordem válida, cobrança, rolagem, refino de principal negativo e persistência pertencem ao backend. MSW usa respostas fixas (D-29), incluindo falha, operação ignorada e recusas. O catálogo e o editor preservam a ordem publicada.
- **D-146 — Resistência e imunidade a elemento como termos (2026-12-17).** Elas são termos com destaque que se distinguem do atributo Resistência pela expressão inteira com o elemento. O termo mais longo vence, como já faz o `splitTerms`. Os tooltips explicam o efeito sem calcular nada. A vulnerabilidade a elemento fica de fora até o README ter uma regra para ela. *(Motivo: os efeitos `elementResistance` e `elementImmunity` já estão no contrato, e o texto das cartas já usa essas palavras sem explicação.)*

- **D-83 — Apresentação e origem das cartas de atributo (FEAT-38):** o frontend usa a classificação acordada com a API para distinguir básicas padrão e exclusivas. Para desenvolver o componente visual, a classificação pode vir de fixtures locais com os dois casos. O formulário reutiliza a configuração de atributos e o vínculo de arte existentes. Dados de posse e validações da build seguem as regras do README §4.3 e a proposta do CONTRATO §3.38.

- **D-68 — Recrutamento e combate em grupo (FEAT-22, aprovada em 2026-11-27):** inclui evento, missão e chefe final no momento 2. Seleção e confirmação antes do primeiro ciclo, com convite e resposta de IA decididos no backend. Ordem da campanha como desempate padrão, com acordo prévio permitido. Decisões do humano persistem mesmo na vez de uma IA. O servidor resolve a distribuição por Celeridade efetiva no desfecho e entrega uma carta por vez, preservando a ordem gravada. Os detalhes da interface HTTP e da conclusão do chefe final seguem para acordo no contrato.
- **D-66 — Vigência por dimensão (FEAT-33):** o autor configura as extensões e os reprints na dimensão de destino. Para manter uma extensão por várias dimensões, inclui a coleção em cada uma. As duas listas têm o mesmo efeito comercial. O backend resolve e grava a vigência ao iniciar a dimensão. Saves legados sem registro usam apenas a coleção própria até a próxima transição. O frontend usa as ofertas prontas da API. *(Aprovada em 2026-11-26.)*

- **D-01 — Formato de erro:** os erros do backend chegam no formato de [`CONTRATO.md`](CONTRATO.md) §1.4 (`{ "error": { "code", "message" } }`). A UI mostra `message` (pt-BR) e decide o comportamento pelo `code`. Erro esperado nunca vira exceção na UI. Códigos: os do contrato.
- **D-02 — Idioma:** identificadores, rotas da API, campos JSON e eventos em inglês; textos para o jogador em pt-BR. O glossário do contrato faz a ponte. *(Motivo: o contrato é compartilhado com um backend em NestJS e as APIs e libs são em inglês.)*
- **D-03 — Regras referenciadas:** a spec cita o README por seção e não copia regras. *(Motivo: o README é a fonte única, compartilhada pelos dois repositórios, e muda com frequência; cópias ficariam desatualizadas.)*
- **D-04 — Desenvolvimento antes do backend com MSW:** o frontend avança com o MSW respondendo fixtures do contrato. Os handlers não têm regra de jogo. A FEAT só fecha depois de validada contra o backend real (`/retorno-backend`). *(Escolha do autor em 2026-11-13; vantagem: fidelidade à rede, nos testes e no navegador; custo: uma lib a mais e fixtures a manter alinhadas ao contrato.)*
- **D-05 — Formatador:** Prettier, só para formatar; o ESLint continua responsável pelo lint. *(Aprovado pelo autor em 2026-11-13.)*
- **D-06 — Vocabulário de tempo no código:** vez = `turn`, rodada = `round`, turno de combate = `combatTurn`, ciclo de combate = `combatCycle`. Fora do combate o código nunca usa `combatTurn`/`combatCycle`; dentro do combate, "turno" sozinho é sempre `combatTurn` (README 2.1).
- **D-07 — Laboratório só no dev:** `src/lab/` e suas rotas entram só quando o build é de dev; o build de release não contém o código (verificado por teste de build na FEAT-03). O controle de admin entra na FEAT-25, com a autenticação.
- **D-08 — Guarda de `src/`:** proibidos em `src/`: `Math.random` (sorteio é do backend; animações são determinísticas); `any`; `fetch`, `XMLHttpRequest`, `WebSocket` e `io(` fora de `src/api/`; importar `src/mocks/` fora do ponto de entrada de dev e dos testes; importar `src/lab/` fora da rota de dev. Aplicada pelo ESLint (T-02). Ponto de entrada de dev: `src/main.tsx` (passa a ser a rota de dev na T-03); testes podem importar `src/mocks/`, não `src/lab/` (os testes do próprio laboratório ficam em `src/lab/` e seguem a regra de dentro dele, T-10); dentro de `src/mocks/` e `src/lab/` (ambos só de dev) os imports entre si são livres.
- **D-09 — PC primeiro:** o layout se ajusta à resolução do monitor (README II.1). A faixa de resoluções suportada é definida na D-19 (FEAT-02).
- **D-10 — Variáveis de ambiente (confirmada na T-03):** `VITE_API_URL` (endereço do backend) e `VITE_USE_MOCKS` (`true` liga o MSW no dev; qualquer outro valor desliga). `.env.development` (commitado) traz `VITE_USE_MOCKS=true` — o mock fica ligado por padrão no dev; `.env.example` documenta as duas; `.env.development.local` (gitignored pelo `*.local`) sobrescreve localmente no dev — `.env.local` não serve, porque no Vite o arquivo do modo (`.env.development`) tem prioridade sobre ele. *(Autor, 2026-11-13; corrigida em 2026-11-14, roteiro da T-10.)*
- **D-11 — TypeScript 6.0 em vez do 7.0:** o template veio com TS ~7.0.2, mas o typescript-eslint só suporta até `<6.1` (o `npm run lint` falhava com "typescript-eslint does not support TS 7.0" e o npm recusava instalar libs novas por conflito de peer). Voltou para ~6.0.3. *(Autor, 2026-11-13. Volta para o 7 quando o typescript-eslint suportar.)*
- **D-12 — Testes de componentes e estilo de formatação:** autorizados `@testing-library/react`, `@testing-library/jest-dom` e `jsdom` (Vitest roda em `jsdom`, setup em `vitest.setup.ts`). Prettier sem ponto e vírgula e com aspas simples (o estilo que o código do template já usava). O Prettier também formata os Markdown do projeto fora de `docs/`; `docs/` fica fora para não reformatar o README compartilhado. `test:e2e` usa `--pass-with-no-tests` enquanto não houver e2e. *(Autor, 2026-11-13.)*
- **D-13 — Correção do `npm audit`:** os 9 alertas moderados eram uma única falha (GHSA-g3hv-75wg-m249, negação de serviço no `minimatch` 10), só em ferramentas de desenvolvimento (ESLint e typescript-eslint); o build de release já tinha 0. ESLint atualizado para ^10.15.0 e `overrides.minimatch = ^11.0.8` no `package.json`, porque o typescript-eslint mais novo (8.72.2) ainda pede o `minimatch` vulnerável e o `npm audit fix --force` o rebaixaria para 8.36. **Remover o override** quando o typescript-eslint publicar uma versão com o `minimatch` corrigido (conferir com `npm audit` depois de tirá-lo). *(Pedido do autor, 2026-11-13.)*

- **D-14 — Validação dos dados recebidos com Zod (resolve a P-01):** todo dado do backend entra como `unknown` e passa por um schema Zod antes de virar tipo do contrato (Princípio 2). Zod autorizado e instalado na T-03; schema → tipo num lugar só por inferência. *(Autor, 2026-11-13; alternativa descartada: validadores à mão — sem lib, porém mais código e risco de tipo e validador divergirem.)*
- **D-15 — MSW pelo plugin `msw/vite`:** o worker do MSW não fica em `public/` — o plugin o serve só no dev e só o emitiria no build se algum bundle importasse `virtual:msw`; a inicialização em `src/main.tsx` fica atrás de `import.meta.env.DEV` + `shouldEnableMocks` (D-10), então o build de release não contém código do MSW (verificado na T-03 com busca no `dist/`). *(T-03, 2026-11-13.)*
- **D-16 — Consulta de health sem retry automático:** `useHealth` usa `retry: false` — o erro aparece imediatamente na área de status e os testes ficam determinísticos (o padrão do TanStack Query são 3 tentativas com backoff, ~15 s até o estado de erro). Vale só para esta consulta; o padrão das próximas é decidido quando surgirem. *(T-04, 2026-11-14.)*
- **D-17 — Só tema escuro:** a interface tem um único tema, escuro (menus escuros e texto claro, na linha dos jogos de PS1). Todo estilo é conferido só nele. *(Autor, 2026-11-14; alternativa descartada: escuro e claro, que dobra o trabalho de contraste e testes.)*
- **D-18 — Tipografia (revisada em 2026-12-27 pelo autor).** Títulos gerais e rótulos curtos de destaque usam Cinzel Decorative (400, 700 e 900). Textos corridos, explicações, efeitos de carta e tooltips usam IM Fell English (regular e itálico). As fontes e licenças OFL ficam em `src/ui/fonts/`, sem CDN. Classes e especializações mantêm a tipografia de REQ-292.
- **D-19 — Faixa de resoluções suportada:** de 1280×720 a 2560×1440; dentro dela o layout se ajusta e não há rolagem horizontal. Os e2e conferem as duas pontas. *(Autor, 2026-11-14.)*
- **D-20 — Textos dos tooltips no frontend:** o catálogo de termos (id do glossário do CONTRATO §2 → nome e texto explicativo em pt-BR) fica em `src/ui/`. O texto descreve o termo para o jogador; não calcula nem decide regra. Cada texto é aprovado pelo autor na tarefa que o acrescenta. Não muda o contrato. *(Autor, 2026-11-14; alternativa descartada: glossário enviado pelo backend, que exigiria endpoint novo.)*
- **D-21 — Valores da base visual:** `src/ui/tokens.css` é a fonte única dos tokens (cores do tema escuro, escala de tipografia, espaçamentos, movimento). A fonte raiz acompanha o monitor (`clamp(14px, 0.5rem + 0.5vw, 20px)`) e tudo em `rem` escala junto, o que atende a D-09 sem media queries. Movimento: 120 ms (micro), 250 ms (troca de tela), teto 500 ms, easing `cubic-bezier(0.2, 0, 0, 1)`. Paleta e easing foram propostos na T-05 e o autor pode vetá-los; o teste de contraste lê todos os tokens `--color-*` do arquivo e protege o WCAG AA em qualquer troca ou acréscimo de cor. `--color-border` é só decorativo e fica fora do teste; um contorno informativo (campo, botão) exige token próprio com 3:1. *(T-05, 2026-11-14.)*
- **D-22 — Imagens do jogo:** originais do autor em `assets-src/` (no Git, nunca editados); as versões do produto são exportadas à mão pelo autor para `src/assets/<categoria>/` (sem lib de conversão). O componente `CardCategory` recebe a entrada do catálogo (rótulo + ícone e imagem, ou `'pending'`); o catálogo de produção `src/ui/categories.ts` começa vazio (as categorias reais chegam na FEAT-04) e os ids `test-…` com SVG ficam em `src/ui/test-assets/`, importados só pelos testes e pela vitrine do laboratório (`src/lab/`, só dev, REQ-07, T-10), então nunca entram no release. Arte pendente: moldura neutra no lugar da imagem, sem ícone, rótulo visível. *(Autor, 2026-11-14.)*
- **D-23 — Laboratório: consultas sem retry e textos por `reason`:** `useLabConfig` e as mutações usam `retry: false` (como a D-16). Os textos por campo do REQ-06 são do frontend, montados de `reason` + `limits` como o contrato pede (CONTRATO §3 FEAT-03); não decidem regra. Campo vazio desabilita "Salvar" porque não há número para enviar (formato, não regra). *(Autor, 2026-11-14, com os rótulos e textos do REQ-06.)*
- **D-24 — Rotas de dev entregues pelo ponto de entrada (T-09):** só `src/main.tsx` importa `src/lab/` (D-08); ele carrega `labRoute` por import dinâmico atrás de `import.meta.env.DEV` e o entrega ao `App` pela prop `devRoutes`. O teste de build é `npm run test:build` (`scripts/check-release-build.mjs`): procura no `dist/` as marcas do laboratório ("Laboratório", `"/lab"`, `src/lab/`) e falha se achar; a `/checar` o roda no lugar do `npm run build`. *(T-09, 2026-11-14; alternativa descartada: liberar `src/App.tsx` para importar `src/lab/` — afrouxaria a guarda.)*
- **D-25 — Tela do laboratório (T-10):** os campos guardam só o que o jogador digitou; "Salvar" envia as chaves cujo número difere de `values` (o backend valida tudo, inclusive não inteiros). Sucesso (salvar ou restaurar) descarta o digitado e mostra o `values` devolvido. Os erros por campo valem até a próxima ação. A área de status mostra o resultado da última ação. As seções têm os títulos "Configuração" e "Componentes". Os testes da tela ficam em `src/lab/LabPage.test.tsx`. *(T-10, 2026-11-14.)*
- **D-26 — Catálogo só no laboratório (FEAT-04):** nesta FEAT o catálogo aparece só em `/lab` (dev). Os componentes de carta ficam em `src/ui/cards/` para as telas das FEATs seguintes. *(Autor, 2026-11-14; alternativa descartada: tela de release `/cartas`, que anteciparia menu e navegação.)*
- **D-27 — Efeitos como texto pronto até a FEAT-11:** efeitos, habilidades, requisitos de resolução e coisa boa/ruim chegam como texto pt-BR pronto do backend; o frontend só exibe. O formato estruturado entra na FEAT-11/12/13 ao lado do texto. *(Autor, 2026-11-14; alternativa descartada: estruturar agora, antecipando a FEAT-11.)*
- **D-28 — Categorias reais:** as 8 categorias de equipamento (`slot`, README 5.1) e as 8 de item (`itemCategory`, README 5.2), com os ids e rótulos do CONTRATO §2.7, entram no catálogo de produção `src/ui/categories.ts` como "arte pendente" (D-22) até o autor entregar as artes. *(FEAT-04, 2026-11-14.)*
- **D-29 — Cliente do catálogo (T-11):** o handler do MSW de `GET /catalog/collections/:collectionId/cards` é uma **tabela de cenários**: escolhe a resposta pronta pelo pedido (coleção `fixture` sem `type` → as 6 cartas; `type` conhecido → a lista daquele tipo, escrita à mão; `type` desconhecido → `400 CATALOG_QUERY_INVALID`; outra coleção → `404 COLLECTION_NOT_FOUND`), sem filtrar nem calcular. O schema Zod confere o formato e as faixas numéricas declaradas no contrato; invariantes entre campos (zona `urban` com 4 setas, `attributeKind` × número de atributos, `startEvent` presente, `enemyTypes` sem repetição) ficam com o backend. `useCollections` e `useCards` sem retry (como D-16/D-23). `CATALOG_QUERY_INVALID` fica `ApiError` genérico (a tela só usa a `message`). Fixtures em `src/mocks/catalogFixtures.ts`; só a carta de atributo é cópia exata do contrato, as outras 5 são provisórias até o `implementado (BE)`. *(Autor escolheu a tabela de cenários, 2026-11-14; alternativa descartada: resposta fixa, que deixaria o filtro inerte no dev.)*
- **D-30 — Cartas de atributo, equipamento e item (T-13):** componentes `AttributeCard`, `EquipmentCard` e `ItemCard` em `src/ui/cards/`, cada um um `article` com o nome como título; partes comuns em `parts.tsx` (moldura com nome, raridade e flavor; listas rotuladas "Atributos", "Modificadores", "Etiquetas", "Classes", "Habilidades", "Efeitos", que somem quando vazias). Os 7 modificadores entram no catálogo de termos (D-20) com textos resumidos do README 7.1; a vitrine do laboratório (REQ-07) segue mostrando só os 9 atributos. Números só formatados em pt-BR (`format.ts`: vírgula decimal, sinal "+"/"−"), sem conta. Encantamento aparece sob o título "Encantamento". *(Autor aprovou os textos dos modificadores como resumo do README 7.1, 2026-11-14.)*
- **D-31 — Cartas de zona e de evento (T-14):** `ZoneCard`, `RandomEventCard` e `CombatEventCard` em `src/ui/cards/`, no mesmo molde da D-30 (título no lugar do nome; zona e eventos sem raridade, zona sem flavor). Rótulos das ações de zona em `src/ui/labels.ts` (`zoneActionLabels`, CONTRATO §2.5; a linha "Pegar / Continuar / Finalizar missão" vira três rótulos). Efeito de zona escrito "Positivo: …"/"Negativo: …". Eventos: blocos "Coisa boa" e "Coisa ruim", "Sem fuga" como texto. Cada inimigo é uma `section` com título "{count}× {name}" (só o nome quando 1), listas "Tipos", "Modificadores" (os 7, na ordem do §2.3, como termo do jogo) e "Habilidades", e as linhas "Criatura: …", "Categoria: …", "Elemento: …", "Vida {n}", "Vigor {n}", "Comportamento: …". *(T-14, 2026-11-14.)*
- **D-32 — Campanha solo no frontend (FEAT-05):** primeiras telas de release: `/` (menu e "Seus jogos"), `/novo` e `/grupo/:partyId` (autor, 2026-11-14; alternativa descartada: tudo em `/`, sem link direto nem voltar do navegador). "Continuar" e criar só **navegam** para `/grupo/:partyId`; é a tela do grupo que envia `POST …/session` ao abrir, apoiada no "Continuar" sem efeito num grupo já em sessão (contrato). "Abandonar" fica na lista, com diálogo de confirmação (autor; alternativas descartadas: sem confirmação, ou só dentro do grupo). Encerrar sessão e abandonar voltam à lista com a mensagem de status (autor). Os textos por campo do REQ-15 são do frontend, montados de `reason`; os limites 40/24 vêm do `CreatePartyRequest` do contrato (CONTRATO v0.14), não do README. Data e hora de `savedAt` só formatadas (`Intl.DateTimeFormat('pt-BR')`, fuso do jogador). Consultas e mutações sem retry (como D-16). O MSW não guarda estado (princípio 3): o handler é uma tabela de cenários (como D-29) e a lista não muda depois de criar ou abandonar; o efeito real (lista atualizada, `404` depois do abandono) é conferido contra o backend real. *(FEAT-05, 2026-11-14.)*
- **D-33 — Controles do catálogo no laboratório (T-15):** coleção num grupo de rádios "Coleção" com a primeira já escolhida; tipo num grupo de rádios "Tipo de carta", "Todos" escolhido de início, quantidade no rótulo ("Zona (1)", "Todos" com a soma); cartas como lista "Cartas" de botões "{nome} · {tipo}", a escolhida com `aria-pressed`, carta completa ao lado. Trocar coleção ou tipo limpa a carta escolhida. A seção tem a própria área de status (a da "Configuração" segue separada). *(Autor, 2026-11-14; alternativas descartadas: caixas de seleção, que escondem as contagens; nenhuma coleção pré-escolhida, um clique a mais.)*
- **D-34 — Cliente da campanha (T-16):** hooks em `src/api/parties.ts`; `requestJson` aceita `DELETE` e devolve `undefined` no `204`. Datas validadas como ISO 8601 UTC com `Z` (`z.iso.datetime()`). `PARTY_INVALID` com `details` válido vira `PartyInvalidError` (com `fields`); fora do contrato, erro genérico (como D-23). Handlers do MSW por tabela de cenários (D-29): `POST /parties` devolve a fixture de erro só para os corpos exatos dos dois cenários de erro do contrato e o grupo de exemplo para qualquer outro corpo (não valida); as rotas de grupo respondem para o `id` de exemplo (`party-os-teimosos`) e `404 PARTY_NOT_FOUND` para os outros. `GET /parties/:partyId` fica sem hook e sem handler (não está em 3.4). Fixtures em `src/mocks/partyFixtures.ts`; `id` e datas são exemplos fixos. *(T-16, 2026-11-15.)*
- **D-35 — Menu inicial e abandono (T-17):** "Seus jogos" em `src/features/home/SavedGames.tsx`, numa `section` com título (região "Seus jogos") e sua área de status; a da ponte (REQ-01) continua fora dela. A mensagem de uma ação ("Grupo abandonado." ou o erro) tem precedência sobre o estado da consulta e fica até o próximo "Abandonar". O diálogo é próprio (`div` com `role="dialog"` e `aria-modal`), não o `<dialog>` nativo (`showModal` sem suporte no jsdom); foco inicial em "Cancelar", Esc fecha, foco volta ao "Abandonar" do save; **sem** prender o Tab dentro do diálogo (o REQ-17 não pede; fica para a `/visual` ou um REQ, se o autor quiser). Confirmar fecha o diálogo na hora e a mensagem chega com a resposta. Data: `Intl.DateTimeFormat` pt-BR de data e de hora juntas com espaço ("14/11/2026 18:30", sem a vírgula do `dateStyle`+`timeStyle`). Testes no fuso fixo `America/Sao_Paulo`; sem `@testing-library/user-event` (não autorizada), com `fireEvent`. *(T-17, 2026-11-15.)*
- **D-36 — Tela "Novo jogo" (T-18):** `src/features/party/NewGame.tsx`, num `form` com `noValidate` (a validação é do backend). O erro de cada campo fica num parágrafo logo abaixo dele, ligado por `aria-describedby` só enquanto existe. A área de status (papel `status`) vem depois do botão "Criar grupo"; o link "Voltar" fica no fim. Os textos derivam do último envio (estado da mutação), então somem ao enviar de novo. `PARTY_INVALID` com `details` fora do contrato mostra "Servidor indisponível. Tente novamente." (T-16). Até a T-19, `/grupo/:partyId` não tem tela.
- **D-37 — Tela do grupo em sessão (T-19):** `src/features/party/PartySession.tsx` em `/grupo/:partyId`. O `POST …/session` sai num efeito ao abrir. No StrictMode do dev o efeito roda duas vezes e o pedido também, mas sem consequência: pelo contrato, Continuar repetido não muda o grupo. Por isso não há guarda. Ordem da área de status: erro do encerrar, erro do abrir, "Abrindo o grupo…" até o `200`, vazio depois. Quando o encerrar falha, o grupo continua na tela e o botão volta a ficar habilitado. "Voltar ao início" só aparece com `PARTY_NOT_FOUND`. "Sessão encerrada." chega a "Seus jogos" pelo `state` da navegação (`{ message }`, lido como `unknown`), com a mesma precedência da D-35; recarregar `/` no navegador pode mostrá-la de novo, porque o histórico guarda o `state`. `formatSavedAt` saiu de `SavedGames.tsx` para `src/ui/formatSavedAt.ts`, compartilhado pelas duas telas. *(T-19, 2026-11-15.)*
- **D-38 — Editor: texto dos erros por campo vem pronto do backend:** em `CONTENT_INVALID` e `CONTENT_ID_TAKEN`, cada item de `details.fields` traz o caminho do campo (ex.: `modifiers.1.value`) e o texto pt-BR pronto; o frontend só liga o texto ao campo. *(Motivo: as conferências de conteúdo são muitas e são regra (README 3.4, 4.3, 5.1, 14.1, 18.1); montar o texto por `reason` no frontend, como a D-23, espalharia regra pela tela. A D-23 continua valendo para a configuração do laboratório.)*
- **D-39 — Editor de conteúdo (FEAT-31):** decisões do autor de 2026-11-15: (1) o backend grava o conteúdo em arquivos JSON no repositório dele (versionados no git); (2) cada carta é rascunho ou publicada; só as publicadas entram no catálogo (REQ-08) e nas partidas; (3) o editor cresce com cada FEAT, que acrescenta ao formulário o que trouxer (FEAT-11 efeitos estruturados, FEAT-15 missões, FEAT-16 boosters e estoque do mercado, FEAT-17 encantamentos do ferreiro, FEAT-18 montarias, FEAT-19 Carta de Dimensão e dimensão de lançamento da coleção); (4) id imutável depois de publicado e nada usado em saves é excluído (Apêndice B, T1). Outras escolhas desta spec: o editor fica em `src/lab/editor/` (só dev, D-07) na rota `/lab/editor`; editar uma carta publicada grava direto, sem rascunho paralelo (ferramenta de dev); a busca e os filtros são feitos pelo backend, como no catálogo; a pré-visualização confere só o **formato** com o schema Zod do `Card` antes de montar a carta, sem regra. *(Fora desta FEAT: upload de imagens (as artes seguem a `/assets`), efeitos estruturados, ofertas de serviço das zonas, missões, montarias, Carta de Dimensão, boosters.)*
- **D-40 — Cliente do editor (T-20):** hooks em `src/api/editor.ts`; `requestJson` aceita `PUT`. Todo pedido do editor passa por um helper que converte `CONTENT_INVALID` e `CONTENT_ID_TAKEN` em `ContentInvalidError` (subclasse de `ApiError`, `code` preservado, `fields` = `details.fields`); `details` fora do contrato → erro genérico (como D-23/D-34). Os outros códigos (`CONTENT_IN_USE`, `CONTENT_LOCKED`, `*_NOT_FOUND`) ficam `ApiError` (a tela usa a `message`). Todas as consultas ficam sob a chave `['editor']`; toda mutação que grava (criar, editar, excluir, importar, salvar, publicar, duplicar) invalida essa chave no sucesso, porque contagens e listas mudam juntas. Exportar é mutação (disparado por clique, sem cache). Filtros vazios não vão na URL (`q` vazio também não). O schema confere o formato do contrato; `classes` do export é `unknown[]` (com `[]` quando ausente) e `classCount` tem padrão 0 até a FEAT-06 tipar `EditorClass`. Sem retry. Handlers do MSW por tabela de cenários, sem estado (D-29): coleções conhecidas `fixture` e `bosque` (o `bosque` já renomeado "Bosque Antigo"); criar com `id` "Bosque X" → `400`, com `fixture` → `409` (o cenário "repetir o pedido" precisaria de estado), qualquer outro → o `bosque`; a lista de cartas do `bosque` responde a de rascunho com `status=draft` e as duas cartas nos outros casos; `type` desconhecido → `400`; a validação de dimensão devolve o resultado da `fixture` para qualquer coleção conhecida; publicar uma carta do `bosque` devolve a `forca-bruta` publicada; duplicar qualquer carta conhecida devolve a cópia do cenário; importar devolve `400` só para o corpo `{}` do cenário (o MSW não valida). Ids conhecidos são conferidos por chave própria (`Object.hasOwn`). Os handlers valem só para os ids e corpos dos cenários; fora deles, a resposta é um exemplo. Atenção: o schema descarta campos desconhecidos, então quando uma FEAT acrescentar campos ao `Card` ou ao export, o schema precisa ganhá-los antes que o export baixado (REQ-26) os perca. Fixtures em `src/mocks/editorFixtures.ts`; as 6 cartas da `fixture` vêm de `catalogFixtures.ts`. *(T-20, 2026-11-15.)*

- **D-41 — Roteador de dados e editor de coleções (T-21):** `src/main.tsx` usa `createBrowserRouter` com uma rota `*` que monta o `App` (que segue com as próprias `<Routes>`), para o `useBlocker` do REQ-24 pegar qualquer saída de rota, inclusive o Voltar do navegador (autor, 2026-11-16; alternativa descartada: perguntar só nos controles do editor, sem cobrir o Voltar). Os testes de telas com bloqueio usam `createMemoryRouter` + `RouterProvider`; os outros seguem com `MemoryRouter`. O hook `useUnsavedGuard` (`src/lab/editor/`) junta o bloqueio de rota, o `beforeunload` e as ações da própria tela; o formulário de carta (T-23) o reaproveita. O `ConfirmDialog` do editor segue o molde da D-35. Ao abrir o editor, nenhuma coleção vem escolhida (autor). Cada coleção é um botão com `aria-pressed`; o painel tem as listas "Por tipo" e "Por raridade". Erros por campo num parágrafo abaixo do campo (como a D-36). Precedência na área de status: mensagem da última ação, depois a consulta da lista, depois a da coleção escolhida (como a D-35). A marca "Editor de conteúdo" entra no `test:build`.
- **D-42 — Lista de cartas do editor (T-22):** a seção "Cartas" (`src/lab/editor/CardsSection.tsx`) aparece abaixo de "Coleções" quando a coleção escolhida carregou, e recomeça (filtros, busca, escolha) ao trocar de coleção. Filtros como no catálogo: grupos de rádio "Tipo de carta" ("Todos" + os 6) e "Situação" ("Todas", "Rascunho", "Publicada"); a busca é um campo de busca num formulário (`role="search"`) que consulta 300 ms depois da última tecla ou na hora com Enter (autor, 2026-11-16). Cada carta é um botão com `aria-pressed`. "Nova carta" abre o grupo "Tipo da nova carta" com 6 botões; escolher um tipo fecha o grupo e desmarca a carta escolhida. Até a T-23, escolher carta ou tipo só guarda a escolha, sem formulário (autor, 2026-11-16); a T-23 liga o formulário e a guarda do REQ-24 a essa escolha. Erros da lista na área de status da seção (`message` ou o texto genérico).
- **D-43 — Formulário de carta (T-23):** `src/lab/editor/CardForm.tsx` (seções "Carta" e "Pré-visualização", lado a lado) e o modelo `cardFormValues.ts` (valores ↔ `CardInput`). Os valores ficam no formato do formulário: números como texto, seleções com a opção vazia "Escolha…". "Salvar rascunho" fica desabilitado enquanto falta formato: texto obrigatório em branco (identificador, nome/título, local, texto de cada efeito), seleção não feita (tipo de zona, raridade, tipo, cada atributo) ou número que não é número; "Texto de ambientação" em branco vai como `null`. A pré-visualização aparece quando o corpo existe **e** a carta montada (`<collectionId>.<slug>`) passa no schema do `Card` (ex.: setas fora de 1 a 4 mostram o aviso). As ações de zona vão na ordem do glossário (§2.5). Cada campo, inclusive dentro de listas, usa o caminho do corpo enviado (`effects.1.text`, `attributes.0`); o erro de um caminho aparece abaixo do campo ou do grupo (lista, caixas), ligado por `aria-describedby`, até o próximo envio. Itens de lista: "Efeito {n}", "Polaridade do efeito {n}" (seleção "Positivo"/"Negativo"), "Atributo {n}". O formulário guarda o próprio estado: depois de salvar, mostra a carta devolvida sem recarregar (renomear um rascunho não fecha o formulário) e só a marcação da lista passa para o id novo. Carta salva: "Carregando carta…" enquanto a consulta não chega; erro com a `message` ou o texto genérico. **Uma guarda só no editor:** o `useBlocker` aceita um bloqueio por roteador, então `CollectionsSection` tem o único `useUnsavedGuard`, com sujo = coleção **ou** carta (o texto diz "desta coleção" quando a coleção tem alterações, senão "desta carta"); a seção "Cartas" usa essa guarda em "Nova carta" (que fecha o formulário aberto) e na escolha de outra carta, e o formulário avisa o sujo por `onDirtyChange`. `FullCard` saiu de `CatalogSection.tsx` para `src/ui/cards/FullCard.tsx` (catálogo e pré-visualização). Até a T-25, os eventos continuam só com a escolha, sem formulário (como a D-42). *(T-23, 2026-11-16.)*
- **D-44 — Formulários de equipamento e item (T-24):** em `CardForm.tsx` e `cardFormValues.ts`, no molde da D-43. Rótulos: "Slot" e "Categoria" (rótulos de `categories.ts`), "Etiqueta {n}", "Modificador {n}" (nomes do glossário, D-30) e "Valor do modificador {n}", com a marca "Principal" no primeiro; "Nome da habilidade {n}" e "Texto da habilidade {n}"; "Restrição de classe" em caixas na ordem do glossário (§2.4); "Bloqueia escudo", "Pico mínimo", "Ajuste de preço" (campo de texto, número com ponto, iniciado em "1"). "Refino" e "Encantamento" são caixas: ligadas, mostram "Nível máximo" e "Materiais" ou "Texto do encantamento", e o que foi digitado fica guardado ao desligar; desligadas, o corpo leva `null`. Formato que desabilita "Salvar rascunho": além da D-43, valor de modificador não numérico ou modificador não escolhido, pico preenchido que não é número, ajuste vazio ou não numérico, nome ou texto de habilidade em branco, etiqueta ou efeito em branco, e refino ou encantamento ligados com campo vazio ou nível não numérico; "Pico mínimo" vazio vai como `null`. As etiquetas já usadas na coleção (`tags` de `useEditorCollection`, a mesma consulta da seção "Coleções", sem pedido novo) entram como sugestão num `datalist` por campo de etiqueta. Limites e combinações (ex.: nível de 1 a 10, ajuste de 0,8 a 1,5, escudo fora de arma) seguem com o backend (README 5.1, `CONTENT_INVALID`, D-38). *(T-24, 2026-11-16.)*
- **D-45 — Formulários de evento aleatório e de combate (T-25):** no molde da D-43, os seis tipos têm formulário (sai o `hasForm`). Comuns aos dois eventos: "Título", "Texto de ambientação" (em branco = `null`), "Coisa boa", "Coisa ruim" (textos obrigatórios; caminhos `goodOutcome.text` e `badOutcome.text`) e a caixa "Sem fuga". Evento aleatório: "Requisitos", itens "Requisito {n}" (caminho `requirements.{n}.text`). Evento de combate: lista "Inimigos"; os campos de cada inimigo levam o sufixo " do inimigo {n}" para nomes acessíveis únicos ("Nome do inimigo 1", "Quantidade…", grupo "Tipos…" em caixas na ordem do glossário, "Criatura…", "Categoria…", "Elemento…" com a opção vazia "Sem elemento" = `null`, "Vida…", os 7 modificadores com o nome do glossário (D-30), "Vigor…" (vazio = `null`), lista "Habilidades…" com "Nome da habilidade {j} do inimigo {n}" e "Texto da habilidade {j} do inimigo {n}", "Comportamento…"); caminhos `enemies.{n}.<campo>` e `enemies.{n}.modifiers.<modificador>`. Inimigo novo começa com quantidade "1" e modificadores "0"; o resto vazio. Formato que desabilita "Salvar rascunho": texto obrigatório em branco (título, coisa boa, coisa ruim, requisito, nome e criatura do inimigo, nome ou texto de habilidade), seleção não feita (categoria, comportamento) ou número inválido (quantidade, vida, modificadores, vigor preenchido). Listas vazias (requisitos, inimigos, tipos) não bloqueiam: o mínimo de 1 é regra do contrato e vem do backend (D-38); a pré-visualização mostra o aviso enquanto a carta não passa no schema. *(T-25, 2026-11-16.)*
- **D-46 — Publicar, duplicar e excluir no formulário (T-26):** "Publicar", "Duplicar" e "Excluir carta" ficam no formulário de carta, depois de "Salvar rascunho", sempre visíveis; numa carta ainda não salva ficam desabilitados, e todos os botões de envio ficam desabilitados enquanto um pedido está em curso. O "{nome}" dos diálogos é o "Nome" (ou "Título", em zona e eventos) da última versão salva. Os diálogos usam o `ConfirmDialog` do editor (foco inicial em "Cancelar", Esc cancela). "Duplicar" abre a cópia direto da resposta do backend, sem novo `GET`, e não pergunta por alterações não salvas (o REQ-24 não lista "Duplicar"; alterações não salvas da carta de origem se perdem). "Carta excluída." aparece na área de status da seção "Cartas", porque o formulário fecha; some ao abrir outra carta ou "Nova carta". Erros de publicar e de excluir (`CONTENT_INVALID`, `CONTENT_IN_USE` e outros do §1.4) aparecem na área de status do formulário, como no salvar. *(T-26, 2026-11-16.)*
- **D-47 — Validar, exportar e importar na seção "Coleções" (T-27):** "Validar como dimensão" e "Exportar" ficam no painel da coleção escolhida, depois de "Excluir coleção"; "Importar coleção" (campo de arquivo `.json`) e a caixa "Substituir se já existir" ficam logo abaixo de "Nova coleção", sempre visíveis. A lista "Problemas" fica sob a área de status e some a cada nova validação, exportação, importação ou troca de coleção; na importação com `CONTENT_INVALID` cada item é "{campo}: {texto}" (só o texto, se o caminho for vazio); com `CONTENT_ID_TAKEN` só a `message` aparece na área de status. O arquivo exportado é o JSON recebido e validado pelo schema do contrato, com recuo de 2 espaços. Importar com alterações não salvas pergunta antes (a importação troca a coleção escolhida, o que descartaria o formulário; o REQ-24 não lista "Importar"). *(Motivo: evitar perder digitação em silêncio; vantagem: coerente com a escolha de outra coleção; desvantagem: o diálogo aparece depois de o arquivo ser escolhido.)*$
- **D-48 — Preparação da partida (FEAT-06):** (1) a tela do grupo mostra do mapa só a dimensão e a cidade inicial; o mapa (zonas, setas, travessias) chega validado no `Party`, mas o desenho é da FEAT-07 (autor, 2026-11-16; alternativa descartada: lista textual do mapa, descartável na FEAT-07); (2) a classe é escolhida por rádios com o detalhe da escolhida (modificadores base e deck pré-pronto), sem pré-escolha (autor; alternativas descartadas: só nomes; caixa de seleção); (3) a mão aparece com as cartas completas do REQ-09 (autor; alternativa descartada: só nomes, que adiaria o visual da mão para a FEAT-09); (4) nomes de cartas e classes vêm do catálogo (`GET /catalog/cards/:cardId`, uma consulta por id distinto, cacheada; `GET /catalog/classes`); (5) os textos por `reason` de `playerClass` são do frontend, como a D-32; os de `DIMENSION_INVALID` vêm prontos do backend (D-38); (6) o MSW segue sem estado (D-29, D-34): o `Party` de exemplo é a cópia do cenário do contrato com uma mão e um mapa fixos. *(Planejamento da FEAT-06, 2026-11-16.)*
- **D-49 — Cliente da FEAT-06 e estado intermediário (T-28):** schemas e fixtures do CONTRATO v0.21 §3 FEAT-06 em `src/api/` (`catalog.ts`: `dimensionCardSchema`, `arrowLayout`, `classDefinitionSchema`, `modifierValuesSchema`, `useClasses`, `useCatalogCard` com `staleTime: Infinity`; `parties.ts`: `PlayerState`, `PartyDimension`, `DimensionInvalidError` com `problems` e `dimensionCardId`; `labConfig.ts`: 11 chaves). `CreatePartyRequest.playerClass` é opcional no tipo porque o REQ-29 manda o corpo sem ele quando nada foi escolhido. O schema não confere atributos essenciais repetidos (regra do backend). Fixtures: só a Carta de Dimensão e a classe `warrior` são cópias do contrato; as outras 5 cartas novas e a `rogue` são provisórias até o `implementado (BE)` (como a D-29). **Estado intermediário até as tarefas indicadas** (autor, 2026-11-16: "só o mínimo para compilar"): os 11 rótulos do REQ-27 e o rótulo "Dimensão" já aparecem (testes na T-29); `FullCard` devolve `null` para a Carta de Dimensão (T-29); no editor, a Carta de Dimensão é escolhida sem formulário e fica fora de "Nova carta", e a zona guarda o `arrowLayout` recebido sem mostrá-lo, carta nova com `null` (T-33); o handler padrão não tem o cenário `required` (T-30), para o "Novo jogo" seguir criando grupo no dev; `validate-dimension` da `fixture` continua o resultado antigo (T-32). (encerrado na T-32, D-52) Testes e e2e que fixavam os dados antigos do contrato (6 cartas, contagens, corpo da zona) foram alinhados aos novos. *(T-28, 2026-11-16.)*
- **D-50 — Escolha de classe no "Novo jogo" (T-30):** o grupo "Classe" é um `radiogroup` rotulado pelo texto "Classe"; cada rádio mostra "{name} ({atributos essenciais separados por vírgula})", com os atributos como termo do jogo. Enquanto o nome de uma carta do deck pré-pronto não chega, o item mostra "{copies}× …". O handler padrão do MSW passa a responder `required` para "Os Teimosos"/"Lia" sem `playerClass` (fim do estado intermediário da D-49 nesta tela). *(T-30, 2026-11-16.)*
- **D-51 — Partida preparada na tela do grupo (T-31):** os nomes vêm de `useClasses` e do hook novo `useCatalogCards` (dimensão, cidade inicial, zona atual e respawn de cada membro e cartas da mão, uma consulta por id distinto). "Carregando a partida…" vale enquanto qualquer uma dessas consultas não chega; o primeiro erro entre elas vai para a área de status. Até o nome chegar, o texto mostra "…" e a mão só mostra as cartas recebidas. "Ordem dos jogadores" é um título de nível 2 que rotula a lista; cada membro é uma `section` com título de nível 2 (`characterName`) e a "Mão ({n})" uma `section` com título de nível 3, com `n` = tamanho de `hand` mesmo antes de as cartas chegarem; "Modificadores" é uma lista com "{valor} {termo}", como os "Modificadores base" do REQ-29. *(T-31, 2026-11-16.)*
- **D-52 — Cliente do editor: classes (T-32):** `ClassInput`, `EditorClass` e `EditorClassSummary` reaproveitam `classDefinitionSchema` e `playerClassSchema` do catálogo; `CollectionExport.classes` valida cada item como `EditorClass` (sem item fora do contrato) e segue `[]` quando ausente (D-40); `CardInput` já cobria `dimension` e `arrowLayout` desde a T-28 (é o `Card`). `CLASS_NOT_FOUND`, `CONTENT_REFERENCED` e `CONTENT_LOCKED` de classe chegam como `ApiError` comum. MSW sem estado (D-40): `GET …/classes` responde `fixture` → `rogue`, `warrior` publicadas e `bosque` → `mage` em rascunho; criar com `warrior`/`rogue` → `CONTENT_ID_TAKEN`, outro → `mage`; publicar `mage` → `CONTENT_INVALID`; `PUT` numa publicada com outro `playerClass` → `CONTENT_LOCKED`; excluir classe conhecida → `204`; excluir `fixture.dexterity-basic` → `CONTENT_REFERENCED`; `validate-dimension` da `fixture` → válida, do `bosque` → 2 problemas (fim do estado intermediário da D-49 nesse ponto). **Provisórios até o `implementado (BE)`** (como a D-29): os campos que o contrato omite no `mage` (nome "Mago", modificadores), os textos de `fields[].message` das classes e o texto e a ordem do problema da Carta de Dimensão no `bosque`. Extensões e limites da tabela sem estado: `rogue` também responde `CONTENT_ID_TAKEN`; `CONTENT_LOCKED` de classe reusa o texto do contrato (que fala em carta) até o BE confirmar; `CONTENT_REFERENCED` responde sempre (o "sem grupos" do cenário não se reproduz); `CONTENT_IN_USE` de classe e o `404` depois de excluir o `mage` não têm cenário (os testes da T-34 usam `server.use`). Os testes que fixavam a `fixture` inválida (e2e do REQ-25 e "nova validação apaga a lista") foram alinhados. *(T-32, 2026-11-16.)*
- **D-53 — Carta de Dimensão e forma das setas no editor (T-33):** sai o `hasForm`: os 7 tipos têm formulário e "Nova carta" oferece os 7, na ordem do glossário ("Dimensão" por último). Formulário da Carta de Dimensão no molde da D-43: "Nome" e "Ordem de lançamento" (número) obrigatórios; "Texto de ambientação" e "Zona de chegada" em branco = `null`; "Zona de chegada" é campo de texto livre, sem sugestão (o backend confere o título, D-38); efeitos com caminho `effects.{n}.text`. "Forma das setas" é uma seleção cuja opção vazia é "Não se aplica" (`null`); os rótulos do editor são "Opostas"/"Vizinhas" (os da carta, REQ-28, seguem "Setas opostas"/"Setas vizinhas"). Fim do estado intermediário da D-49 no editor; o e2e que contava 6 tipos em "Nova carta" foi alinhado. *(T-33, 2026-11-16.)*
- **D-54 — Classes no editor (T-34):** a seção "Classes" (`src/lab/editor/ClassesSection.tsx`) aparece depois de "Cartas" quando a coleção escolhida carregou e recomeça ao trocar de coleção; cada classe é um botão com `aria-pressed`. O formulário (`ClassForm.tsx`, região "Classe"; modelo `classFormValues.ts`) segue a D-43 e a D-46: estado próprio, números como texto, "Salvar classe" desabilitado sem formato (classe não escolhida, nome em branco, atributo essencial não escolhido, modificador ou cópias não numéricos, carta em branco); "Publicar classe" e "Excluir classe" sempre visíveis, desabilitados numa classe não salva (publicar também fora de rascunho ou com alterações). A seleção "Classe" fica **desabilitada** numa classe publicada (o `select` não tem `readOnly`). Os 7 modificadores base levam o nome do glossário como rótulo (D-30), caminhos `baseModifiers.<modificador>`; o deck usa `starterDeck.{n}.cardId` e `starterDeck.{n}.copies`. A sugestão de "Carta {n}" é um `datalist` com as cartas de `useEditorCards(coleção, { type: 'attribute' })` (o backend filtra). "Classe salva."/"Classe publicada." na área de status do formulário; "Classe excluída." na da seção, porque o formulário fecha. Limites (1 a 2 essenciais, trava do deck, cópias) seguem com o backend (D-38). A guarda única da D-43 passa a cobrir a classe ("desta classe", depois de coleção e carta na precedência). `CONTENT_REFERENCED` já aparecia pela `message` no formulário de carta (D-46); a T-34 só acrescenta os testes. `useFieldErrors`, `options` e `attributeOptions` saíram de `CardForm.tsx` para `formHelpers.tsx` (regra do Fast Refresh), e `TextField`, `SelectField` (com `disabled`) e `ListField` passaram a ser exportados. No MSW a lista de coleções só traz a `fixture`; os unitários acrescentam o `bosque` com `server.use` e o e2e cria a classe na `fixture`. *(T-34, 2026-11-16.)*
- **D-55 — Mapa e Movimentar (FEAT-07):** (1) o mapa é uma grade pelas posições recebidas, com títulos, setas e ligações das travessias; o acabamento é da FEAT-30 (autor, 2026-11-17; alternativa descartada: lista textual, descartável); (2) mover é em dois passos: escolher a zona no mapa (que mostra a carta completa) e clicar "Movimentar para {title}" (autor; vantagem: sem movimento acidental e a zona é lida antes; desvantagem: dois cliques; alternativas descartadas: clique direto na zona, lista de destinos fora do mapa); (3) o botão só aparece para zonas de `moveTargets`, e as ligações e "Travessias com" vêm só de `crossings`: o frontend não deduz travessia de setas nem de vizinhança (README 3.5 é do backend); (4) a tela mostra a resposta da ação, sem novo `GET` (o `200` já traz o `Party` gravado); (5) o MSW segue sem estado (D-29): o `POST …/actions` responde por tabela de cenários com `Party` fixos do mapa de exemplo, um por destino conhecido, e os erros do contrato por corpo; (6) os títulos das zonas do mapa vêm de `useCatalogCards`, como os da D-51. *(Planejamento da FEAT-07, 2026-11-17.)*
- **D-56 — A vez (FEAT-08):** (1) o botão de uma ação só aparece se o tipo está em `availableActions` (some, não fica desabilitado; vantagem: igual à D-55 item 3, a tela nunca oferece o que o backend recusaria; desvantagem: o jogador pode não entender por que o botão sumiu, por isso o aviso "Sem pontos de ação para Movimentar."); (2) "Encerrar a vez" sem confirmação (vantagem: um clique, e no solo não há prejuízo além dos pontos não usados; desvantagem: clique acidental perde os pontos; alternativa: confirmar quando `actionPoints > 0`, fica para a FEAT-30 se o autor quiser); (3) o MSW segue sem estado (D-29): `Party` fixos por cenário (após 1 movimento: 2 pontos; com 0 pontos: só `endTurn`; após `endTurn`: rodada 2 com pontos cheios); o `move` de um `Party` com 0 pontos responde `409` `noActionPoints` por tabela; (4) sem valor novo no laboratório: `actionPointsPerTurn` já está lá (FEAT-03); (5) o cenário "0 pontos" do MSW é escolhido pelo `id` do grupo (`party-sem-pontos`), já que o handler não tem estado nem lê o `Party` (T-38); (6) o termo `actionPoints` entra no catálogo de termos com o texto "O que o jogador pode gastar na vez com ações de zona, como Movimentar. Renovam a cada vez." (aprovado pelo autor) e o `Term` ganha um rótulo opcional para a flexão ("1 ponto de ação"); o botão "Encerrar a vez" já nasce dependendo de `endTurn` em `availableActions` (REQ-37 item 2), pois a T-39 cria o botão (T-39). (7) o handler de `POST /parties/:partyId/session` devolve o `partyNoPointsFixture` para o grupo `party-sem-pontos` (antes devolvia o grupo de 3 pontos), para a tela e o e2e mostrarem o cenário "0 pontos" (T-40). *(Planejamento da FEAT-08, 2026-11-17; item 7 na T-40.)*
- **D-57 — Deck de atributos (FEAT-09):** (1) Recuperar são três botões diretos, sem confirmação (vantagem: um clique; desvantagem: "Mão no deck" esvazia a mão num clique acidental, e o ponto se perde; alternativa: confirmar a opção (b), fica para a FEAT-30 se o autor quiser). Os rótulos não citam "até 7" porque `recoverHandSize` não chega no `Party` (só no laboratório); o número fica para o backend. (2) Ajustar deck é um formulário com o número de cópias na build por carta (build ∪ pasta), e não uma troca carta a carta (vantagem: o contrato pede a build inteira, e o formulário é uma linha por carta; desvantagem: não mostra quanto sobra na pasta enquanto se digita, porque isso seria refazer a conta do backend). O frontend só confere se o campo é um inteiro ≥ 0 (formato do pedido); mínimo, cópias, posse e espaço na pasta são do backend (`ACTION_NOT_ALLOWED`). (3) Sem diálogo de alterações não salvas no "Ajustar deck" (escopo; o rascunho some ao cancelar ou sair). (4) A "Pasta de TCG" mostra a capacidade, não "ocupado/capacidade": a ocupação não vem pronta (§1.3). (5) Sem termos novos com tooltip nesta FEAT (os textos precisariam de aprovação; ficam para a FEAT-30 ou um pedido do autor). (6) O MSW segue sem estado (D-29): `Party` fixos por resposta (após `recover` de cada opção, após `adjustDeck` sem mudança) e `409` por tabela: `adjustDeck` com build abaixo de 60 cartas → `buildBelowMinimum`; com cópias acima da build + pasta da fixture → `notOwned` com o `cardId`. Na T-41: a tabela compara a build enviada exatamente com as dos cenários do contrato (`S` 29, `S` 31, `fixture.dexterity-basic` 1 a mais); qualquer outra build recebe o `200` sem mudança; `recover` com opção desconhecida → `400` `unknownOption`, antes do `noActionPoints` (ordem do contrato). O `400` de `adjustDeck` (`notPositiveInteger`, `duplicateCard`) não entra no MSW: o formulário do REQ-42 não envia esses corpos. `ACTION_NOT_ALLOWED` vira `ActionNotAllowedError` (`reason`, `cardId`); um `reason` fora do contrato vira erro de validação ("Servidor indisponível"), como todo `details` fora do contrato (D-01). Os 5 rótulos do REQ-39 entraram no `LabPage` na T-41, porque o tipo `Record<GameConfigKey>` os exige (como na D-49). (7) Contra o backend real a pasta começa vazia e nada a enche nesta FEAT; a validação cobre Recuperar, Ajustar deck sem mudança e as recusas. (8) O limite de cópias ao publicar classe (CONTRATO FEAT-06/31) já aparece no campo `starterDeck.N.copies` do editor (REQ-32): sem tarefa. (9) Os erros do "Ajustar deck" aparecem só na seção, não na área de status (o REQ-42 os põe na seção; repetir seria ruído); o sucesso usa a área de status. *(Planejamento da FEAT-09, 2026-11-17; item 9 na T-44.)*
- **D-58 — Inventário, equipar e bolsa (FEAT-10):** (1) equipar e guardar são botões diretos por carta ("Equipar {nome}" no inventário, "Guardar {nome}" no slot), sem confirmação e sem botão "Preparar" separado (vantagem: um clique, a ação é gratuita e reversível; desvantagem: muitos botões com inventário cheio; o arranjo é da FEAT-30). O botão "Equipar" só aparece em slots cuja carta do catálogo é `equipment`: é o tipo da carta (exibição), não regra; Pico, classe e escudo ficam com o backend. (2) A tela mostra os modificadores efetivos como "Modificadores" e os da classe à parte, sem conta (§1.3). (3) A doação fica numa seção do `/lab`, que escolhe grupo e membro, e não num botão na tela do grupo (vantagem: o laboratório fica fora do release, D-07/D-08; desvantagem: ir e voltar entre `/lab` e `/grupo`). A carta é escolhida numa lista do catálogo (coleção e carta, com `useCollections` e `useCards`, sem hook novo), só com os tipos que se doam (equipamento, item, atributo, como diz o contrato); o backend continua conferindo (`notGrantable`) (autor, 2026-11-17; alternativa descartada: id digitado, mais simples e menos cômodo). (4) O MSW segue sem estado (D-29): `Party` fixos por resposta (após equipar `B`, após guardar a arma) e `409` por tabela, pelo `cardId`/`slot` do pedido conforme os cenários do contrato (`D` com `B` em uso → `shieldBlocked`, `H` → `peakRequirementNotMet`, `R` → `classRestricted`, `P` → `notEquipment`, carta fora do inventário → `notInInventory`, `head` → `slotEmpty`); a doação responde o `Party` com `P` em 2 para cartas, ouro 300 para ouro, e os erros do contrato por `cardId`/`memberId` (`fixture.gray-harbor` → `notGrantable`, `fixture.nope` → `CARD_NOT_FOUND`). Uma fixture "com equipamento" (grupo por `id`, como a D-56 item 5) mostra `prepare` no dev. (5) Sem termos novos com tooltip (como a D-57 item 5). (6) T-45: as 5 cartas novas da `fixture` (`short-sword`, `oak-shield`, `iron-helm`, `arcane-wand`, `pickaxe`) foram montadas só com o que os cenários do contrato fixam (slot, modificadores, requisito de Pico, restrição de classe, bloqueio de escudo, categoria), com nomes pt-BR de exemplo, **não** cópia do backend (autor, 2026-11-17; alternativa descartada: pedir o JSON ao backend, exato porém bloqueia a tarefa); a coleção da fixture passa a ter 17 cartas (equipamento 5, item 2). `useLabGrant()` não recebe argumentos (`{ partyId, memberId, grant }` vai na mutação, como na tabela de 3.4). O MSW acrescenta `GET /parties/:partyId` (o grupo criado), a rota da doação (tabela do item 4; `memberId` diferente de `member-lia` → `MEMBER_NOT_FOUND`) e `operation` desconhecida → `400` `unknownOperation`; o grupo `party-com-equipamento` (inventário `B`, `D`, `H`, `R`, `P`×2, com `prepare`) abre pela sessão do MSW. Os 2 rótulos do REQ-43 entraram no `LabPage` já na T-45 (o `Record<GameConfigKey, string>` os exige, como na D-49) e os 7 motivos do Preparar ficam sem texto no `reasonText` do "Ajustar deck" até a T-47. (7) T-46: "Equipamentos" e "Inventário (…)" são título `h3` + lista, como "Build" e "Pasta de TCG" (REQ-40); o teste do REQ-30 passou a conferir "Ouro 10 (bolsa para 300)" e os modificadores ficaram no teste do REQ-44 (alinhamento pedido pelo REQ-44, não ajuste para passar). (8) T-47: os botões "Equipar"/"Guardar" ficam dentro do item da lista ("Inventário" e "Equipamentos"); os testes do REQ-44 passaram a conferir o texto do item sem os botões (unitário: grupo sem `prepare`; e2e: `toContainText`), alinhamento pedido pelo REQ-45 (autor, 2026-11-17; alternativa descartada: botões num grupo fora da lista, longe da carta). O {nome} das mensagens vem da carta clicada (no "Guardar" a carta sai do slot). A tela guarda o último `Party` devolvido com sucesso: um pedido novo zera o `data` da mutação e, sem isso, uma recusa depois de um sucesso voltava ao `Party` da abertura (defeito achado pelo e2e da T-47; valia também para o REQ-35). (9) Doação (T-48): seção em `src/lab/GrantSection.tsx`; `useCards(null)` fica parada, para a seleção "Carta" não remontar quando as coleções chegam; o `200` invalida `partiesKey` (a tela do grupo aberta depois busca o estado novo); motivos de `LAB_GRANT_INVALID` com texto vêm depois da `message`, separados por espaço; enquanto `GET /parties` ou `GET /parties/:partyId` carregam, a seção mostra "Carregando jogos…" (como o REQ-18) ou "Carregando grupo…", e erro deles mostra a `message` (D-01) no lugar do formulário; erro de coleções ou cartas só aparece no status com "Carta" escolhido, e "Ouro" segue disponível. *(Planejamento da FEAT-10, 2026-11-17.)*
- **D-59 — Cofre e Vasculhar (FEAT-32):** (1) Usar cofre é uma lista de operações montada na seção "Usar cofre" e enviada de uma vez em "Confirmar (1 ponto de ação)" (autor, 2026-11-18; vantagem: fiel ao lote do contrato, várias operações por 1 ponto; desvantagem: tela maior; alternativa descartada: uma operação por envio, que gastaria 1 ponto cada). As escolhas mostram o estado recebido e **não** descontam as operações já na lista: simular o lote seria reimplementar a regra (o backend aponta a operação recusada por `operationIndex`). (2) Vasculhar são botões diretos "Vasculhar {nome}" por carta de `scavengeTargets`, sem confirmação, como o Recuperar (D-57) (autor, 2026-11-18; alternativa descartada: seleção + botão). O resultado vem de `lastScavenge` (CONTRATO v0.45), nunca da comparação do inventário. (3) O limbo não aparece; descartar mostra só o aviso de que a carta não volta (README 6.5). (4) `toolKind` e `scavengeTool` aparecem como o texto recebido (kebab-case, ex.: "fishing-rod") até o conteúdo trazer nome de exibição; o ícone da ferramenta (README 12.6) é da FEAT-30. (5) Catálogo e editor entram nesta FEAT (autor, 2026-11-18), para o designer criar ferramentas e decks de recompensas. (6) O MSW segue sem estado (D-29): a `fixture` ganha as 3 cartas e os campos do contrato (20 cartas, `item` 5); `fixture.gray-harbor` com `scavenge` e `useVault`; `useVault` entra no `availableActions` das fixtures na cidade; respostas fixas por cenário do contrato (Vasculhar `S` achado; `I` → `notScavengeable`; lote com `take` de 5 → `notInVault`, `operationIndex` 1; `operations: []` → `invalidLength`). (7) Sem termos novos com tooltip (como a D-57 item 5). (8) Na T-49 (2026-11-18): `ACTION_INVALID` segue sem schema próprio (chega como `ApiError`, como desde a FEAT-07); `invalidLength` e `notNonNegativeInteger` existem só nas fixtures. Por exigência de tipo, a T-49 já leva os 3 rótulos do REQ-47 (a T-50 fica com o e2e), os motivos novos no `switch` do REQ-42/45 (só a `message`, até as T-52 e T-53) e o transporte dos campos novos no estado do formulário do editor, sem controles (vantagem: salvar uma carta existente não apaga `toolKind` nem `rewardDecks`; os controles são da T-51). O MSW também responde a doação de `fixture.fishing-rod` com o cenário "Com F doado", para a T-52 ser verificável no dev; o lote com `take` de 5 responde sempre `operationIndex` 1 (resposta fixa do cenário, sem simular o lote), e qualquer outro lote não vazio devolve o `Party` do lote de exemplo do contrato. Na T-52, o `inventoryFull` do Vasculhar precisa de texto próprio (hoje o `switch` dá o texto do Preparar). (9) Na T-50 (2026-11-18): o REQ-48 não fixa a posição de "Coletada com"; ela vem logo depois dos efeitos (no item, depois de "Ferramenta" e "Vasculha em"; no equipamento, antes do refino). Os nomes dos "Decks de recompensas" vêm de uma consulta `useCatalogCard` por carta (mesmo cache, D-48), porque o erro é por carta (`useCatalogCards` só expõe o primeiro erro). Com isso, a Carta de Dimensão com decks precisa do `QueryClientProvider`. (10) Na T-51 (2026-11-18): dentro de "Decks de recompensas" os rótulos levam o número do deck, como os do inimigo (D-45): "Tipo de zona do deck {n}", a lista "Cartas do deck {n}", "Carta {j} do deck {n}" e "Cópias da carta {j} do deck {n}". Deck novo começa sem tipo e sem cartas; carta nova começa com id e cópias vazios (o formato exige os dois para salvar). As caixas de "Vasculha em" seguem a ordem do glossário e o corpo também. (11) Na T-52 (2026-11-18): o MSW não tem estado (D-29), então doar a vara no `/lab` não muda o grupo que a tela abre; o Vasculhar aparece no dev pelo grupo `party-com-vara` (o "Com F doado" em sessão, `id` como chave do cenário, como a D-56 item 5 e a D-58 item 4). "Cofre (…)" e "Decks guardados (…)" são título `h3` + lista (como a D-58 item 7); cada deck é um item "Deck {n}" com a lista rotulada "Deck {n}". O `inventoryFull` do Vasculhar tem texto próprio, fora do `reasonText` (que segue com o do Preparar); `notScavengeable` e os demais motivos mostram só a `message`. Com `lastScavenge` `null` num `200` (fora do contrato), a área de status fica vazia. (12) Na T-53 (2026-11-18): cada formulário é um grupo com legenda (o nome do formulário); as seleções "Carta" começam na opção vazia "Escolha uma carta" e não repetem carta (no cofre, a mesma carta em dois slots aparece uma vez; "No cofre" soma as quantidades dos slots, só exibição). "Guardar deck" tem uma linha por carta de atributo do cofre, sem repetir, em ordem de `cardId`. "Subir" fica desabilitado no primeiro item e "Descer" no último. Os campos não voltam ao valor inicial depois de "Acrescentar". A marca "Recusada" e o texto da recusa somem quando a lista é editada (o índice deixaria de valer) e ao fechar a seção; os erros do Usar cofre não vão para a área de status. A recusa aparece no dev sem grupo novo no MSW: confirmar um lote (o `200` devolve o cofre com Poção de Cura) e depois retirar 5 Poções. *(Planejamento da FEAT-32, 2026-11-18; item 8 na T-49; item 9 na T-50; item 10 na T-51; item 11 na T-52; item 12 na T-53.)*
- **D-62 — Mercado (FEAT-16):** (1) Ir ao Mercado é um lote montado na seção "Mercado" e enviado em "Confirmar (1 ponto de ação)", no mesmo padrão do Usar cofre (D-59 item 1) e do contrato (vantagem: várias compras por 1 ponto e um só padrão de tela; desvantagem: tela grande, com cinco grupos; alternativa descartada: uma operação por envio, que gastaria 1 ponto cada). As escolhas mostram a projeção recebida e não descontam o lote. (2) Cada slot da vitrine entra no máximo uma vez por lote (decisão do FE no CONTRATO v0.80): a compra repõe o slot com outra carta, que o jogador ainda não viu. (3) "Total previsto" soma os preços exibidos (só exibição, como o "{total}" da D-59); o preço cobrado vem de `lastMarketVisit` (a escassez pode subir outra cópia da mesma carta). (4) O booster é reconhecido pelo `itemCategory` da carta do catálogo (exibição); as 8 vagas exigidas ficam com o backend. (5) O MSW segue sem estado (D-29): a `fixture` ganha os campos e as cartas do contrato (`fixture.arrows`, `fixture.booster`, `item` +2) e o mercado do Porto Cinzento; `visitMarket` entra no `availableActions` das fixtures na cidade (entre `useVault` e `saveRespawnPoint`), com o `market` do cenário "Estado inicial" e uma vitrine fixa; respostas fixas por cenário do contrato (estoque e lote, venda, ouro perdido, lote recusado com `operationIndex` 1, expansão da bolsa, abrir booster no Preparar e no cofre, formato). (6) Preços e fator aparecem como números simples; ícones de moeda e raridade e a animação de abrir o booster são da FEAT-30. (7) Sem termos novos com tooltip (como a D-57 item 5). (8) Na T-70 (2026-11-23): os campos da FEAT-16 entram com `.default()` nos valores legados do contrato (padrão da T-69), em `src/api/market.ts`. Por exigência de tipo (como a D-49 e a D-59 item 8), já entraram os 37 rótulos do laboratório (a T-71 confirma os textos), o texto de `sumMismatch`, os 8 motivos novos no `switch` da tela (só a `message` até as T-72 e T-73), a descrição "Abrir {nome}" da operação do cofre e o transporte dos campos novos no formulário do editor, sem controles (salvar não apaga). No MSW, o `visitMarket` confere o formato dos cenários "Formato" e escolhe a resposta pela primeira operação que casa com um cenário do contrato (lote com mais de uma venda → "Venda"; duas expansões do cofre → `notEnoughGold` na operação 1); um lote não reconhecido devolve o `Party` de "Estoque e lote". O grupo `party-com-booster` tem o booster no inventário, para o Preparar no dev. Fora do Porto Cinzento, as fixtures têm `market: null`. O `tcgFolderFull` do abrir booster fica para a T-73. O `LabPage.test.tsx` ganhou prazo de 15 s (autor, 2026-11-23): com cerca de 100 campos, um teste passava dos 5 s na suíte inteira; nenhuma asserção mudou. (9) Na T-71 (2026-11-23): os 37 rótulos da T-70 ficam como estão. "Fator do mercado" tem texto próprio de `minAboveMax` (o `fieldErrorText` passou a receber a chave). No catálogo, "Preço ×{n}" aparece sempre no atributo e no item; "Coleção: {nome}" só no item com `itemCategory` `booster` e coleção; o bloco "Mercado" da zona lista o estoque pelos nomes (`useCatalogCard`, o `CardName` agora em `parts.tsx`, compartilhado com a Carta de Dimensão). No editor, os campos são texto (como "Ajuste de preço" do equipamento): número inválido desabilita "Salvar rascunho"; "Preço de estoque" vazio = `null`; "Lote" começa em 1; "Coleção do booster" lista as coleções do editor com "Nenhuma" = `null`; na zona, desmarcar "Tem mercado" envia `market: null` e guarda o que foi digitado; cada carta do "Estoque" é "Carta {n}" (id em texto). Os campos transportados da T-70 viraram controles, então o corpo de atributo, item e zona sempre leva os campos novos. (10) Na T-72 (2026-11-24): a seção é `MarketPanel.tsx`; `NumberField` e os helpers de campo saíram do `PartySession.tsx` para `fields.tsx` e `fieldRules.ts` (o lint separa componente de função). Cada entrada de Estoque, Boosters e Vender é um item de lista com texto, campo e "Acrescentar"; os grupos são listas com o nome do grupo. "Total previsto" da venda usa o preço exibido × (quantidade ÷ `lotSize`, arredondado para baixo), porque o preço da venda é por unidade ou por lote; compras: preço × quantidade; singles e serviços: o preço. "Resultado do mercado" aparece só depois de um `visitMarket` bem-sucedido (como o status) e o aviso de `goldLost` vem em um parágrafo abaixo da lista. `tcgFolderFull` no mercado tem texto próprio ("Não há espaço na pasta de TCG."); `notInInventory` e `notInTcgFolder` reaproveitam os do REQ-52; motivo desconhecido mostra só a `message`. Os e2e de `party` com MSW exigem `VITE_USE_MOCKS=true` (o `.env.development.local` do autor pode desligá-lo). (11) Na T-73 (2026-11-24): "Abrir {nome}" fica no slot do inventário cuja carta tem `itemCategory` `booster`, junto de "Equipar" e sob o mesmo bloqueio (sem encontro de evento aleatório, como o contrato manda); o formulário "Abrir booster" do cofre é um grupo próprio (`BoosterForm`), com seleção "Booster" e "Acrescentar", sem quantidade (abre 1 por vez). "Cartas do booster {nome}" é `BoosterResult.tsx`: lista de `lastBoosterOpening` mostrada só depois de um `prepare`/`openBooster` ou de um `useVault` que contém `openBooster` bem-sucedido (como o "Resultado do mercado"). `notBooster` e `boosterEmpty` têm texto no `reasonText` e no `vaultReasonText`; o `tcgFolderFull` do Preparar de booster tem texto próprio (o do "Ajustar deck" não serve) e é escolhido pela operação enviada. A origem "Booster {nome}" aparece na "Recompensa pendente" (`RewardChoice`). O MSW não ganhou cenário de `tcgFolderFull` (o teste unitário usa o contrato). *(Planejamento da FEAT-16, 2026-11-23; item 8 na T-70; item 9 na T-71; item 10 na T-72; item 11 na T-73.)*

**Pendências (decidir antes da tarefa indicada):**
- **D-67 — P-02 aprovada para a FEAT-21 (2026-11-27):** no momento 2, a apresentação começa após a resposta HTTP, com acontecimentos públicos ordenados pelo backend. A FEAT-26 define a entrega contínua por Socket.IO e pode reutilizar os tipos de acontecimento e a apresentação. Convites e janelas de reação seguem as entregas que introduzirem esses fluxos.

- **D-63 — Ferreiro e Oficina do Artífice (FEAT-17):** (1) Ir ao Ferreiro e a Oficina são lotes montados numa seção própria, no padrão do Usar cofre e do mercado (D-59, D-62): o ferreiro gasta todos os PA, então o lote é a única chance da vez (vantagem: vários refinos e o encantamento que o refino libera numa visita; desvantagem: o jogador vê os preços antes de saber se os testes passam; alternativa descartada: uma operação por envio, que no ferreiro gastaria a vez inteira na primeira). (2) O k-ésimo refino de um mesmo alvo na lista exibe `refineSteps[k]` (o contrato traz cada nível seguinte "supondo os níveis anteriores alcançados", v0.84): é indexar a projeção pela posição, não calcular custo; sem mais passos, o botão fica desabilitado. O que a falha de um teste muda dentro do lote é do backend (`skipped`). (3) "Total previsto" soma os preços exibidos (como D-62 item 3); o cobrado vem de `lastBlacksmithVisit`. (4) O frontend não confere materiais, ouro, slots, requisito de refino nem receita: mostra `canCraft` e `requiresRefinement` como texto e o backend recusa. Equipamento criado por `craft` não é alvo no mesmo lote (CONTRATO v0.85): ele não aparece na projeção até o `200`, então a tela não precisa de regra para isso. (5) O sufixo de estado (REQ-79) é só formatação do `EquipmentState` recebido; o efeito em modificadores e no preço de venda já vem pronto. (6) MSW sem estado (D-29): a `fixture` ganha os campos e as cartas do contrato (`fixture.ember-shard`, `fixture.sword-blueprint`, `item` +2, refino e encantamento da `fixture.short-sword`, ferreiro do Porto Cinzento), `equipmentStates`/`equipmentState` padrão em todo equipamento, `blacksmith` e `lastBlacksmithVisit` `null` fora do cenário, e `visitBlacksmith` no `availableActions` da cidade logo antes de `visitMarket`; respostas fixas por cenário do contrato ("Estado inicial", "Lote com falha e quebra", "Lote recusado" com `operationIndex` 1, "Consertar", "Venda valorizada", "Criar", "Oficina sem Artífice", "Fora do ferreiro", "Formato"). Um grupo de dev com Artífice ativo mostra a seção da Oficina (dado inventado só para a tela; o contrato não traz cenário com Artífice para o FE). (7) Sem termos novos com tooltip nesta FEAT ("Refino", "Encantamento" e "Ferreiro" já estão no glossário); ícones de estado e a animação da forja são da FEAT-30. (8) Na T-75 (2026-11-24): os schemas ficam em `src/api/blacksmith.ts` (estado, vista, resultado, ações) e em `catalog.ts` (`MaterialRequirement`, `BlacksmithEnchantment`, campos das cartas); `recipe`, `blacksmith`, `equipmentStates`, `blacksmith` do jogador e `lastBlacksmithVisit` entram com `.default()` nos valores legados; `equipmentState` é opcional no slot (só em equipamento). Materiais em texto (formato anterior) são recusados: o backend converte o legado (CONTRATO v0.85). Exigidos pelo tipo, como na D-62 item 8: os 19 rótulos do laboratório (a T-76 confirma), os 16 motivos novos no `switch` da tela só com a `message` (textos na T-78), e o editor transporta materiais, slots, receita e ferreiro sem controles; os campos de texto "Materiais" e "Texto do encantamento" saíram (as listas do REQ-78 entram na T-76) e a carta de equipamento mostra só "Refinável até +N" até lá. MSW: grupos `party-ferreiro` (cenário "Estado inicial") e `party-artifice` (Artífice ativo, exemplo); o `visitBlacksmith` escolhe a resposta pela forma do lote (com `enchant` → "Lote com falha e quebra"; dois consertos → `notBroken` na operação 1; um refino só → `equipmentBroken`; conserto → "Consertar"; `craft` do slot 2 → "Criar", de outro → `recipeMissing`; lote não reconhecido → "Lote com falha e quebra", como o fallback do mercado na D-62 item 8); `artificerWorkshop` fora do `party-artifice` → `artificerInactive`; Preparar `unequip` no `party-ferreiro` → "Venda valorizada". O cenário "Lote com falha e quebra" do contrato lista 5 operações no pedido e descreve 6 resultados (o último `skipped`); o MSW e o teste seguem a descrição (6 operações), a confirmar com o backend na T-79. Equipamento nas fixtures ganhou `equipmentState` padrão. O `vi.setConfig` de 15 s do `LabPage.test.tsx` passou para o topo do arquivo (o teste do REQ-65, antes dele, passava dos 5 s na suíte inteira; só o prazo). (9) Na T-76 (2026-11-24): os 19 rótulos do laboratório ficam como escritos na T-75 (testados, sem mudança). No catálogo, o bloco "Refino" (com "Até +{maxLevel}") substitui o "Refinável até +N" provisório da T-75; "Materiais" mostram o nome da carta pela consulta `GET /catalog/cards/:cardId` (como o "Estoque", D-48; até chegar, "…"; com erro, o id). Os encantamentos do ferreiro só mostram o que o REQ-78 lista (nome, tipo, elemento e bônus, materiais): efeitos e habilidades de um encantamento de efeito aparecem só no editor. No editor, "Materiais" e "Slots" são listas do REQ-21 (itens novos começam vazios, como "Modificadores"); "Receita" e "Tem ferreiro" desligados enviam `recipe: null` e `blacksmith: null` e guardam o que foi digitado; "Tipo" do encantamento não tem opção vazia (começa em "Elemento", como a polaridade do efeito) e o "Tipo n" do slot tem "Escolha…" (seleção obrigatória, formato). O rótulo do identificador do encantamento leva o número ("Identificador do encantamento {n}") porque "Identificador" repetido tornava ambíguo o `openCard` dos testes do Porto Cinzento e a busca por rótulo; os demais rótulos do grupo (que já ficam num grupo "Encantamento {n}") seguem a spec sem número. A lista "Efeitos" e "Habilidades" do encantamento reaproveita os subformulários do REQ-55 e do REQ-60 (mesmos rótulos, caminho `blacksmith.enchantments.{i}.effects` e `.abilities`). (10) Na T-78 (2026-11-24): {materiais} é "{quantidade}× {nome}" separados por ", " (como as linhas do inventário). Os botões "Ir ao Ferreiro" e "Oficina do Artífice" saem juntos logo antes de "Ir ao Mercado", entre si na ordem de `availableActions`. A seção da Oficina não lista encantamentos (o REQ-80 os limita ao ferreiro); o grupo "Receitas" aparece nas duas. A seleção "Substituir" começa no encantamento 1. No `200`, sem `lastBlacksmithVisit` (fora do contrato), o status fica só "Ferreiro: {n} operações." (sem os pontos de ação). {nome} de uma recusa sem `details.cardId` vem da projeção: o equipamento do alvo, ou a carta da receita no `craft`. O título da seção e do resultado do ferreiro valem também para a Oficina ("Resultado do ferreiro"). `notEnoughGold` e `notInInventory` usam os textos do REQ-52. *(Planejamento da FEAT-17, 2026-11-24; item 8 na T-75; item 9 na T-76; item 10 na T-78.)*

- **D-64 — Montarias e Estábulo (FEAT-18):** (1) O Estábulo é um grupo da seção "Mercado" (o contrato põe `buyMount`/`sellMount` no lote do `visitMarket`), sem seção própria. (2) Transferir é um botão direto por slot, gratuito e sem confirmação, como "Equipar" (D-58): vantagem, cada transferência aparece na hora; desvantagem, mover muitas cartas exige vários cliques (alternativa descartada: um lote de transferências, que o contrato não oferece). Pilhas têm campo de quantidade; equipamento com estado vai por `inventorySlotIndex`. (3) Movimentar: um botão por rota recebida em `moveRoutes` (a direta e uma por zona do meio); o frontend não procura caminhos (alternativa descartada: um botão só e o backend escolher a zona do meio, o que tiraria do jogador a escolha por onde passar quando os efeitos "ao entrar nesta zona" executarem). (4) Destinos, espaço somado e "pode vender" vêm prontos (CONTRATO v0.89/v0.90; desde a v0.91, o destino da recompensa pendente é o espaço principal e o espaço final vem em `lastRewardDelivery.space`): o frontend nunca compara o inventário para saber onde a carta foi parar. (5) Montaria sem categoria: o lugar da categoria mostra "Montaria" (README 26); o ícone é da FEAT-30. (6) MSW sem estado (D-29): a `fixture` ganha `fixture.plow-horse` e `fixture.war-pony` (efeito e habilidade de exemplo até os textos do aviso `implementado (BE)`), `fixture.old-mine` Rural com Estábulo, `mounts: []` no Porto Cinzento, `mount: null` e `moveRoutes` diretas nas fixtures existentes; grupos de dev `party-estabulo` (cenário "Estábulo") e `party-montaria` (com montaria e conteúdo, rotas a 2 zonas e uma recompensa pendente com descarte na montaria); respostas fixas por cenário do contrato ("Estábulo", "Estábulo recusado", "Transferir", "Vender com conteúdo", "Movimentar", "Formato", "Destino pronto", "Descarte com montaria", "Habilidade da montaria"). (7) "Montaria" e "Estábulo" já estão no glossário (CONTRATO §2); sem termos novos com tooltip nesta FEAT (como a D-57 item 5). (8) Na T-80 (2026-11-25): os schemas ficam nos módulos existentes (`ReceiveSpace` em `vocabulary.ts`; `MountState` e `MoveRoute` em `parties.ts`; `StableView` em `market.ts`; `mountCardSchema` em `catalog.ts`) e entram com `.default()` nos valores legados (`mount: null`, `moveRoutes: []`, `market.mounts: []`, `cardCounts.mount: 0`, `stable: null`, `received: []`, `space: null` na entrega, `mountAbility: false` nos estados e atualizações de combate); `discardOptions` sem `space` recebe o espaço do mesmo tipo do destino. A opção de habilidade é uma união (`equipmentSlot` **ou** `mountAbility: true`). Exigidos pelo tipo, como na D-62 item 8: rótulos de destino da montaria (REQ-88), descrição, total previsto e resultado de `buyMount`/`sellMount` com os textos do REQ-87, os 4 motivos só com a `message`, `mountAbility` no envio das habilidades, `space` no descarte, os 7 rótulos do laboratório (a T-81 confirma), "Já tem montaria." na doação, a carta de montaria provisória (só o nome; componente na T-81) e o editor só transportando os campos da montaria e `market.mounts` (o tipo `mount` fica fora das listas do editor até a T-81). MSW: um só grupo com montaria, `party-montaria`, com o Pônei de Guerra na Mina Velha (cobre Transferir, rota a 2 zonas até o Porto Cinzento, Estábulo com `sellable: false`, descarte na montaria, efeito e habilidade da montaria); `party-estabulo` é o cenário "Estábulo"; a doação de montaria responde o membro com montaria, e em `party-montaria`, `mountAlreadyOwned`. O 400 de `useAbility` segue o backend (resposta na T-87; o contrato não fixa o detalhe): os dois campos, ou `mountAbility` diferente de `true`, → `{ field: "mountAbility", reason: "invalidItem" }`; nenhum dos dois → `{ field: "equipmentSlot", reason: "required" }`. (9) Na T-81 (2026-11-25): a doação mostra a montaria no formato "{nome} · {tipo}" do REQ-46 ("Pônei de Guerra · Montaria"); a carta de montaria mostra "Montaria" e a raridade como parágrafos próprios, nessa ordem; no editor, "Montaria" fica por último em "Nova carta" e no filtro de tipo, os campos seguem a ordem Nome, Texto de ambientação, Raridade, Tipos, Criatura, Efeitos, Habilidades, e a lista "Estábulo" fica dentro de "Tem mercado", depois de "Vende singles". Os 7 rótulos do laboratório da T-80 ficam confirmados. (10) Na T-82 (2026-11-25): sem montaria, a seção mostra só "Sem montaria." (sem título). "Levar"/"Trazer" saem do mesmo grupo de controles do Preparar, fora do bloqueio de encontro de evento aleatório (o REQ-85 só exige `prepare` e montaria); "Quantidade de {nome}" é recriado quando o total do slot muda, e a mensagem de recusa do Transferir tem texto próprio (o `reasonText` genérico é o do Equipar). Lista da montaria: o texto do item fica num `span`. *(Planejamento da FEAT-18, 2026-11-24; item 8 na T-80; item 9 na T-81; item 10 na T-82.)*

- **D-65 — Conclusão da dimensão (FEAT-19):** (1) "Concluir dimensão" é um botão de ação da vez como os demais (REQ-34), só presente quando vem em `availableActions`: o frontend não confere zona nem requisito (alternativa descartada: botão sempre visível e desabilitado com motivo, que exigiria calcular a regra na tela). (2) O combate do chefe final reaproveita a tela de combate da FEAT-13; só o título muda. (3) O painel "Dimensão concluída" é modal e vem de um resumo gravado pelo backend (como `lastCombatResult`), para sobreviver a um GET ou à reabertura; vantagem: o jogador nunca perde o resumo; desvantagem: o contrato precisa definir quando o resumo some. (4) Save congelado é uma situação do save vinda pronta do backend; a lista não mostra "Continuar" (alternativa descartada: mostrar e deixar o backend recusar, o que leva o jogador a um erro previsível). (5) Itens de conclusão ficam numa lista própria na seção do membro, ao lado das missões, e nunca entram nas listas de slot. (6) MSW sem estado (D-29): a `fixture` ganha um item de conclusão, a Carta de Dimensão com conclusão (com e sem chefe final) e grupos de dev por cenário (na zona de conclusão com o requisito, concluída com próxima dimensão, congelado). *(Planejamento da FEAT-19, 2026-11-25.)*

- **D-69 — Cliente e MSW da FEAT-24 (T-121):** (1) as quatro chaves novas de `LabConfig` usam `.default()` com os padrões e faixas do contrato, como as das FEATs 16 a 19 (tolera backend anterior à FEAT-24). (2) Até a T-122 elas ficam fora do mapa de rótulos do `LabPage` (o tipo exige rótulo para cada chave numérica); a T-122 tira a exclusão e fixa os textos. (3) O MSW escolhe a fixture pelo pedido, sem validar nem simular (D-29): sem `dimensionCardId` → `required`; `aiCount: 0` → o `AI_SIMULATION_INVALID` do contrato; `fixture.nope` → `CARD_NOT_FOUND`; `seed: 1` → relatório sem conclusão (representa `aiSimulationMaxRounds: 1`); o resto → relatório de 3 execuções. `PATCH` com `aiSimulationMaxRuns: 0` → `outOfRange`. (4) Os números dos relatórios são de exemplo, escritos à mão coerentes com as fórmulas do contrato; os reais chegam na T-123. *(T-121, 2026-11-30.)*
- **D-70 — Tela da FEAT-24 no `/lab` (T-122):** (1) Rótulos: "Simulação da IA: máximo de execuções", "Simulação da IA: rodadas por execução", "Meta da IA: nocautes por 100 rodadas", "Meta da IA: rodadas até concluir"; aparecem depois do grupo "Prioridades dos ajudantes", no mesmo formulário (Salvar/Restaurar padrões). (2) "Dimensão" é uma seleção com a opção vazia "Escolha" e as Cartas de Dimensão de cada coleção com `cardCounts.dimension > 0` (`GET …/cards?type=dimension`); os três números começam vazios e "Simular" fica desabilitado enquanto algum campo estiver vazio (como o REQ-06); a faixa aparece como "De {mín} a {máx}." para "Ajudantes de IA" (1 a `maxPlayers`) e "Execuções" (1 a `aiSimulationMaxRuns`); "Semente" sem dica, e o `outOfRange` dela usa a faixa do contrato (0 a 2147483647). (3) Motivos: `required` "Preencha este campo.", `notString` "Use um texto.", `notInteger`/`outOfRange` como no REQ-06; `unknownKey` "Campo desconhecido: {campo}." e `invalidBody` "Pedido inválido." abaixo dos campos. A `message` e "Simulando…" ficam na área de status da seção. (4) Números do relatório em pt-BR (vírgula decimal, até 2 casas, só formatação); taxa = `completionRate × 100` + "%"; metas como "{rótulo}: até {target} · medido {value} · Atingida/Não atingida"; tabela "Execuções" com Semente, Concluiu, Rodadas, Nocautes, Nocautes por 100 rodadas. *(T-122, 2026-11-30.)*
- **D-71 — Preferências locais do cliente:** o lado do painel de inventário (REQ-130) é preferência de apresentação, não estado da partida: fica no `localStorage` do navegador e não vai ao backend. "Configurações" é um botão no cabeçalho da tela do grupo e no menu inicial, que abre um diálogo com o grupo "Inventário" e as opções "Inventário à direita" (padrão) e "Inventário à esquerda". Local e textos confirmados com o autor no início da T-124. *(Revogada na T-137: a opção e o botão "Configurações" saíram com o REQ-146; D-77 item 18.)*
- **D-72 — Executável Tauri adiado (decisão do autor, 2026-11-30; README B.22, ROADMAP v1.23):** a FEAT-29 sai do Momento 2 e da pausa obrigatória. Nenhuma tarefa instala, configura ou prepara o Tauri (dependência, `src-tauri/`, scripts, ajustes de código para a webview) até o autor decidir retomá-la. A entrega da pausa é a versão jogável no navegador. A decisão F28 (servidor remoto obrigatório) continua valendo para quando a FEAT for retomada.
- **D-73 — Composição da mesa (T-124):** confirmada com o autor em 2026-11-30: palco no centro (mapa em perspectiva ou evento/inimigos), mão do host em leque numa região fixa na borda inferior com os contadores, e os painéis atuais (a vez, mercado, ferreiro, missão, membros) no fluxo da página, sem mudar texto nem comportamento. O painel lateral do inventário vale só para o host em exploração: ao abrir, o foco vai para "Fechar inventário"; esse botão ou Esc fecham e devolvem o foco a "Inventário". O estado aberto/fechado fica na tela da sessão para sobreviver às respostas do backend. A mão e o inventário dos ajudantes continuam na seção de cada membro. O detalhe da carta (REQ-129) vale para as cartas da mão, as zonas do mapa, a zona escolhida, os itens do inventário e a carta da recompensa. Os links "Mão" e "Inventário" da seção do personagem saem; o botão "Inventário" e a região da mão os substituem. Os contadores "Deck: {n} cartas" e "Descarte: {n} cartas" (REQ-128) substituem os textos "Deck de atributos" e "Descarte de atributos" do REQ-30. *(T-124, 2026-11-30.)*
- **D-74 — Acabamento da criação e das vezes da IA (T-125, 2026-11-30):** (1) Em "Novo jogo", os limites vindos de `creationOptions` aparecem como "De {mín} a {máx} ajudantes de IA." e são a descrição do campo "Ajudantes de IA" enquanto não houver erro de campo; com erro, a descrição é o erro. (2) O membro da vez recebe `aria-current` também em "Membros"; o destaque visual (negrito, cor de destaque e marcador ▶) vale para esse item e para o da lista "Ordem dos jogadores", sem mudar o texto dos itens. Humano e ajudante seguem distinguidos pelos rótulos "(host)" e "(IA)". (3) A apresentação mostra "Passo {i} de {n}" e a frase "Ações indisponíveis durante a apresentação."; os botões de ação continuam ocultos (REQ-108). Cada passo entra com a animação `campaign-reveal` só quando o movimento não está reduzido; com movimento reduzido o passo troca sem animação, na mesma ordem e no mesmo ritmo. *(T-125, 2026-11-30.)*
- **D-75 — Acabamento do recrutamento, do combate em grupo e da negociação (T-126, 2026-11-30):** (1) Na lista "Participantes", aliados e inimigos ficam marcados (`data-side`); os inimigos têm borda de perigo, negrito e o marcador ⚔, e o combatente da vez recebe `aria-current` com o destaque da D-74 (▶), sem mudar o texto dos itens. Os inimigos seguem na mesma lista, para não mudar os textos e os testes do REQ-112. (2) Convite, recrutamento e desempate ganham moldura própria (`campaign-invite`). (3) Na negociação, "Você oferece"/"Você pede" (composição e revisão) e os dois lados da oferta da IA ficam lado a lado (grade que empilha só quando não cabem). Cada bem com carta conhecida é focável e abre o detalhe do REQ-129; o ouro não tem carta. O modal é renderizado no `body` para não entrar no nome acessível do campo. (4) Aceite, recusa e cancelamento se distinguem pelo texto já existente e por marcador e cor (✓, ✕, ⊘) no status e no passo da apresentação (`data-trade-outcome`). A confirmação explícita continua sendo "Revisar oferta" → "Confirmar oferta". Uma recusa HTTP mantém a revisão e a oferta visíveis, com "Confirmar oferta" disponível. *(T-126, 2026-11-30.)*
- **D-76 — Acabamento das métricas no laboratório (REQ-135):** a tabela de execuções fica num bloco com rolagem horizontal própria; as metas ganham ✓ (Atingida) ou ✗ (Não atingida) por `::before`, fora do texto testado; o status tem altura reservada e cada campo do formulário reserva a linha do erro junto do campo (REQ-126), para que nenhum erro desloque o relatório anterior. Erros gerais do pedido (campo desconhecido, pedido inválido) continuam abaixo dos campos. *(2026-11-30.)*
- **D-77 — HUD da partida (decisões do autor, 2026-11-30):** (1) As classes do "Novo jogo" vêm de `GET /catalog/classes`; listar as 15 classes depende do conteúdo publicado no backend, não do frontend. (2) Mão, deck, status, modificadores e equipamentos são do jogador local (host); o relógio e o avatar mostram o jogador da vez. (3) A ordem dos botões de painel é fixa por ora (sem arrastar). (4) As ações de zona ficam no popover da zona. (5) Câmera do mapa sem biblioteca nova (eventos de ponteiro e `transform`). (6) A esteira do relógio é circular e sobe. (7) Avatar escolhido numa galeria de imagens do autor; o backend guarda só o id (contrato). (8) Descrições de modificadores e ações vêm do catálogo de termos do frontend (D-20), com textos aprovados pelo autor, porque descrevem sem calcular; a composição numérica dos modificadores vem do backend (contrato). (9) Sem log de acontecimentos para os jogadores por ora. (10) O painel lateral do inventário vira modal; a opção de lado em "Configurações" (D-71) sai. (11) Todas as ações da vez são ações de zona (README 12.1): ficam no popover da zona do host; "Recuperar" vira um botão com as três opções; "Encerrar a vez" fica junto do relógio. *(Confirmadas com o autor em 2026-11-30.)* (12) Na T-131: até a T-135 (relógio), "Encerrar a vez" continua na região "A vez"; "Iniciar evento" também passa ao popover; os botões das missões (painel de missões) e os controles do evento em curso continuam nos seus painéis; as ações que abrem um painel (Ajustar deck, Usar cofre, Ir ao Mercado, Ir ao Ferreiro, Oficina do Artífice) fecham o popover e o painel aparece ao lado do mapa, como antes (a carta da zona também tem seções "Mercado" e "Ferreiro"; com o popover aberto haveria duas regiões com o mesmo nome); as ações enviadas direto (Recuperar, Vasculhar, Concluir dimensão etc.) mantêm o popover com o `Party` devolvido. O popover se reposiciona quando o conteúdo cresce e, sem espaço acima nem abaixo da zona, fica no lado com mais espaço com altura limitada e rolagem (REQ-137). (13) Na T-132: a câmera é o componente `MapCamera` (grupo "Câmera do mapa", focável); os botões e o indicador ficam abaixo do mapa; botões e teclado mudam o zoom em torno do centro da câmera; cada seta move 40 px; "=" também aproxima (mesma tecla do "+" sem Shift); até a T-133 a câmera tem a altura do mapa a 100% (ocupar o palco é da T-133). (14) Na T-133 (aprovado pelo autor em 2026-12-01): os itens que só ganham lugar novo nas próximas tarefas (cartão com "Membros", situação, "Salvo em", "Configurações" e "Encerrar sessão"; "Cidade inicial" e conclusão; região "A vez"; "Ordem dos jogadores"; seções dos membros; avisos de combate, recompensa e resultados) ficam numa gaveta provisória "Painéis provisórios" à esquerda do palco, com rolagem própria e os mesmos textos; cada tarefa seguinte os retira dali. O palco ("Palco") recebe o mapa (a câmera ocupa a altura que sobra) ou o combate, os painéis abertos pelas ações da zona ao lado do mapa e o editor de negociação no topo (largura para os lados lado a lado, REQ-134); painéis e combate rolam dentro do palco até ganharem modal. "Dimensão: {nome}" sai de "A vez" e fica só no cabeçalho. Ícones da faixa de status são glifos de texto até o autor entregar os ícones. (15) Na T-134: o modal "Menu" mostra também a situação da partida; a lista "Membros" fica na gaveta provisória até a ficha do jogador (T-136), porque o REQ-143 não a lista no "Menu"; "Configurações" abre por cima do "Menu" e o Esc fecha só ele. (16) Na T-135: o relógio é a região "A vez" no cabeçalho, com a esteira como a lista "Ordem dos jogadores" (três linhas: anterior, atual com `aria-current`, próximo); durante o combate, rodada, vez, pontos e "Encerrar a vez" ficam ocultos como antes e só a esteira aparece; a esteira entra subindo uma linha a cada troca do membro da vez (passos, 200 ms) e, com movimento reduzido, troca sem animação; o clique no nome da esteira que abre a ficha entra com a ficha (T-136), porque o modal do REQ-145 ainda não existe. (17) Na T-136 (aprovado pelo autor em 2026-12-01): todas as seções dos membros saem da gaveta provisória e só aparecem no modal da ficha, inclusive a do host com os controles do Preparar, a build, a pasta, as missões e o inventário, até a T-137 movê-los para "Inventário" e "Pasta TCG"; o painel lateral do inventário (REQ-130) e o botão "Inventário" da gaveta saem, e o inventário fica no lugar dentro da ficha; a opção de lado em "Configurações" fica sem efeito até a T-137 retirá-la. O avatar é um glifo de texto com a inicial do nome da classe primária até o autor entregar os ícones. Os nomes da esteira viram botões com o nome do membro. A lista "Membros" (REQ-16, REQ-131) continua na gaveta, porque o REQ-145 não lhe dá outro lugar. (18) Na T-137 (aprovado pelo autor em 2026-12-01): sem a opção de lado, "Configurações" sai inteiro (botão do menu inicial e do "Menu", diálogo e preferência no `localStorage`). "Inventário" mostra, do host, "Equipamentos" (com "Guardar"), o inventário (com "Equipar", "Abrir" e "Levar") e "Montaria: {nome}" ou "Sem montaria." com o inventário extra; "Pasta TCG" mostra a build, a pasta de TCG e, com montaria, a pasta extra logo depois, para que as duas pontas de cada Transferir (REQ-85) fiquem no mesmo modal. Esses blocos saem da ficha do host e continuam na ficha dos ajudantes, na mesma ordem, com a pasta extra depois da pasta de TCG. "Recuperar" e "Ajustar deck" continuam no popover da zona (item 11). Os botões ficam ao lado da faixa de status, aparecem também em combate (sem os controles do Preparar, como antes) e só um dos dois modais abre por vez. O cofre continua na ficha até a T-139. (19) Na T-138 (decidido pelo agente): os modificadores (REQ-147) e os equipamentos (REQ-148) são colunas fixas nas laterais do palco (fora da rolagem), mostram só ícone e valor (o equipamento, só o ícone da categoria; o nome fica no nome acessível "{categoria}: {carta}") e usam a mesma camada de hover/foco do tooltip (REQ-137), que passa a aceitar conteúdo além de texto (descrição + "Valor final"; carta completa). Os ícones são glifos provisórios até o autor entregar as artes. (20) Na T-139 (decidido pelo agente): o modal se chama "Cofre" e mostra, nesta ordem, o conteúdo do REQ-50 (slots, ouro, decks guardados) e a seção "Usar cofre" (REQ-52); "Fechar" e Esc equivalem a "Cancelar" e não fecham enquanto o lote está em envio; a linha "Expansões" (REQ-76) é capacidade, não conteúdo, e fica na ficha. (21) Na T-140 (textos e escopo aprovados pelo autor em 2026-12-01): os tooltips do REQ-150 cobrem as ações de zona do popover (inclusive as três opções do "Recuperar" e "Negociar") e "Encerrar a vez"; os botões internos dos painéis (evento, combate, mercado, ferreiro, cofre) ficam sem tooltip. Os textos ficam em `actionCatalog` (`src/ui/terms.ts`), sem números, porque custos e valores vêm do backend. Com o tooltip aberto, Esc fecha só o tooltip; o próximo Esc fecha o popover ou o modal (REQ-137).
- **D-78 — Arte das cartas pelo id (decisão do autor, 2026-12-01):** o frontend acha a arte de cada carta pelo id que já vem do backend: `{coleção}.{slug}` → `src/assets/cards/{coleção}/{slug}.webp`, carregadas em tempo de build (`import.meta.glob` do Vite, sem lib nova). O contrato não muda. Formato entregue pelo autor: WebP 512×768 (2:3), qualidade ~85, até ~150 KB; originais em `assets-src/cards/` (D-22). Vantagem: sem ida ao backend, testável já. Desvantagens aceitas: trocar uma arte exige novo build; cartas que compartilham arte precisam de arquivos repetidos. As artes de teste (`test-`) seguem a D-22. Na T-145: resolvedor em `src/ui/cards/cardArt.ts`; a imagem fica no `CardFrame` logo abaixo do nome, com largura máxima de 12rem (na mão, a largura da carta). *(T-145, 2026-12-01.)*
- **D-79 — Imagens pela URL do backend (FEAT-35, 2026-12-01):** substitui a resolução local da D-78 e dos arquivos de avatar do REQ-152: a carta e o avatar usam a `imageUrl` recebida num `<img>` comum; `null` ou falha ao carregar (`onError`) → o substituto (arte padrão "?" da carta, desde a spec 1.52, ou ícone da classe). Saem `src/ui/cards/cardArt.ts`, `src/ui/avatarArt.ts` e os `import.meta.glob` (não há arquivos em `src/assets/cards/` nem `src/assets/avatars/`). Envio por `multipart/form-data` num helper de `src/api/http.ts` (`FormData`, sem lib nova); consultas e mutações de imagens e avatares do editor ficam sob a chave `['editor']` (D-40), e as de avatar também invalidam a galeria de `GET /catalog/avatars`. O frontend não pré-confere tipo nem tamanho (o `accept` do campo é só sugestão). Vantagens: trocar arte sem novo build, uma imagem serve a várias cartas, uma fonte só. Desvantagem: sem o servidor de imagens no ar, a arte cai no substituto. No MSW, as URLs das fixtures apontam para SVGs de teste (D-22), sem decidir nada.
- **D-80 — Organização do laboratório (2026-12-02):** abas pelo padrão WAI-ARIA, com o estado em `?aba=` (`useSearchParams`, `replace`); os painéis de configuração ficam montados (ocultos com `hidden`) para guardar as edições, num só `<form>`. Grupos da aba "Valores do jogo", nesta ordem: **Partida e personagem** (`minPlayers` a `initialHandSize`); **Atributos padrão** (`defaultAttack` a `defaultReflection`); **Build e deck** (`minDeckSize`, `lockOneEssential`, `lockTwoEssentials`, `maxCopiesPerCard`, `lockSpecializationAdditional`, `lockSpecializationReinforcement`); **Combate** (`maxCombatCycles`, `combatEscapeThreshold`, `combatEscapePeakLoss`, `exhaustionPenaltyPercent`, `projectileAccuracyBonusPercent`, `areaDamagePercent`, `shieldProjectileDamagePercent`, `channelInterruptDamagePercent`, `elementAdvantageBonusPercent`, `elementDisadvantagePenaltyPercent`); **Recuperação, nocaute e fuga** (`recoverHealthPercent`, `recoverVigorPercent`, `recoverHandSize`, `escapeVigorPercent`, `knockoutHealthPercent`, `knockoutPeakLossPercent`, `knockoutVigorCapPercent`, `soloKnockoutGoldLossPercent`, `soloKnockoutWaitRounds`); **Missões e progressão** (`questBoardSize`, `maxOpenQuests`, `trialMinPeak`, `trialRandomEventTarget`, `trialCombatTarget`, `mentorBaseGoldCost`, `mentorRandomEventTarget`, `mentorCombatTarget`, `zoneQuestPeakGain`, `genericQuestPeakGain`, `bossPeakGain`, `dimensionCompletionPeakGain`); **Armazenamento e cofre** (`tcgFolderCapacity`, `inventoryCapacity`, `purseCapacity`, `vaultCapacity`, `vaultDeckSlots`, `vaultGoldCapacity` e as expansões, `vaultExpansionSlots` a `vaultGoldExpansionPricePercent`); **Mercado e boosters** (`singlesShowcaseSlots` a `boosterChanceLegendary`); **Ferreiro** (`repairBaseGold` a `artificerD20Bonus`); **Montarias** (`mountPriceCommon` a `mountFolderCapacity`); **Mapa** (`mapMaxAttempts`). Os 4 `ai*` ficam na aba "IA". Grupos e textos de ajuda ficam numa tabela em `src/lab/` tipada por chave (`Record<NumericKey, …>`), então chave nova sem grupo ou sem texto não compila. Os textos são do frontend (pt-BR, README II.4), redigidos pelo agente a partir da seção do README que rege cada valor (citada em comentário, sem copiar a regra) e **revisados pelo autor antes da tarefa fechar**; não calculam nada. Busca sem lib (`normalize("NFD")`). Barra fixa por `position: sticky` no rodapé; o `<form>` fica na barra e os campos dos painéis se ligam a ele pelo atributo `form` ("Métricas da IA", na aba "IA", tem formulário próprio e não pode ficar aninhada). Só os painéis de configuração ficam montados; "Catálogo", "Doação" e "Componentes" montam ao abrir. Vantagens: acha-se o valor por assunto ou nome; nada some ao trocar de aba; o contrato não muda. Desvantagens: os testes que conferem "nesta ordem" a sequência das FEATs mudam para a ordem dos grupos; os textos de ajuda precisam acompanhar mudanças do README.
- **D-81 — Mesa de coleções no editor (FEAT-36, decisão do autor em 2026-12-02):** a tela de coleções vira mesa + visualizador, e a edição vai para páginas próprias (REQ-164 a REQ-169). Arrasto, pan, zoom e divisor por Pointer Events e `wheel` com Ctrl, **sem lib nova**. Preferências em `localStorage`, validadas como `unknown` ao ler (valor inválido = padrão), sob as chaves `misadventures.editor.layout` (largura do visualizador) e `misadventures.editor.table.{collectionId}` (posições por id de carta, deslocamento, zoom). Isso não é estado do jogo nem regra: é arranjo do autor neste navegador. A posição não vai ao backend porque o autor escolheu "só posição na tela". Em vez da lista de resumos, a mesa precisa da **carta completa** e de filtros novos: o contrato ganha a FEAT-36 (lista de cartas do editor com `EditorCard` e os filtros `rarity`, `hasArt`, `subtype`, `classRestriction`). Antes disso, a mesa usa o MSW. Desvio do pedido: salvar uma carta **fica** na página de edição em vez de voltar à mesa, porque "Publicar" e "Duplicar" (REQ-23) pedem a carta salva e aberta; a volta é pelo link. Vantagens: a mesa mostra a coleção como ela é vista no jogo; a edição ganha a página inteira; a URL guarda aba, coleção e carta. Desvantagens: o arranjo não passa de um navegador para outro; os testes do REQ-19 e do REQ-20 que procuram a lista em botões mudam; uma coleção grande renderiza todas as cartas de uma vez (sem virtualização; se pesar, vira pergunta).
- **D-82 — Mesa compacta e ações rápidas (decisão do autor em 2026-12-03):** para abrir espaço à mesa, voltar ao laboratório, título e abas ficam num cabeçalho de uma linha, e a barra de ações fica logo abaixo (REQ-170). Ajudas viram popovers por clique (REQ-171), porque o tooltip de uma frase longa era difícil de ler; o texto da importação descreve o REQ-26 sem regra nova. "Organizar" (REQ-172) tem grade, pilhas por tipo e pilhas por raridade (escolha do autor; pilhas por situação ficaram de fora); organizar sobrescreve o arranjo guardado. O botão direito na mesa vira menu de ações rápidas com só "Editar carta" por ora, e a ampliação passa à carta do visualizador (REQ-173); teclado (Shift+F10) nos dois, escolha do autor. A roda sem Ctrl sobre a mesa rola o visualizador só com carta fixada, porque sem carta fixada o visualizador mostra a coleção e não há o que rolar de útil. Tudo sem lib nova e sem contrato novo. Vantagens: mesa maior, ajuda legível, arranjo rápido. Desvantagens: os testes do REQ-165 (ordem da barra, tooltip) e do REQ-168 (ampliar pela mesa) mudam; os rótulos das pilhas são temporários (somem ao mexer), para não guardar mais estado.
- **D-84 — Frame de carta PSX (2026-12-07):** um componente `CardFrame` em `src/ui/` com CSS próprio, abstraído da especificação técnica do autor (mantida em `docs/referencias/frame-de-carta-psx.md`): camadas, proporção, raridade, carrossel, vidro fosco e setas de zona como lá; partículas num `<canvas>` só para épica e lendária. A tabela de campos por tipo da especificação vira um adaptador `cardFace(card)` tipado por `Card['type']` com `switch` exaustivo; textos montados só com o que o backend manda (sem calcular). Substitui as faces atuais aos poucos, começando pelo Editor e pela mão. Vantagens: uma carta igual em todo lugar. Desvantagens: muitos testes de face mudam; partículas custam desempenho (desligadas com movimento reduzido e fora da tela).
- **D-85 — Animação com React Spring (escolha do autor, 2026-12-07):** `@react-spring/web` é a lib de animação e transição. Entradas, saídas, listas, sobreposições, painéis, paralaxe e a linha do tempo do evento usam ela; CSS puro só para efeitos contínuos simples (carrossel, brilho). Toda animação respeita `prefers-reduced-motion` (`useReducedMotion` da lib) e nunca bloqueia a entrada (README II.5).
- **D-86 — Arrastar e soltar com dnd-kit (autor, 2026-12-07):** `@dnd-kit/core`, `@dnd-kit/sortable` e `@dnd-kit/utilities` para listas reordenáveis (etiquetas, modificadores e equivalentes), com sensor de teclado. A mesa do Editor continua com Pointer Events (D-81).
- **D-87 — Componentes de formulário do Editor (2026-12-07):** `HelpBadge` ("?" com tooltip por foco e hover), `EditableList` (REQ-199/REQ-200), `StepperModal` (REQ-201), `OptionExplanation` (REQ-202) e `GlassPanel` ficam em `src/ui/` e são reutilizados nos formulários (REQ-205) e no Novo jogo. Textos de ajuda são do frontend (pt-BR), redigidos a partir da seção do README citada em comentário, revisados pelo autor.
- **D-88 — Mapa como tabuleiro (2026-12-07):** a peça de zona é um componente próprio da partida (não o `CardFrame`): o frame de carta continua no detalhe e na ampliação. A arte gira dentro da peça conforme a direção da zona na mesa para ficar na orientação de leitura; a peça e o grid não giram. Fichas de jogador com o avatar; sem avatar, inicial.
- **D-89 — Imagens da interface (2026-12-07):** imagens da UI ficam em `src/assets/`: `backgrounds/new-game.jpg`, `backgrounds/map-default.jpg`, `modifiers/frame.webp` e `modifiers/{attack,defense,accuracy,evasion,celerity,piercing,reflection}.webp` (nomes pelos identificadores do glossário). O ícone de modificador é a moldura com o ícone centrado por CSS e um véu fosco no centro. Os 12 avatares do autor são conteúdo da galeria (FEAT-35): os originais ficam em `assets-src/avatars/` e entram no jogo pelo Editor de avatares. A pasta `FIXES/` é apagada ao fim da revisão.
- **D-90 — Personalização do jogador e dados de classe (FEAT-39, 2026-12-07):** builds do Novo jogo ficam em `localStorage` (`misadventures.newGame.builds`, validado como `unknown`). Avatares e fundos enviados pelo jogador ficam no backend; o dono só passa a ser conferido com a FEAT-25 (o contrato já reserva `ownerId`). Uma "unidade" de atributo na build é uma cópia da básica padrão do atributo. Tamanho mínimo, trava e erros da build vêm de `POST /catalog/classes/:playerClass/build-check`; o frontend só soma as cópias para o contador. Afinidade em quatro níveis (`essential`, `high`, `medium`, `low`), textos do nível no frontend.
- **D-91 — Fundação da revisão (T-195, 2026-12-07):** `ModifierIcon` pega nome e frase do impacto de `termCatalog` (README 7.1), sem texto duplicado. `EditableList` é genérica: guarda só a ordem; o conteúdo do item e o editor com as validações do REQ-199 entram por `renderItem` e `renderEditor` (T-198). `StepperModal` não bloqueia o avanço: validar é de quem chama (T-199). A cópia das imagens veio de `FIXES/` (que segue até a T-212); o ícone de modificador usa `ponto-5-foto-004` como moldura. Nos testes, `src/testSetup.ts` desliga as animações do React Spring e simula `matchMedia`.
- **D-93 — Carta de atributo e mão (T-197, 2026-12-07):** (1) A ampliação do Editor mostra só a arte para todos os tipos: a face de atributo (fundo, ícone, lista de atributos) sai dela e continua só na pré-visualização e em "Dados completos". "Visualizar arte" é o segundo item do menu da mesa (depois de "Editar carta"), abre a mesma sobreposição do botão direito no visualizador e devolve o foco à carta da mesa. (2) A sub-linha da carta de atributo no frame passa de "Atributo · Básica" a "Atributo básico/sinérgico/aprimorado" (`attributeCardTypeLabels`, em `src/ui/labels.ts`); o título já era o nome. (3) **Mão:** a vaga (8rem × 6rem) não muda de tamanho ao passar o cursor ou o foco, então as vizinhas ficam onde estão; a carta sai da vaga, sem giro, em 16rem de largura (o frame precisa de mais de ~200px para caber título, sub-linha e vidro) e `keepInScreen` a desloca na horizontal só o necessário para ficar a 8px da borda da tela. (4) Corrigido o título sumido: a regra que escondia o rótulo "Mão (n)" (`.table-hand h3`) pegava também o título da carta; agora é `.table-hand > h3`. Vantagens: carta legível sem mexer no leque. Desvantagens: a carta ampliada cobre parte das vizinhas; o deslocamento mede o DOM ao entrar o cursor (não acompanha redimensionar com a carta já aberta).
- **D-94 — Etiquetas e modificadores (T-198, 2026-12-07):** (1) `TagsList` e `ModifiersList` ficam em `src/lab/editor/ListEditors.tsx` e usam `EditableList`; valem para equipamento e item (as etiquetas) até a T-202 replicar nos demais formulários. (2) Duplicidade de etiqueta compara **com** diferença de maiúsculas ("Espada" ≠ "espada"); o nome é aparado (`trim`). Vantagem: a chave da linha é o próprio nome; desvantagem: duas grafias parecidas passam. (3) Textos de erro dos modificadores, que a spec não fixa: "Escolha o modificador." e "Informe o valor do modificador (um número)."; o valor usa `parseNumber`. O seletor é um grupo de botões de rádio com o ícone (REQ-215), e o modificador já usado fica fora da lista. (4) Itens incompletos nunca entram na lista, então "Salvar rascunho" não depende mais de linha vazia. Erros do backend para `tags`/`modifiers` aparecem abaixo da lista com o caminho. (5) O aviso de leitor de tela do dnd-kit vai para `document.body` (`accessibility.container`), senão ele entrava no formulário como um segundo `role="status"`. (6) Testes antigos mudaram porque o REQ-199/REQ-200 trocou a interface: campos "Etiqueta n"/"Modificador n" e "Subir/Descer" viraram editor com "Confirmar" e a reordenação ficou com o `EditableList` (testada lá); o teste de "uma única arte" passou a filtrar imagens pelo nome "Arte", pois cada modificador agora tem ícone.
- **D-95 — Steppers do Editor (T-199, 2026-12-07):** (1) O fluxo em etapas de habilidade e efeito (`GuidedList`) passa a usar o `StepperModal`, em duas etapas, "Descrição" e "Configuração", cada uma numa `StepSection`. O modal é o `Modal` de `src/ui/` (portal no `body`), então o diálogo deixa de ficar dentro do formulário; "Cancelar" e "Aplicar" saem: "Fechar" (ou Esc) descarta e "Concluir" aplica. O modal de importação do JSON continua o antigo até a T-200. (2) `StepperModal` ganha `nextDisabled` (a validação segue de quem chama, D-91): Avançar e Concluir ficam desligados enquanto a etapa não está pronta. (3) "?" nos campos: um contexto (`src/ui/stepperContext.ts`) avisa os campos que estão num stepper; `TextField`, `SelectField` e `Choices` com `help` mostram o `HelpBadge` ao lado do rótulo (`StepperHelp`) e o parágrafo de ajuda vira só descrição acessível (`.stepper .lab-field-help`, oculto visualmente), de modo que `aria-describedby` não muda. Fora do stepper nada muda. (4) Ajudas novas, com exemplo: Nome e Texto da habilidade, Texto do efeito e "Habilidade executável" (diz o que muda marcada e desmarcada). As ajudas já existentes de Tipo de gatilho, custo, ativação e duração, Polaridade e Marcação ganham o "?". **Lacuna assumida:** os campos internos da configuração executável da habilidade (Forma, Alvo, ativação e demais) já existentes seguem sem ajuda, fora o que tinham; ficam para a T-200 e a T-202, que mexem nas mesmas seções. (5) Texto da habilidade passa a ser área de várias linhas; área do stepper com 12rem de altura, rolagem fina e sem alça (`resize: none`). (6) Foco: ao abrir, e a cada etapa, o primeiro campo de texto ou seleção (`Modal` ganha `initialFocus`); antes só o efeito fazia isso. (7) Cada campo com ajuda ganha uma parada a mais no Tab (o "?"). (8) Testes antigos mudaram porque a interface mudou: "Aplicar" virou "Concluir", "Cancelar" virou "Fechar", o `field` do teste procura no stepper aberto (o diálogo saiu do formulário), e os e2e usam `exact: true` onde "Ajuda: X" também casava com o rótulo X. Vantagens: um só padrão de etapas, ajuda visível sob demanda. Desvantagens: tooltip só aparece em foco ou hover; o Tab fica mais longo.
- **D-96 — Modal de efeito e ajuda da importação (T-200, 2026-12-07):** (1) A configuração do efeito fica em duas colunas (`.guided-split`, uma só abaixo de 48rem): a seção "Configuração" à esquerda e "Resumo do efeito" à direita, com o texto e o nome escolhido em cada parte; o resumo é só rótulo do que o autor escolheu, sem regra. (2) A explicação da opção usa `OptionExplanation` abaixo do seletor, com textos em `src/lab/editor/effectOptionHelp.ts` (do frontend, a partir do README 13.1 a 13.6 e B.Q2); cobre gatilho, custo, ativação, duração (inclusive "Enquanto estiver nesta zona"), marcação e polaridade. Os seletores internos das ativações (ex.: elemento, alvo) não têm explicação nesta tarefa. (3) A lista de efeitos já oferecia resumo, editar, remover, subir e descer (REQ-21) e não mudou. (4) O `<details>` de ajuda dá lugar ao botão "Como importar", que abre um modal com formato, exemplo gerado do próprio schema, o efeito sobre os itens existentes (acrescenta ao fim) e como os erros aparecem; vale também para habilidades. (5) Os rótulos dos tipos (`basicParts`) passaram de `ruleControls.tsx` para `effectOptionHelp.ts` (regra do react-refresh)., 2026-12-07):** `CardFrame` (`src/ui/CardFrame.tsx`, CSS da especificação em `docs/referencias/frame-de-carta-psx.md`) só apresenta; `cardFace(card)` (`src/ui/cards/cardFace.ts`) monta os campos da tabela da D-84 com `switch` exaustivo, e `FramedCard` junta os dois. `FullCard`, `DetailCard` e `useCardDetail` ganham `framed` (padrão `false`: as demais telas seguem com a face antiga até as próximas tarefas); o `CardFrame` antigo de `parts.tsx` continua para elas. Aplicado no visualizador do Editor e na mão (com o modal de detalhe). (1) **Sem raridade no contrato** (zona, evento, missão, dimensão): sem losangos e gemas neutras, nada inventado. (2) **Campos da tabela que o backend não manda** ficam fora (origem da missão, tipos de zona do evento, "MOV./INVENTÁRIO/PASTA" da montaria); o evento aleatório mostra "Evento aleatório" e a missão, "Missão de zona". (3) **Setas da zona:** o contrato só traz quantidade e forma; a face usa a orientação sem giro (1: cima; 2 retas: cima e baixo; 2 vizinhas: cima e direita; 3: cima, direita e esquerda; 4: todas). (4) **Carrossel** só começa quando o texto não cabe (mede ao entrar o cursor), nunca com movimento reduzido; o nome acessível da carta é "{título}. {sub-linha}". (5) **Partículas** com gerador determinístico (sem `Math.random`), só com movimento reduzido já conhecido como desligado e com a carta visível; `getContext` fica nulo no jsdom (`testSetup.ts`). (6) A área de rolagem do vidro não recebe `tabindex` (clique nela roubava o foco devolvido pelo modal; o Chromium já foca rolagens pelo teclado). (7) **Visualizador do Editor** (autor, 2026-12-07): frame e, abaixo, "Dados completos" recolhido com a face detalhada, para não perder preço, decks, estoque, receita e conclusão que o frame não comporta. Vantagens: uma carta igual nos dois lugares sem perder dados. Desvantagens: o Editor mostra a carta duas vezes; textos de ajuda e nomes do frame vêm só do que a carta traz (ex.: sem nomes do estoque).
- **D-97 — Ajuda do encantamento e dos efeitos do equipamento (T-201, 2026-12-07):** (1) No formulário de equipamento, o bloco de Encantamento (caixa, Slots, Tipo n, Refino mínimo n), Ajuste de preço e Coletada com fica num `HelpBadges` (o contexto do stepper fora do modal): os campos com `help` mostram o "?" ao lado do rótulo e o parágrafo vira só descrição acessível, como na D-95. `CheckboxField` e `ListField` (sem `summary`) também mostram o "?" nesse contexto. (2) Frases de abertura: "Define se este equipamento pode ser encantado no Ferreiro…" antes do Encantamento, e a lista de Efeitos do equipamento ganha "Efeitos próprios do equipamento: cada um diz quando ativa, o que custa, o que faz e por quanto tempo." (3) Os textos de Ajuste de preço (README 24) e Coletada com (README 12.6) são compartilhados com o formulário de recurso, onde aparecem como parágrafo; o "?" fora do equipamento fica para a T-202. O Ajuste de preço do atributo mantém o texto que já tinha. (4) Refino não entrou (o REQ-204 cita só encantamento e efeitos). (5) A ajuda entra no `aria-describedby` junto com o erro (como na D-95); por isso o teste do REQ-78 passou a conferir que a descrição **contém** o erro, e o e2e usa `exact: true` em "Tipo 1" e "Refino mínimo 1" (decisão do autor, 2026-12-07). Vantagens: mesmo padrão do stepper. Desvantagens: descrição acessível mais longa; Tab com uma parada a mais por campo.
- **D-98 — Replicação dos padrões nos formulários (T-202, 2026-12-07):** recorte escolhido pelo autor: só o que já tinha padrão equivalente. (1) **Listas de texto** (REQ-199): "Requisitos" do evento aleatório descritivo, "Coleções estendidas" e "Reprints" da dimensão usam `TextEntriesList` (`ListEditors.tsx`), com o editor de texto que a etiqueta já usava (`TextEntryEditor`): vazio e repetido são recusados, Enter confirma, Esc descarta; erros do backend dos itens aparecem abaixo da lista como "caminho: mensagem". Vantagem: o mesmo padrão em todos os textos; desvantagem: sai o campo de texto direto por item, e texto repetido não é aceito (a chave da lista é o texto). (2) **Seletores** (REQ-202): Raridade (item, atributo, montaria, equipamento), Categoria do item, Slot, Categoria e Comportamento do inimigo ganham a explicação da opção escolhida, em `fieldOptionHelp.ts` (README 24.3, 24.4, 5.1, 5.2, 18.3 e 19.6), tipada por `Record` do enum. Fora: Elemento, tipos de zona e demais seletores. (3) **Evento aleatório** (REQ-190): a seção "Regras executáveis" é sempre visível, com a caixa "Usar regras executáveis" e a frase "Marcado… Desmarcado…"; marcar cria as regras a partir dos requisitos em texto (como o botão fazia) e mostra requisitos executáveis, passos e limiar; desmarcar descarta tudo isso e volta à lista de texto. O botão "Configurar regras executáveis" sai; o formato gravado não muda. Vantagem: o caminho de volta, que o botão não tinha; desvantagem: desmarcar descarta o que foi montado, sem confirmação (o aviso fica no texto da seção). (4) **Fora do recorte** (não alterados): listas de objetos (inimigos, passos, decks, estoque), listas de seletores de atributo (atributos da carta e da classe), campos sem "?" no item, na zona, na montaria e na classe, e o formulário de classe. Os testes que usavam "Requisito 1", "ID da coleção n", a lista como grupo "Adicionar" e o botão foram reescritos para o novo padrão.
- **D-99 — Auditoria das requisições (T-203, 2026-12-07):** (1) O `QueryClient` do app tem `refetchOnWindowFocus: false` e `staleTime: Infinity`: um dado só é pedido de novo quando uma mutação o invalida. (2) Dados que mudam no servidor sem uma ação deste cliente declaram `staleTime: 0` e são pedidos ao remontar: saúde do servidor, lista de grupos, grupo e opções de criação. (3) As mutações do Editor invalidam também o catálogo (`['catalog']`), que mostra o mesmo conteúdo. (4) A doação do laboratório grava o `Party` devolvido no cache do grupo e marca os grupos como desatualizados sem novo pedido. (5) Chaves duplicadas: `['catalog','avatars']` e `['editor','avatars']` usam endpoints diferentes do contrato (`/catalog/avatars` e `/lab/content/avatars`) e nunca aparecem na mesma tela; ficam separadas. (6) "Voltar ao início" (REQ-211) fica na barra do laboratório, ao lado do menu; a confirmação vem do `useUnsavedGuard` das páginas de edição.

- **D-100 — Cabeçalho e controles da partida (T-204, 2026-12-08):** (1) **Painel digital:** não há fonte de sete segmentos entre os assets do autor, então os pontos de ação usam fonte monoespaçada grande, fundo escuro e brilho verde; o painel da rodada é o mesmo estilo, menor. Vantagem: nenhum asset ou dependência nova; desvantagem: parece "visor", não LED de verdade (troca simples quando o autor fornecer a fonte). Os textos "N pontos de ação" (com `Term`) e "Rodada N" continuam os mesmos; só "Vez de {nome}" sai do relógio (o status "Rodada N: vez de X." da área de status continua). (2) **Membros:** `<details>` nativo no cabeçalho, fechado de início, com a mesma lista (nome, "(host)", "(IA)", `aria-current` na vez) abrindo sobre o palco sem aumentar o cabeçalho. Vantagem: teclado e leitor de tela de graça; desvantagem: fechada, a lista sai da árvore de acessibilidade, então os testes abrem o acordeão antes. (3) **Modificadores:** `ModifierIcon` ganhou `value` (número no ícone e no nome acessível "Ataque: 6") e `detail` (parcelas e "Valor final" no fim do tooltip, REQ-151); a coluna da esquerda fica centralizada na vertical. (4) **Inventário e Pasta TCG:** grupo "Painéis do host", empilhado e alinhado à direita, acima dos equipamentos em uso (que a T-205 substitui); o recuo da borda é o do `.hud-body`, o mesmo da coluna de modificadores. (5) **"Encerrar a vez"** segue na região "A vez" (mesma árvore e mesmos testes) e flutua com `position: fixed` no canto inferior direito; em telas estreitas pode cobrir a ponta direita da mão. (6) E2e: o `.env.development.local` do autor desliga o MSW, então a suíte e2e roda com `VITE_USE_MOCKS=true` no ambiente.
- **D-101 — Equipamentos em uso (T-205, 2026-12-08):** (1) O visualizador do REQ-207 **substitui** a coluna da direita do REQ-148 (decisão do autor); a direita fica só com Inventário e Pasta TCG. (2) Fica no topo da gaveta, no lugar do antigo card de membros, com o nome acessível "Equipamentos em uso"; os 8 espaços aparecem sempre, na ordem do `EquipmentSlot`, como botões "{categoria}: {carta}" ou "{categoria}: vazio". (3) A silhueta é uma grade (acessório, cabeça, capa; arma, tronco, escudo; inferior; calçado) até o autor entregar a arte da silhueta; sem `imageUrl`, o espaço mostra o nome da categoria. (4) O popover resume a carta (nome, modificadores, habilidades e efeitos, nas linhas do adaptador da carta); espaço vazio não abre popover nem detalhe. O detalhe usa o frame PSX (REQ-196).
- **D-102 — Mapa como tabuleiro (T-206, 2026-12-08):** (1) O contrato não traz a rotação da zona na mesa (README 3.5 deixa a rotação ao gerador e só as setas chegam, já na direção da mesa); por isso a arte aparece sempre de pé, que é a orientação de leitura do D-88, sem campo novo no contrato. (2) A peça é o próprio botão da zona (REQ-34), marcado `data-piece`; arte ao fundo, título e setas por cima; textura de madeira em CSS até o autor entregar a arte. (3) A ficha guarda o texto "{nome} está aqui" fora da vista, para leitores de tela e para os testes do REQ-34; a inicial é a do nome do personagem. (4) Espaço entre zonas `--space-4` e inclinação da mesa 24°. (5) `MemberAvatar` sai de `PartySession` para um arquivo próprio, usado pela ficha.
- **D-103 — Evento em sobreposição (T-207, 2026-12-08):** (1) A sobreposição ocupa o **palco** no lugar do mapa (região "Evento em andamento") enquanto houver `randomEventEncounter`; a coluna de modificadores e a mão continuam onde estão, e o visualizador de equipamentos (REQ-207) sai da gaveta para a coluna esquerda da sobreposição. Vantagem: nenhum componente duplicado e nada novo bloqueia o resto do HUD; desvantagem: a gaveta fica vazia ao lado durante o evento. (2) À direita, o inventário do host é o mesmo do modal "Inventário" (com a lista de equipamentos e os controles de preparo permitidos pelo backend). (3) O verso da carta oculta é o próprio botão "Revelar carta" quando o backend permite revelar; sem permissão, mostra "A carta está oculta.". Estampa reflexiva em faixas duras de CSS até o autor entregar a arte. (4) A linha do tempo mostra as 4 fases do `EventPhase` (Antecipação, Encontro, Êxito, Revés), com `aria-current="step"` na fase do backend. (5) O "Resultado do último evento" continua no mapa, depois que a sobreposição fecha.
- **D-104 — Imagens leves sem contrato (T-208, 2026-12-08):** (1) `RemoteImage`, por onde passa toda arte vinda do backend, usa `loading="lazy"` e `decoding="async"`; ícones e artes locais pequenas ficam como estão. (2) "Listas longas não renderizam o que não está visível" é feito com `content-visibility: auto` na moldura da carta (`.ma-card-root`), cuja proporção fixa reserva o tamanho; sem lib de virtualização. Vantagem: zero dependência e vale para mão, inventário e catálogo; desvantagem: depende do navegador (Chromium e Firefox atuais suportam) e a árvore continua montada no React. (3) O uso de `thumbnailUrl` (FEAT-40) fica para quando o backend entregar o campo (T-212).
- **D-105 — Novo jogo em etapas (T-209, 2026-12-08):** (1) "Ajudantes de IA" (REQ-102) fica na etapa Identidade. (2) Não se avança com erro: Próximo (e o indicador) ficam bloqueados enquanto a etapa tem erro vindo do backend, e na etapa Classe até haver classe escolhida; editar qualquer campo encerra o erro do envio anterior. Erro do envio leva à primeira etapa com erro (name, characterName, avatarId, aiHelperCount e members → Identidade; playerClass → Classe; build → Build, com a `message`). (3) A build parte do `starterDeck` da classe; trocar de classe volta a ele; vai sempre no `POST /parties`, só entradas com cópias. "Criar grupo" só habilita com `build-check` aceito (`deckLockMet` e sem `issues`). (4) Os botões de atributo existem só para os de `standardBasics`; teclado: Enter soma, Delete tira. (5) A lista de builds salvas mostra só as da classe escolhida; nome único sem diferenciar maiúsculas; duplicar gera "X (cópia)". (6) Enviar avatar acrescenta o recebido à galeria em cache e o escolhe. (7) O REQ-29 mudou de lugar: "Modificadores base" ficam no card da etapa Build (REQ-215) e a lista "Deck pré-pronto" some (a build a substitui). (8) Ícone de atributo com arte pendente: moldura com a inicial (/assets).
- **D-106 — Configurações e fundo do mapa (T-210, 2026-12-08):** (1) A rota `/configuracoes` é um `Link` "Configurações" na tela inicial (navegação "Campanha", depois de "Novo jogo") e no modal "Menu" da partida; "Voltar" volta uma entrada do histórico (abertura direta: "Voltar ao início"). (2) Cada opção vai ao backend na hora (`PUT /player/preferences`), sem botão "Salvar"; a resposta vira o cache. A opção "Padrão" envia `mapBackgroundId: null`. (3) Imagem enviada (`POST /player/map-backgrounds`) entra na lista e já é escolhida, como o avatar do Novo jogo (D-105). (4) O palco do mapa (`MapStage`) tem o fundo da `mapBackgroundUrl` desfocado atrás das peças; sem URL, sem resposta ou com a imagem quebrada, vale `map-default.jpg` (D-89, via CSS). (5) A paralaxe move só o fundo (até 2% do palco, contra o cursor) e usa `useReducedMotion`; as peças não se movem, para a câmera (REQ-140) medir a posição real delas. O arrasto da câmera não entra na paralaxe.
- **D-107 — Editor da FEAT-39 (T-211, 2026-12-08):** (1) A afinidade tem uma seleção por atributo e o frontend não deduz os essenciais (o backend confere que só eles são `essential`; vantagem: nenhuma regra no frontend; desvantagem: o autor repete o que já marcou em "Atributos essenciais"). (2) Arte da classe e capa da coleção só escolhem imagens já enviadas (aba Imagens e o envio da carta); sem envio direto no formulário (escopo). (3) Textos em branco viram `null`. *(Escopo definido ao planejar a T-211.)*
- **D-108 — Revisão do autor de 2026-12-09 (FIXES):** (1) Ícones de forma e de recarga em `src/assets/abilities/` (`targeted`, `projectile`, `area`, `continuous`, `channeled`, `passive` e `recharge`, nomes pelos identificadores do contrato, em `.png` por causa do fundo transparente; os `.jpeg` entregues foram descartados). O ícone de ajuda fica em `src/assets/ui/help.webp`. Os 12 avatares da pasta são idênticos aos de `assets-src/avatars/` (D-89) e não foram copiados de novo. (2) A mesa do Editor usa o frame compacto (bordas, título e arte), porque o frame completo fica ilegível no tamanho de miniatura. (3) O pico vira um medalhão no canto; a recarga mostra o número sobre o ícone. (4) Na página de regras, o README é convertido com a lib `marked` (autorizada pelo autor em 2026-12-09) e mostra só a Parte I. Como o texto é nosso e passa pelo build, o risco de sanitização é baixo. (5) As tabelas reordenam as linhas por arraste (dnd-kit, D-86), e essa ordem é a salva; as colunas ficam fixas. (6) A citação do README dentro do tooltip é um link que abre o modal das regras. (7) A prévia da carta no formulário só apresenta o que foi digitado; nada é calculado. (8) Movimento por partes (REQ-227), registrado na skill `/tarefa` e no agente `ui-dev`. (9) Os "?" que abrem popover com conteúdo longo (ajuda da mesa, ajuda das ações da coleção) continuam abrindo no clique, porque o conteúdo não cabe num tooltip. *(Decisões do autor em 2026-12-09.)*
- **D-109 — Frame da carta (T-214, REQ-220):** (1) O adaptador `cardFace` entrega as habilidades em `abilities` (`AbilityBlock`: nome, "Poder {n}", texto, forma com rótulo e recarga = `cooldown` > 0) e as tira do `effectText`; vale para equipamento, montaria e inimigos do evento de combate. Habilidade sem `id` (texto antigo) vira bloco só com nome e texto. `abilityLine` continua para o `EquipmentViewer`. (2) A linha de modificadores usa o mesmo `Marquee` do título, que agora desliza de 0 a -50% (da direita para a esquerda). (3) Raridade e pico usam `Tooltip` num `span` focável com `role="img"` e o nome acessível ("Raridade: {nome}", "Pico mínimo: {n}"). (4) O `CardFrame.css` entra na lista de CSS carregado pelo Vitest para o teste ler o `@keyframes`. *(Decisões de implementação, sem pergunta ao autor.)*
- **D-110 — Carta de atributo e visualizador (T-215, REQ-221):** (1) O adaptador `cardFace` entrega `attributeIcons` (id e nome do atributo) e não entrega mais "Fornece", efeitos nem sabor da carta de atributo; o `CardFrame` os desenha numa coluna logo depois do cabeçalho, cada um com `Hint` (tooltip e nome acessível). O mapa de ícones passa para `src/ui/attributeIcons.ts`, usado também pelo `AttributeCard`. (2) No visualizador, o id vem antes da situação. (3) Sem "Dados completos", o Editor não mostra mais a face detalhada; os e2e que a liam (REQ-28, 48, 53, 72, 78, 83 e o trecho do visualizador do REQ-90/91) foram apagados, e os unitários seguem cobrindo esses dados. *(Item 3 decidido pelo autor em 2026-12-09; os demais são de implementação.)*
- **D-111 — Mesa do Editor (T-216, REQ-222):** (1) O `CardFrame` ganha a variante `compact`: só bordas, cantoneiras, título e arte; sem sub-linha, raridade, medalhão do pico, ícones de atributo e caixa de texto, para não haver elementos focáveis dentro da carta da mesa. Sem arte, o frame mostra a arte padrão (substitui a miniatura do REQ-192). O contorno da mesa (seleção e hover) continua por cima. (2) O menu de contexto é uma coluna flex. (3) O handler do MSW da coleção `fixture` passa a devolver só as fixtures do tipo pedido em `?type=`, como já fazia com as cartas criadas; antes, o e2e do REQ-169 só passava ao pegar o instante de carregamento. *(Item 3 decidido pelo autor em 2026-12-09; os demais são de implementação.)*
- **D-112 — Termos na caixa de texto (T-217, REQ-223):** (1) O catálogo de termos ganha `vigor` (README 7.2) e `power` (README 17), com texto curto tirado do README. (2) `splitTerms` só reconhece o nome do catálogo com a inicial maiúscula e como palavra inteira (não marca "poder" ou "sorte" da frase comum, nem plural). (3) `TermText` usa o `Tooltip` em portal, porque o tooltip absoluto do `Term` seria cortado pela rolagem da caixa de texto. Vale no texto das habilidades e no `effectText`; nome, poder e sabor da carta ficam sem destaque. *(Decisões de implementação, sem pergunta ao autor.)*
- **D-113 — Formulário da carta (T-218, REQ-224):** (1) A prévia é o `CardPreview`: monta a carta com o corpo que o formulário enviaria (`toInput` + `inputToCard`, validado por `cardSchema`) e a desenha em `FramedCard`; nada é calculado. Enquanto o formulário está incompleto (`toInput` nulo, como "Salvar rascunho" desabilitado) mostra "A prévia aparece quando o formulário estiver completo." em vez de uma carta parcial, porque o frame só aceita uma carta válida. (2) A prévia fica numa coluna `aside` à direita ("Prévia da carta", `position: sticky`), fora da região "Carta"; abaixo de 60rem desce para baixo do formulário. Não aparece no cadastro de missão/zona dentro do modal (`registrationCancel`). (3) A "Arte" (e "Enviar imagem") entra no `<form>`, logo antes dos campos do tipo; a miniatura com "Ampliar arte da carta" continua nela. (4) No equipamento, "Pico mínimo", "Restrição de classe", "Bloqueia escudo", "Ajuste de preço" e "Coletada com" ficam juntos, antes de Habilidades, Efeitos e Refino; "Encantamento" fecha o formulário. Esses campos usam o "?" em `HelpBadge` (tooltip). (5) Os "?" de "Salvar rascunho" e "Publicar" se chamam "Ajuda: rascunho" e "Ajuda: publicação" (não repetem o texto do botão), para os seletores por nome parcial dos e2e continuarem achando um só botão; os tooltips curtos que já envolviam os botões ficam. (6) `vitest.config.ts` passa a processar `CardPreview.css` para o teste ler a regra `sticky`. *(Decisões de implementação, sem pergunta ao autor.)*
- **D-114 — Tabela de listas (T-219, REQ-225):** (1) `ListTable` (`src/ui/`) é a tabela genérica: colunas por informação, coluna "Ações" ("Ver", "Editar", "Remover") que aparece com cursor ou foco na linha (opacidade, segue no DOM), alça "Reordenar {item} {nome}" com dnd-kit (mouse e teclado, D-86) e rolagem nos dois eixos (`region` com `tabindex=0`, cabeçalho fixo). "Subir" e "Descer" saíram. (2) "Remover" abre o `Popover` "Remover {item}?" com "Esta ação não pode ser desfeita.", "Confirmar remoção" e "Cancelar". (3) No `GuidedList` (Habilidades e Efeitos): "Ver" abre um modal só de leitura com as duas etapas num `fieldset` desabilitado; "Editar" abre o stepper de sempre; "Como importar" virou o botão "?" (nome acessível "Como importar", REQ-203) ao lado de "Importar JSON", antes de "Adicionar". (4) Colunas: Habilidades = Nome, Texto, Poder ("—" sem configuração executável); Efeitos = Texto, Gatilho, Custo, Ativação, Duração (mesmo texto do resumo do efeito). Forma e Recarga ficam para o "Ver". (5) Movimento (REQ-227): só entrada da linha (fade, `useSpring`, imediata com movimento reduzido); a saída foi omitida para a linha sumir na hora e os testes de remoção não esperarem animação. (6) O erro do servidor por item (REQ-191) vai na primeira célula e a linha o referencia por `aria-describedby`. *(Decisões de implementação, sem pergunta ao autor.)*
- **D-115 — Refino e encantamento em tabela (T-220, REQ-225):** (1) `TableField` (em `CardForm.tsx`) reúne `ListTable` (D-114), "Adicionar" e dois modais: "Adicionar/Editar {material|slot}" com os campos do item e "Cancelar"/"Concluir" (o item só entra na lista em "Concluir"; fechar descarta) e "Ver {item}" só de leitura (`fieldset` desabilitado). Os campos do modal têm o "?" (contexto do stepper). (2) Materiais do refino: colunas Material (identificador) e Quantidade; só o refino usa a tabela (`MaterialsField table`): Receita e Encantamentos de zona seguem em `ListField`. Slots: colunas Tipo (rótulo do tipo, "—" sem tipo) e Refino mínimo. (3) "Refino" abre com a frase "Define se este equipamento pode ser refinado no Ferreiro, até que nível e com quais materiais."; "Nível máximo", "Materiais" (no título da seção), "Material n" e "Quantidade n" ganharam "?" com o que são, README (5.1, 25.2) e exemplo; "Slots", "Tipo n" e "Refino mínimo n" mantêm os "?" da D-97, agora dentro do modal. (4) Erros do servidor: o da lista (`refinement.materials`) descreve o grupo; o do item (`…slots.0.minRefinement`) vai na primeira célula da linha, que o referencia por `aria-describedby`, e também no campo do modal. (5) "Concluir" não valida: o formulário segue bloqueando "Salvar rascunho" com item incompleto, como antes. (6) Os e2e passaram a usar `exact: true` em "Nível máximo" e "Quantidade 1" (o "?" ganha o mesmo prefixo do rótulo). *(Decisões de implementação, sem pergunta ao autor.)*

- **D-116 — Regras do jogo (T-221, REQ-226):** (1) `src/ui/rules/`: `buildRules` (marked) usa só a Parte I do README (de "# Parte I" a "# Parte II"); títulos de nível 2 e 3 ganham o id do GitHub (o mesmo dos links internos do README) e entram no sumário; a citação "24.3" acha o título que começa com esse número. O texto é carregado sob demanda (`RulesBody`, chunk próprio). (2) Âncoras do sumário e das referências cruzadas rolam dentro do texto, sem trocar a rota. (3) `splitRuleCitations`: "README 5.1, 7.3" e "README 24.3 e 24.4" viram um link por seção ("Regras 5.1"); citações do apêndice ("README B.Q2") ficam como texto. (4) Só o `HelpBadge` com texto (string) que cita seção vira popover por clique ("Ajuda: {rótulo}"); sem citação segue tooltip (REQ-199). O link fecha o popover e abre o modal "Regras {seção}"; Esc fecha o modal e o foco volta ao "?". (5) "Regras" fica depois de "Configurações" na tela inicial e no Menu da partida; `/regras` tem "Voltar" para `/`. (6) O `check-release-build` ignora o chunk `RulesBody-*.js`: é o texto do README, que cita "Laboratório" e "Editor de conteúdo" (escolha do autor em 2026-12-09, entre isso e trocar as palavras do texto).

- **D-137 — Nocaute e desfechos de combate (README B.26, 2026-12-16):** todo nocaute encerra os buffs temporários (README 20.2, item 4); o backend devolve `statuses` e `effectiveModifiers` já sem eles, então o frontend não muda nada no nocaute. Coisa boa e coisa ruim do combate ficam opcionais; a forma "sem desfecho" é `text: ""` e `steps: []` (CONTRATO 1.92). O conteúdo de teste `02_eventos_combate.json` perdeu o passo `removeBuffs` das 33 coisas ruins que o usavam; 20 ficaram vazias. *(Decisões do autor em 2026-12-16: todo nocaute, só buffs, só os temporários, desfechos opcionais.)* Implementação (T-252): "desfecho vazio" é texto em branco (só espaços conta) e sem passos; `isEmptyOutcome` (`src/ui/cards/outcome.ts`) decide em `CombatEventFace`, `CombatEventCard` e `EventOutcomes`. No formulário, texto preenchido sem passos definidos continua gravando só `{ text }`; em branco sem passos grava `{ text: "", steps: [] }`; em branco com passos segue para o backend responder `CONTENT_INVALID` no campo. A prévia do combate não coloca "…" nos desfechos em branco. O relatório de combate só tinha a carta quando ela já estava no catálogo carregado por outro motivo: `cardIdsOf` passou a incluir `lastCombatResult.cardId` (correção do REQ-253, necessária para o relatório mostrar o desfecho). *(Decisões de implementação.)*
- **D-138 — Selo sobreposto nos ícones compostos (REQ-256, 2026-12-16):** os emojis provisórios de dois símbolos (D-133) passavam da largura do encaixe e empurravam os vizinhos; o cabeçalho também não cedia espaço ao título na prévia. O segundo símbolo vira selo no canto do encaixe, como nos desenhos de `docs/ICONES-DE-COMBATE.md` ("flecha atravessando a mira"). Quando as artes chegarem, cada conceito vira uma imagem só e o selo sai. *(Decisão do autor em 2026-12-16; alternativa descartada: só o primeiro emoji.)* A diferença de ícones entre a grade e a prévia vinha do tipo de inimigo do rascunho ainda não salvo; conferir na T-253 e, se não for, tratar como defeito.
- **D-139 — Ícones do inimigo na linha do nome e termos do popover (REQ-257, 2026-12-16):** os ícones saem do cabeçalho e ficam na linha do nome do inimigo, com a vida primeiro. Os rótulos do popover usam os textos do glossário em vez dos textos próprios com exemplos, para que o mesmo termo tenha uma explicação só. Entram no glossário `creature`, `enemyCategory`, `element`, `usesPerTurn`, `abilityTarget` e `behavior`, com textos propostos pelo agente e aprovados pelo autor. Cada habilidade vira uma ficha de duas colunas, porque uma tabela com uma coluna por campo não cabe na largura do popover. *(Decisões do autor em 2026-12-16.)*
- **D-140 — "Vez" como termo e popover horizontal (REQ-258, REQ-259, 2026-12-16):** (1) A entrada `turn` do catálogo de termos usa só as formas "vezes suas" e "vez sua", sem o nome solto "Vez", para não marcar "duas vezes" ou "na vez dele"; "aumenta em N" fica sem destaque porque é prosa livre de cada carta. Tooltip proposto pelo agente e aprovado pelo autor. O contrato já tem Vez = `turn` (§2.1): sem mudança. (2) O popover de informações vale para todas as cartas com até 60rem e duas colunas só onde há duas partes naturais (evento de combate: evento | inimigo; equipamento: dados | habilidades), com volta a uma coluna abaixo de 48rem. Referência do autor: captura "ponto001.png". *(Decisões do autor em 2026-12-16.)*
- **D-141 — Legibilidade dos desfechos (REQ-260, REQ-261, 2026-12-16):** (1) os modificadores ficam mais claros por filtro CSS (brilho, contraste e contorno claro), sem gerar imagens novas, onde o glifo fica sobre fundo escuro. (2) `drawCards` troca a seleção de atributo (D-136) pelo ícone do "Baralho de atributos", para deixar claro de onde se compra; `searchAttribute` continua com a seleção. (3) "deck de recompensas" vira termo do catálogo (`rewardDeck`); texto proposto pelo agente e aprovado. (4) Seta vermelha só na perda de montaria. (5) Vigor ampliado só nos efeitos, porque a imagem tem muita margem transparente. (6) O tooltip de categoria sai só do subtítulo do evento de combate, onde o subtítulo é o inimigo. O contrato já tem `rewardDeck` (§2.2): sem mudança. *(Decisões do autor em 2026-12-16.)*
- **D-142 — Ajustes do combate e dos desfechos (REQ-262, 2026-12-16):** (1) "recompensa(s) da zona" vira forma do termo `rewardDeck`, sem termo novo. (2) O "ícone dracônico duplicado" não é defeito: o inimigo tem tipo Dracônico e elemento Dracônico; os dois ficam, e os rótulos "Tipo:"/"Elemento:" os distinguem. (3) A fileira não tem ícone de categoria; os rótulos seguem "Propriedade: valor" sem o nome do inimigo. (4) "Compre 1 carta." é texto do autor: o frontend não o reescreve; o prompt de geração (`docs/PROMPT-GERACAO-DE-CARTAS.md`) passa a pedir "Compre N carta(s) do deck de atributos", a fixture de teste muda e "deck de atributos" vira termo (`attributeDeck`); cartas já criadas o autor reedita. Tooltip proposto pelo agente. (5) Índice "#n" só na face. *(Decisões do autor em 2026-12-16.)*
- **D-143 — Ícone do deck de recompensas (2026-12-16):** (1) O passo `drawRewards` mostra o ícone do autor (`reward-deck`; original `assets-src/resources/recompensa.webp`) no lugar da pilha em CSS, decorativo, no tamanho dos ícones de recurso. Fica fora do `resourceCatalog` e sem tooltip próprio até o autor escrever as quatro partes (REQ-249). (2) O efeito em texto só fica centralizado quando está sozinho no bloco; com outros elementos, segue o espaço da lista. *(Decisão do autor em 2026-12-16; devlog 374.)*
- **D-144 — Leitura do equipamento (2026-12-17, com o autor):** (1) O refino continua dando bônus só ao modificador principal (README 25.2): sem mudança de regra nem aviso de backend. (2) O frontend acha o número com sinal no texto livre do efeito só para pintar; não calcula nada. Vantagem: menos texto e leitura imediata. Desvantagem: qualquer número com sinal do texto é pintado, mesmo que não seja o valor modificado. (3) Singular/plural na frase de classes. (4) Materiais reusam a miniatura das recompensas; isso também corrige o id que aparecia no Editor (o `CardName` só lê o catálogo publicado). (5) Organização: T-261 (textos), T-262 (materiais), T-263 (visual). *(Decisões do autor em 2026-12-17.)*
- **D-136 — Ícones de descarte e de seleção de atributo (2026-12-16):** imagens do autor `discard` (ações de descarte em geral) e `attribute-select` (compra de cartas ou escolha de cartas específicas do deck de atributos). Os originais saem de `docs/images/` para `assets-src/actions/` e as cópias, já em WebP, ficam em `src/assets/actions/`, sem conversão (D-22). Entram no `ResourceIcon` e na tabela do REQ-247: `drawCards` e `searchAttribute` passam para seleção; `discardHandCards` e `millDeck` usam descarte. Como só aparecem dentro de efeitos, o tooltip é o texto do efeito (REQ-247) e o REQ-249 não muda. *(Pedido do autor em 2026-12-16; mapeamento aprovado pelo autor em 2026-12-16.)* Implementação (T-251): em vez de entrar no `ResourceIcon`, que exige as quatro partes de ajuda do REQ-249, os dois ícones ficam num catálogo próprio (`src/ui/actionIcons.ts`) e num novo tipo de glifo `action` do `EffectIcons`. Os nomes acessíveis são "Descarte: −n" e "Seleção de atributo: +n". Para o e2e, a carta de teste "Carroça na estrada" (`executableEventFixture`, não é cópia do backend) ganhou em "Coisa boa", depois do ouro, o efeito "Descarte 1 carta da mão.". *(Decisões de implementação.)*
- **D-135 — Carrossel de inimigos (REQ-254, 2026-12-16):** com vários inimigos, a carta mostra um por vez para ficar menos confusa. Giram só o bloco do inimigo e a fileira de ícones do canto; o resto fica fixo. Carrossel infinito com setas sobre as laterais da moldura. A posição mostrada é estado local de exibição; nada vai ao backend. Corrige junto o ícone de Vigor da grade, que aparecia deslocado. *(Decisões do autor em 2026-12-16.)* Implementação (T-250): o `FramedCard` guarda a posição e passa ao `CardFrame` só a fileira do inimigo visível e as setas (`enemyCarousel`), e ao `CombatEventFace` o índice e a direção. As setas ficam no meio da altura da carta, sobre as faixas laterais da moldura, porque o corpo rola e a altura do bloco muda; o modo compacto não tem setas. Trocar de carta na prévia guarda a posição pelo resto da divisão pelo número de inimigos. O Vigor não tinha o tamanho do encaixe: a imagem do `ResourceIcon` tem 2.5rem por padrão e saía da linha; na grade ela passa a ocupar o encaixe de 1.4em. Os testes do REQ-252 que esperavam os dois inimigos ao mesmo tempo foram alinhados ao REQ-254. *(Decisões de implementação.)*
- **D-134 — Carta de combate no painel (REQ-253, 2026-12-16):** segue o padrão do evento aleatório (REQ-245): durante o encontro, a carta fica no painel sem desfechos; no relatório, ela mostra o desfecho da `resolution`. O `CombatReport` passa a receber o mapa de cartas do catálogo, como o `RandomEventPanel`. O mapeamento resultado → desfecho é só de exibição (D-133). Contrato sem mudança. *(Aprovada pelo autor em 2026-12-16.)* Implementação (T-249): o relatório só mostra a carta quando `cards.get(result.cardId)` é uma `combatEvent`. No chefe final, o `cardId` do resultado é a carta de Dimensão, então o relatório segue sem carta. O catálogo do MSW (cópia do backend) não tem a carta de combate comum dos fixtures, por isso o relatório com carta fica coberto só pelos unitários; o e2e cobre o painel e o chefe final. Na grade de modificadores (REQ-252), a fonte ficou 15% menor e o nome não quebra no meio (reticências se ainda faltar espaço), porque na carta do painel os nomes quebravam. *(Decisões de implementação.)*
- **D-133 — Carta de combate no layout do evento aleatório (REQ-252, 2026-12-15):** (1) O corpo da `combatEvent` reaproveita a estrutura e os estilos do `RandomEventFace`, incluindo o `OutcomeBlock`. A carta recebe `view` e, in-game, o `resolution` do combate (`victory`, `defeat` ou `escaped`, CONTRATO). O mapeamento resultado → desfecho é só de exibição. (2) Com vários inimigos, há um bloco e uma fileira de ícones por inimigo. (3) A grade sempre mostra os 7 modificadores, e o Vigor entra quando não for nulo. (4) No canto, cada tipo tem seu ícone e o elemento aparece ao lado. Só a base da vida tem número. (5) Os ícones usam emojis provisórios de `docs/ICONES-DE-COMBATE.md` até a entrega das artes do autor (Constituição 10). (6) O subtítulo "Criatura · Categoria" continua como está. *(Decisões do autor em 2026-12-15.)* (7) Implementação (T-247): `CombatEventFace` em `src/ui/cards/`; `OutcomeBlock` e a entrada em cascata (`EventFaceBlocks`) saíram do `RandomEventFace` para as duas faces; `AbilityBlockView` exportado do `CardFrame`. O `FramedCard` recebe `combatResolution`. Hoje nenhum painel mostra a carta de combate in-game (o `CombatPanel` não usa a face), então a visão in-game fica coberta só pelos unitários; ligar ao painel não está no escopo. O Vigor da grade usa o ícone de recurso `vigor`. *(Decisões de implementação.)* (8) T-248: as fileiras de ícones ficam dentro do cabeçalho, à direita do título (o título rola quando não cabe; o cabeçalho cresce uma linha por inimigo), e a vida aparece como "Vida 58", sem dois-pontos, também depois do nome do inimigo. *(Decisões do autor em 2026-12-15.)* Os emojis ficam em `src/ui/enemyIcons.ts`, e `cardFace` monta `enemyIcons`. Na grade, o número sobre o ícone do modificador fica oculto, porque o valor já aparece na coluna (o nome acessível continua "Ataque: 2"). *(Decisões de implementação.)*
- **D-132 — Regras executáveis dos eventos no padrão do `GuidedList` (REQ-251, 2026-12-15):** (1) As cinco listas (requisitos, coisa boa e coisa ruim do evento aleatório; vitória e derrota do evento de combate) trocam o `ListField` pelo `GuidedList`. "Recompensas" da missão (REQ-233) não muda. (2) Etapas: requisito = Descrição → Configuração; passo = Tipo → Configuração. (3) Colunas: requisitos = Identificador, Texto, Tipo, Detalhe; passos = Tipo, Detalhe. (4) Resumo à direita com os campos preenchidos, mesmo texto da coluna Detalhe. (5) "Ver", "Importar JSON" e "Como importar" iguais aos de Habilidades e Efeitos. *(Decisões do autor em 2026-12-15.)* (6) Implementação (T-246): `UnionControl` ganhou `part` (`type` ou `fields`) para separar o seletor do tipo dos campos dele no passo; o requisito mostra os dois juntos na Configuração. "Avançar" na primeira etapa exige identificador e texto não vazios (requisito) ou o tipo escolhido (passo); "Concluir" exige o item válido no esquema do contrato. A coluna Detalhe e o resumo vêm do mesmo `detailEntries`, que só formata os valores digitados (tipos e opções pelo mesmo mapa de rótulos do formulário). A reordenação por arraste é a do `ListTable` (REQ-225), já coberta lá. Sem verificar unicidade do identificador (o servidor valida). *(Decisões de implementação.)*
- **D-127 — Catálogo de recurso (T-241, 2026-12-15):** (1) Os nomes e as quatro partes ficam em `resourceCatalog` (`src/ui/resourceIcons.ts`), não no `termCatalog`: lá a descrição é obrigatória e alimenta o `Term`. Vigor e Pontos de ação reaproveitam nome e descrição do `termCatalog`; Ouro, Vida, Pico, Movimento extra e Baralho de atributos ficam só com o nome até a T-244. (2) `ResourceIcon` aceita `help` para as quatro partes (o padrão vem do catálogo). (3) A seção "Componentes" do laboratório (REQ-07) não existe mais no código; não foi recriada. A T-241 é verificada pelos testes unitários e aparece no produto a partir da T-242. (4) Originais em `assets-src/resources/` com os nomes do autor; a pasta `FIXES/` foi apagada. *(Decisões de implementação.)*
- **D-128 — Ícones nos efeitos (T-242, 2026-12-15):** (1) O mapeamento ação → ícone fica em `src/ui/effectIcons.ts` (função pura, só formata os valores recebidos) e o desenho em `src/ui/cards/EffectIcons.tsx`, com as classes `.resource-icon*`. Não usa `ResourceIcon` porque o tooltip aqui é o texto do efeito, não o do recurso. (2) Um passo que vira ícone mostra sempre os ícones, mesmo quando o texto do efeito repete a descrição do desfecho; o ocultamento do passo repetido (devlog 340) vale só para o efeito em texto. (3) Modificadores usam o glifo sem a moldura do `ModifierIcon`; os glifos foram para `src/ui/modifierIcons.ts`, compartilhados. (4) Valor zero recebe "+0" e fica sem seta. Efeito sem ação ou com lista de mudanças vazia fica em texto. (5) `executableEventFixture` ganhou um passo `effect` (`gainGold` 5) na "Coisa boa" para os e2e. *(Decisões de implementação.)*
- **D-131 — Formas alternativas de termo (2026-12-15):** uma entrada do catálogo de termos pode listar outras formas que também ganham destaque, com o mesmo tooltip. Só `round` usa esse recurso (rodada, rodadas, Rodadas); os demais continuam só com a inicial maiúscula, para não marcar "sorte" ou "poder" numa frase comum. "Limiar de fuga" entra no glossário do contrato (`escapeThreshold`). *(Decisões e textos aprovados pelo autor em 2026-12-15.)*
- **D-130 — Textos dos tooltips de recurso (T-244, 2026-12-15):** o autor aprovou os textos das quatro partes dos sete termos, gravados em `resourceCatalog` (`src/ui/resourceIcons.ts`). Com todos completos, `help` passa a ser obrigatório e saem o fallback (descrição ou só o nome), o campo `description` e a prop `help` do `ResourceIcon`, que só serviam à transição. O nome "Baralho de atributos" fica como está. *(Decisão do autor e de implementação.)*
- **D-129 — Ícones de recurso na interface (T-243, 2026-12-15):** (1) `ResourceIcon` ganhou `inline` (pequeno, rótulo ao lado); sem rótulo, o nome acessível é só o do recurso e o texto ao lado não muda. (2) A faixa de status usa `ResourceIcon` com o valor como rótulo (nome acessível "Ouro: 5", como antes), então o tooltip passou a ser o do REQ-249: nome e, até os textos do autor, a descrição do termo. (3) `requirementResource` (`src/ui/resourceIcons.ts`) escolhe o ícone dos requisitos `payGold`, `spendVigor` e `minimum` de Pico ou Vigor; aparece na carta (in-game) e na lista de progresso. (4) No cofre, o ícone fica logo depois da legenda "Ouro", para não mudar o nome do grupo. (5) Vida usa o ícone de Vida nas partes do combate ("PV"). *(Decisões de implementação.)*
- **D-126 — Ícones de recursos (2026-12-15):** (1) Imagens do autor: `gold`, `health`, `peak`, `vigor`, `action-points`, `move-bonus`, `attribute-deck`, `positive` e `negative`. Os originais ficam em `assets-src/resources/` e as cópias, já em WebP, em `src/assets/resources/`, sem conversão. A pasta `FIXES/` sai da raiz. (2) Um componente `ResourceIcon` no padrão do `ModifierIcon` (REQ-215), com o `Tooltip` existente. (3) O reuso dos ícones de modificador, atributo e tipo de carta (tabela do REQ-247) foi aprovado pelo autor. (4) Um efeito com uma ação sem ícone fica inteiro em texto, para não esconder parte dele no tooltip. (5) Seta de ganho ou perda só em ganho ou perda clara. Valor fixado (`=`), multiplicador (`×`) e ações sem número ficam sem seta. (6) As ações de combate e de elemento (`effectDamage`, `enemyModifierFlat`, `defeatEnemy`, elementos etc.) e as restantes ficam em texto. *(Decisões do autor em 2026-12-15: formato ícone + valor com o texto no tooltip, telas do REQ-248, textos do REQ-249 escritos pelo autor e o reuso.)*
- **D-125 — Carta de evento aleatório em duas visões (T-240, 2026-12-14):** o `RandomEventCard` recebe `view: 'edit' | 'inGame'` e, in-game, o `result` do encontro; o mapeamento resultado → desfecho visível é só de exibição (o backend decide o resultado). O ícone de símbolos quaisquer é CSS próprio (sem arte do autor); os atributos específicos mantêm a arte com "× n".
- **D-124 — Lados das setas (T-228, 2026-12-09):** `ZoneCard.arrowSides` (obrigatório, CONTRATO v1.84) é a única fonte do desenho: a prévia e o editor usam os lados gravados, sem inferir pela quantidade e forma. O editor guarda os lados no formulário (sai o estado local), grava na ordem fixa e deriva `connectionArrows` e `arrowLayout` deles; Zona Urbana grava os quatro. `directionSchema` passa a ser definido em `catalog.ts` e reexportado por `parties.ts`, para evitar importação circular.
- **D-117 — Revisão do autor de 2026-12-09 (segunda pasta FIXES):** (1) As setas de conexão passam a gravar os lados escolhidos no contrato (escolha do autor, entre isso, só quantidade e forma, ou prévia igual ao editor sem salvar); o gerador continua girando a carta (README 3.5). Feita pela `/contrato` na T-228, com Aviso de backend. (2) O modal de habilidade ganha quatro etapas (escolha do autor, entre isso e uma etapa com seções). (3) O id da coleção fica ao lado do nome, com "Copiar id" (escolha do autor). (4) Uma tarefa por vez, com parada (escolha do autor). (5) A mesa deixa de mostrar o título (altera a D-108 (2)). (6) As imagens da revisão ficam em `docs/visual-references/correcoes-editor-2026-12-09/`. *(Decisões do autor em 2026-12-09.)*
- **D-118 — Frame e ícones de ajuda (T-222, REQ-228):** (1) O "?" sumia porque `.lab-editor button` dava padding e borda ao botão de 1,5rem; `.lab-editor button.help-badge` zera os dois. (2) A cópia do letreiro usa a mesma tag do texto (`h3` no título), com `aria-hidden`; antes era `span` e herdava outra fonte da regra `.lab-editor h3`. (3) `cardFace` manda `standardArt` (os atributos da carta) para toda carta de atributo com `imageUrl: null`, de qualquer tipo; o frame mostra o fundo padrão com os ícones no centro. (4) O frame compacto não tem cabeçalho; o nome segue no `aria-label` do `article`. (5) O Vitest passa a ler `EditorPage.css` com `?raw`. *(Decisões de implementação, sem pergunta ao autor.)*
- **D-119 — Erros legíveis (T-223, REQ-229):** (1) `fieldPathLabel` (`src/lab/editor/fieldPaths.ts`) troca o caminho por nomes em pt-BR separados por "›", com índice contando de 1 ("Refino › Material 1 › Carta"); segmento sem nome vira texto legível ("innerValue" → "Inner value"). (2) O detalhe do toast é a `message` de `details` (se distinta do título) seguida de uma linha "Nome: mensagem" por campo. (3) O campo do formulário mostra só a `message`, também nas linhas de lista. Os testes que fixavam `modifiers.1.value: …` foram atualizados à nova regra. *(Decisões de implementação, sem pergunta ao autor.)*

- **D-120 — Telas de criação divididas (T-224, REQ-230):** (1) `.lab-card-detail` vira duas colunas iguais (`repeat(2, minmax(0, 1fr))`), campos à esquerda e a prévia fixa à direita, em todos os tipos; abaixo de 60rem (tela estreita, REQ-192) as colunas empilham. A prévia continua fora do cadastro dentro do modal de zona (`registrationCancel`, D-113). (2) `previewInput` (`cardFormValues.ts`) escolhe o corpo da prévia, na ordem: o formulário como está; o formulário com provisórios ("Sem título", `sem-id`, primeira opção das escolhas obrigatórias, `1` nos números obrigatórios, um inimigo provisório no evento de combate); e, se ainda não formar uma carta válida, sem as listas incompletas (habilidades, efeitos, modificadores, refino, encantamento, receita, inimigos, regras executáveis do evento). Cada candidato só vale se passar no `cardSchema`; os provisórios nunca são enviados (Salvar/Publicar seguem usando `toInput`). (3) "A prévia aparece quando o formulário estiver completo." fica só para o caso sem carta possível. *(Decisões de implementação, sem pergunta ao autor.)*
- **D-121 — Modal de habilidade em quatro etapas e "Ver" de leitura (T-225, REQ-231, REQ-232):** (1) `GuidedList` ganha `steps` (padrão Descrição e Configuração, usado pelo efeito) e `view`; a habilidade usa "Descrição", "Uso", "Números e custo" e "Efeitos". "Avançar" exige a habilidade válida a partir da etapa "Uso". Em "Uso" ficam executável, identificador, forma, a liberação da canalizada, alvo, momento de uso e a duração da Contínua; em "Números e custo", poder, recarga, usos por turno, elemento e o custo da habilidade (`EffectPartControl` de custo, origem equipamento, com "Sem custo"). (2) "Limpar" (decidido com o autor) zera os custos do efeito e fica em "Custos do efeito n" quando há custo; "Remover" apaga o efeito e fica no fim do bloco da ativação em "Efeitos". (3) Os textos das opções de forma, alvo, momento de uso e elemento vêm de `abilityOptionHelp.ts` (README 16.1, 17.1, 17.2 e 17.4; o do elemento é genérico, sem repetir a tabela de vantagens). (4) `ReadOnlyFields` (`src/ui/`) mostra o rótulo e o valor logo abaixo; "Ver" usa as colunas da tabela (material e slot) ou `view` (habilidade e efeito). (5) A tabela do `ListTable` passa a `inline-size: max-content` e as células a `max-inline-size: 24rem` com quebra. *(Decisões de implementação; só "Limpar" foi perguntada.)*
- **D-122 — Missão de zona em tabelas (T-226, REQ-233):** (1) "Etapas da missão" usa `TableField` (colunas Tipo, Texto e Destino) e "Recompensas" também, pelo `EventRuleList` com `quest` (colunas Tipo de passo e Detalhe); "Adicionar" e "Editar" abrem o modal com o tipo e os campos complementares. (2) Os textos ficam em `src/lab/editor/questHelp.ts` (README 21.1, 21.2, 3.4 e Apêndice A, "Pico por fonte"); o texto da opção escolhida vem de `explanations` e cada campo complementar tem "?". O "?" do "Resumo" fica ao lado do rótulo. (3) O `Modal` (`src/ui/overlays`), aberto de dentro de um `<dialog>` modal nativo (ex.: "Cadastrar missão" na zona), passa a ser montado dentro dele; no `body` ficaria por baixo da camada do topo, sem receber cliques. (4) Auditoria dos "?": seguem sem "?" no título "Inimigos", "Passos da vitória" e "Passos da derrota" (evento de combate), "Requisito", "Cartas do prêmio máximo" e "Inimigos do chefe final" (dimensão) e as cartas dos decks da zona; ficam para uma tarefa própria, porque os textos citam regras que o autor aprova. *(Decisões de implementação; nenhuma pergunta.)*
- **D-123 — Id da coleção visível (T-227, REQ-234):** (1) "Seletor" é a lista do campo "Coleção": cada opção traz o id em `<code>` depois das contagens. "Painel" é o visualizador da coleção (sem carta escolhida) e "cabeçalho" é o título da página da coleção; os dois têm o id e "Copiar id". (2) "Copiar id" usa `navigator.clipboard` e avisa "Id copiado." (ou "Não foi possível copiar o id.") numa região `aria-live` (não `role="status"`, que colidiria com o status da tela). *(Leitura do autor pendente: se "painel" era outra área, ajustar.)*

## 4. Tarefas

Cada tarefa pertence a uma FEAT do [`ROADMAP.md`](ROADMAP.md). As tarefas de uma FEAT nascem quando ela é planejada.

**FEAT-01 — Esqueleto técnico (lado frontend)**

- [x] **T-01 — Ferramentas de qualidade** (D-05, D-11, D-12). Instalar Prettier, Vitest e Playwright (com o navegador Chromium); criar os scripts `typecheck` (`tsc -b`), `test` (`vitest run`), `test:e2e` (`playwright test`), `format` e `format:check`; configs mínimas; `.prettierignore` sem `docs/`. Antes de instalar, perguntar ao autor se autoriza os utilitários de teste de componentes (`@testing-library/react` e um ambiente DOM). Como verificar: os cinco scripts rodam sem erro num projeto ainda sem testes.
- [x] **T-02 — Guarda de `src/`** (D-08). Aplicar as restrições pelo ESLint sem plugin novo. Verificar com `npm run lint` e uma violação temporária de `Math.random()` em `src/`.
- [x] **T-03 — Esqueleto do app** (D-04, D-07, D-10, P-01). Resolver a P-01; instalar TanStack Query, React Router DOM e MSW; criar as pastas de 3.2; provider de consultas; rota inicial; inicialização do MSW só no dev com `VITE_USE_MOCKS=true`; remover o conteúdo de exemplo do template do Vite. Como verificar: `npm run dev` abre a rota inicial sem o conteúdo do template; com `VITE_USE_MOCKS=true` o console mostra o MSW ativo; `npm run build` não contém código do MSW.

- [x] **T-04 — Consumo do `GET /health` na rota inicial** (REQ-01; CONTRATO v0.4 §3 FEAT-01; D-01, D-10, D-14). Em `src/api/`: tipo `HealthResponse` + schema Zod, chamada HTTP com base em `VITE_API_URL` que valida a resposta (dado entra como `unknown`) e converte o envelope de erro §1.4, e a consulta `useHealth` (TanStack Query). Em `src/mocks/`: handler de `GET /health` com a fixture dos cenários do contrato. Na rota inicial: a área de status do REQ-01. Como verificar: `npm run dev` (mocks ligados) mostra "Servidor conectado · contrato v0.4"; unitários do REQ-01 e e2e da área `app` passam.

A T-04 fecha o lado FE da FEAT-01: depois dela a coluna FE vai a `pronto`, aguardando a validação contra o backend real para `validado`.

**FEAT-02 — Base visual** (só frontend; sem contrato, sem backend)

- [x] **T-05 — Tokens, tema escuro e tipografia** (REQ-02; D-09, D-17, D-18, D-19, D-21). Criar o arquivo de tokens em `src/ui/` (cores semânticas do tema escuro, escala de tipografia, espaçamentos relativos ao monitor, durações e easing de movimento); servir o arquivo da fonte de títulos (Cinzel Decorative) e a fonte de texto (IM Fell English) junto com o app; aplicar na rota inicial; teste unitário de contraste de todos os pares de tokens; e2e da área `app` nas duas pontas de resolução. Atualizar `/guia-visual` (§2, §3, §5, §6) com os valores escolhidos. Como verificar: `npm run dev` mostra a rota inicial em tema escuro, título em Cinzel Decorative e status em IM Fell English.
- [x] **T-06 — Termo do jogo com destaque e tooltip** (REQ-03; D-20). Componente de termo em `src/ui/` e catálogo de termos tipado por id do glossário (CONTRATO §2). O catálogo começa com os **9 atributos** (README 4.1); os textos dos tooltips são rascunhados a partir do README e **aprovados pelo autor** antes de a tarefa fechar. Tooltip por mouse e por teclado, fecha com Esc, sem cobrir o termo. Como verificar: testes de componente (ainda não há tela que use termos).
- [x] **T-07 — Carta com categoria e convenção de imagens** (REQ-04). Componente de categoria de carta em `src/ui/` (ícone + imagem + rótulo, moldura neutra quando a arte está pendente); catálogo de categorias com **ids de teste** (`test-…`, SVG só para testes) — as categorias reais chegam com o modelo das cartas na FEAT-04; teste "todo id tem imagem ou está pendente". Definir com o autor e registrar em `/assets`: pasta dos originais e como as versões do produto são geradas. Como verificar: testes de componente.

A T-07 fecha o lado FE da FEAT-02 (o backend não tem alteração nela, ROADMAP `—`).

**FEAT-03 — Esqueleto do laboratório** (CONTRATO v0.7 `acordado`)

- [x] **T-08 — Cliente da configuração do laboratório** (REQ-06; CONTRATO §3 FEAT-03; D-01, D-14, D-23). Em `src/api/`: tipos `GameConfigValues`, `LabConfig`, `LabConfigPatch`, `LabConfigInvalidDetails` + schemas Zod; `useLabConfig`, `useUpdateLabConfig`, `useResetLabConfig`. Em `src/mocks/`: handlers de `/lab/config` e `/lab/config/reset` com fixtures dos cenários do contrato (cada resposta é fixa; os testes trocam o handler por cenário). Como verificar: unitários da camada de cliente.
- [x] **T-09 — Rota do laboratório só no dev** (REQ-05; D-07, D-08). Rota `/lab` registrada só atrás de `import.meta.env.DEV` com tela vazia titulada "Laboratório"; teste de build que procura marcas de `src/lab/` no `dist/`. Como verificar: `npm run dev` abre `/lab`; `npm run build` + teste de build passam; e2e da área `lab`.
- [x] **T-10 — Tela de configuração do laboratório** (REQ-06, REQ-07). Formulário em `src/lab/` com os 8 campos, padrões e limites, "Salvar", "Restaurar padrões", erros por campo e área de status; seção "Componentes" com o termo do jogo e a categoria de carta (os ids de teste passam a ser importados também por `src/lab/`, que é só dev — ajustar D-22 e a guarda se preciso). Como verificar: `npm run dev` (mocks) em `/lab`; unitários do REQ-06 e e2e da área `lab`.

A T-10 fecha o lado FE da FEAT-03 com MSW; depois, `/retorno-backend` contra o backend real.

**FEAT-04 — Catálogo de cartas e coleções** (CONTRATO v0.11 `acordado`)

- [x] **T-11 — Cliente do catálogo** (REQ-08; CONTRATO §3 FEAT-04; D-14, D-27, D-29). Em `src/api/`: os tipos da seção (`CardType`, `CollectionSummary`, `Card` com as 6 variantes por `type`, `Enemy`, `RuleText`, `Ability` e as uniões de §2.7) + schemas Zod; `useCollections()`, `useCards(collectionId, type?)`. Em `src/mocks/`: handlers com as fixtures dos cenários do contrato (coleção `fixture`, 6 cartas, erros `COLLECTION_NOT_FOUND` e `CATALOG_QUERY_INVALID`); as cópias exatas das cartas chegam com o `implementado (BE)` e substituem as provisórias. Fixtures extras só nos testes de componente (sinérgica, aprimorada, equipamento completo, combate com `count` > 1). Como verificar: unitários da camada de cliente.
- [x] **T-12 — Categorias e rótulos** (REQ-04; D-28). Ids de `slot` e `itemCategory` no catálogo de produção, com rótulos do §2.7 e arte pendente; mapa de rótulos pt-BR dos demais identificadores do §2.7 (tipos de zona, classes, elementos, inimigo) e de raridade e tipo de carta. Como verificar: teste "todo id tem imagem ou está pendente" e teste de que todo valor de cada união tem rótulo (erro de tipo se faltar).
- [x] **T-13 — Cartas de atributo, equipamento e item** (REQ-09 a REQ-11; D-30). Componentes em `src/ui/cards/`. Como verificar: testes de componente com as fixtures.
- [x] **T-14 — Cartas de zona e de evento** (REQ-12, REQ-13; D-31). Componentes em `src/ui/cards/`. Como verificar: testes de componente com as fixtures.
- [x] **T-15 — Seção "Catálogo" no laboratório** (REQ-08; D-26). Lista por coleção e tipo, carta escolhida exibida com o componente do `kind`, estados de carregamento e erro. Como verificar: `npm run dev` (mocks) em `/lab`; unitários do REQ-08 e e2e da área `lab`.

A T-15 fecha o lado FE da FEAT-04 com MSW; depois, `/retorno-backend` contra o backend real. Estilo visual das cartas (moldura PSX, raridade): `/visual` depois da T-15, se o autor quiser.

**FEAT-05 — Campanha solo (lado frontend)**

- [x] **T-16 — Cliente da campanha** (REQ-14 a REQ-17; D-32, D-34). Em `src/api/`: schemas Zod de `Party`, `PartyMember`, `PartySummary`, `PartyInvalidDetails`; `requestJson` aceita `204` sem corpo; hooks de 3.4; `PARTY_INVALID` com `details` válido vira erro com `fields`. Em `src/mocks/`: fixtures dos cenários do CONTRATO §3 FEAT-05 e handlers por tabela de cenários. Como verificar: unitários da camada de cliente.
- [x] **T-17 — Menu inicial e abandonar** (REQ-14, REQ-17). Lista de saves em `/`, link "Novo jogo", "Continuar", diálogo de abandono, mensagens de status. Como verificar: `npm run dev` (mocks) em `/`; unitários e e2e da área `app`.
- [x] **T-18 — Novo jogo** (REQ-15). Formulário em `/novo` com erros por campo. Como verificar: `npm run dev` (mocks) em `/novo`; unitários e e2e da área `party`.
- [x] **T-19 — Grupo em sessão** (REQ-16). Tela `/grupo/:partyId` com Continuar ao abrir e "Encerrar sessão". Como verificar: `npm run dev` (mocks), fluxo `/` → "Continuar" → "Encerrar sessão" → `/`; unitários e e2e da área `party`.

A T-19 fecha o lado FE da FEAT-05 com MSW; depois, `/retorno-backend` contra o backend real. O laboratório já tem `minPlayers` (FEAT-03), único valor do Apêndice A que a FEAT usa.

**FEAT-31 — Editor de conteúdo (lado frontend)** (depende do CONTRATO §3 FEAT-31 `acordado`)

- [x] **T-20 — Cliente do editor** (REQ-19 a REQ-26; D-38, D-39). Em `src/api/`: tipos e schemas Zod do CONTRATO §3 FEAT-31; hooks de 3.4; `CONTENT_INVALID` e `CONTENT_ID_TAKEN` com `details` válido viram erro com `fields`. Em `src/mocks/`: fixtures dos cenários do contrato e handlers por tabela de cenários (D-29), sem guardar estado. Como verificar: unitários da camada de cliente.
- [x] **T-21 — Rota do editor e coleções** (REQ-18, REQ-19, REQ-24 na parte de coleção). `/lab/editor` atrás da rota de dev (D-24), link em `/lab`, marca "Editor de conteúdo" no teste de build, seção "Coleções" com painel, formulário e exclusão. Como verificar: `npm run dev` (mocks) em `/lab/editor`; `npm run test:build`; unitários e e2e da área `editor`.
- [x] **T-22 — Lista de cartas** (REQ-20). Filtros, busca, "Nova carta" com escolha de tipo. Como verificar: unitários e e2e da área `editor`.
- [x] **T-23 — Formulário base, zona e atributo** (REQ-21, REQ-22, REQ-24). Estrutura comum (identificador, listas com adicionar/remover/subir/descer, erros por caminho de campo, "Salvar rascunho", alterações não salvas), formulários de zona e de atributo e a pré-visualização. Como verificar: unitários e e2e da área `editor`.
- [x] **T-24 — Formulários de equipamento e item** (REQ-21). Como verificar: unitários e e2e da área `editor`.
- [x] **T-25 — Formulários de evento aleatório e de combate** (REQ-21). Inclui a lista de inimigos. Como verificar: unitários e e2e da área `editor`.
- [x] **T-26 — Publicar, duplicar e excluir carta** (REQ-23). Como verificar: unitários e e2e da área `editor`.
- [x] **T-27 — Validar como dimensão, exportar e importar** (REQ-25, REQ-26). Como verificar: unitários e e2e da área `editor`.

A T-27 fecha o lado FE da FEAT-31 com MSW; depois, `/retorno-backend` contra o backend real. A FEAT não usa valores do Apêndice A.

**FEAT-06 — Preparação da partida (lado frontend)** (CONTRATO v0.21 §3 FEAT-06 `acordado`; altera as seções `validado` FEAT-03, 04, 05 e 31)

- [x] **T-28 — Alinhar o cliente ao contrato da FEAT-06** (REQ-27 a REQ-30; D-48). Em `src/api/`: schemas das 11 chaves novas de `GameConfigValues`; `DimensionCard`, `arrowLayout` e `dimension` em `CardType`/`cardCounts`; `ClassDefinition`; `CreatePartyRequest.playerClass`; `Party.dimension`, `turnOrder`, `PartyMember.player` (`PlayerState`, `PartyDimension`, `MapZone`, `Crossing`); `PartyInvalidDetails` com `playerClass`/`unknownClass`; `DIMENSION_INVALID` vira `DimensionInvalidError` (com `problems`); hooks novos `useClasses()` e `useCatalogCard(cardId)`. Em `src/mocks/`: fixtures da `fixture` com 12 cartas, as 2 classes, o `Party` preparado e os cenários de erro. Como verificar: unitários da camada de cliente; os testes das FEAT-03/04/05 que dependem das fixtures continuam passando.
- [x] **T-29 — Alinhar laboratório e catálogo** (REQ-27, REQ-28). 11 campos novos na configuração; opção "Dimensão" no filtro; componente `DimensionCard` em `src/ui/cards/`; forma das setas na carta de zona. Inclui o teste dos rótulos e da ordem dos 11 campos (já no `LabPage` desde a T-28, D-49) e troca o `null` de `FullCard` pelo componente. Como verificar: `npm run dev` (mocks) em `/lab`; unitários e e2e da área `lab`.
- [x] **T-30 — Alinhar o novo jogo: escolha de classe** (REQ-29). Acrescenta ao handler padrão do MSW o cenário `required` (corpo "Os Teimosos"/"Lia" sem `playerClass`), adiado na T-28 (D-49). Como verificar: `npm run dev` (mocks) em `/novo`; unitários e e2e da área `party`.
- [x] **T-31 — Alinhar a tela do grupo: partida preparada** (REQ-30). Como verificar: `npm run dev` (mocks), fluxo `/novo` → `/grupo/:partyId`; unitários e e2e da área `party`.
- [x] **T-32 — Cliente do editor: classes e Carta de Dimensão** (REQ-31 a REQ-33). Em `src/api/editor.ts`: `CardInput` com `dimension` e `arrowLayout`; `EditorClass`, `EditorClassSummary`, `ClassInput`; `CollectionExport.classes` tipado; hooks `useEditorClasses(collectionId)`, `useEditorClass(playerClass)`, `useCreateClass`, `useSaveClass`, `usePublishClass`, `useDeleteClass`; `CLASS_NOT_FOUND`, `CONTENT_REFERENCED` como `ApiError`. Em `src/mocks/`: cenários das classes do contrato; `validate-dimension` da `fixture` passa a `{ valid: true, problems: [] }` e o exemplo inválido vai para o `bosque` (adiado na T-28, D-49). Como verificar: unitários da camada de cliente.
- [x] **T-33 — Alinhar o editor: Carta de Dimensão e forma das setas** (REQ-31). Tira o `hasForm` e o filtro de "Nova carta" da T-28 (D-49), com teste de abrir a Carta de Dimensão. Como verificar: unitários e e2e da área `editor`.
- [x] **T-34 — Classes no editor** (REQ-32, REQ-33). Seção "Classes", formulário, publicar, excluir, guarda de alterações, `CONTENT_REFERENCED`, mensagem de importação. Como verificar: unitários e e2e da área `editor`.

A T-34 fecha o lado FE da FEAT-06 com MSW; depois, `/retorno-backend` contra o backend real (quando o BE estiver `pronto`). Valores do Apêndice A que a FEAT usa: os 11 novos do REQ-27 (laboratório) e os já existentes `baseHealth`, `initialPeak`, `initialVigor`, `initialGold`, `initialHandSize`.

**FEAT-07 — Mapa e Movimentar (lado frontend)** (CONTRATO v0.28 §3 FEAT-07 `acordado`; altera a seção `validado` FEAT-06)

- [x] **T-35 — Cliente da FEAT-07** (REQ-34, REQ-35; D-55). Em `src/api/`: `PlayerState.moveTargets` no schema; `PartyAction`/`MoveAction`; hook `usePartyAction(partyId)` (`POST /parties/:partyId/actions`, `Party` validado; erros como `ApiError` com a `message`). Em `src/mocks/`: `moveTargets` nas fixtures do `Party`; handler de ações por tabela de cenários (D-55 item 5). Como verificar: unitários da camada de cliente; os testes da FEAT-05/06 que usam o `Party` continuam passando.
- [x] **T-36 — Mapa na tela do grupo** (REQ-34). Grade, setas, ligações, "{characterName} está aqui", escolha de zona com a carta e "Travessias com". Como verificar: `npm run dev` (mocks), fluxo `/novo` → `/grupo/:partyId`; unitários e e2e da área `party`.
- [x] **T-37 — Movimentar** (REQ-35). Botão, envio, `Party` devolvido na tela, mensagens. Como verificar: `npm run dev` (mocks), mover e voltar à cidade; unitários e e2e da área `party`.

A T-37 fecha o lado FE da FEAT-07 com MSW; depois, `/retorno-backend` contra o backend real. A FEAT não usa valores novos do Apêndice A (o custo do Movimentar entra com a FEAT-08).

**FEAT-08 — A vez (lado frontend)** (CONTRATO v0.33 §3 FEAT-08 `implementado (BE)`; altera as seções `validado` FEAT-05/06/07)

- [x] **T-38 — Cliente da FEAT-08** (REQ-36 a REQ-38; D-56). Em `src/api/`: `Party.turn` (`PartyTurn`) e `PlayerState.availableActions` no schema; `EndTurnAction` em `PartyAction`; `usePartyAction` aceita `endTurn`. Em `src/mocks/`: `turn` e `availableActions` em todas as fixtures do `Party`; cenários da D-56 item 3 no handler de ações. Como verificar: unitários da camada de cliente; os testes das FEAT-05/06/07 que usam o `Party` continuam passando.
- [x] **T-39 — A vez e Encerrar a vez** (REQ-36, REQ-38). Região "A vez", botão, envio, mensagens. Como verificar: `npm run dev` (mocks), encerrar a vez e ver a rodada 2; unitários e e2e da área `party`.
- [x] **T-40 — Alinhar Movimentar às ações disponíveis** (REQ-37). Botão só com `move` em `availableActions` e o aviso de 0 pontos. Como verificar: `npm run dev` (mocks), gastar os pontos e ver o botão sumir; unitários e e2e da área `party`.

A T-40 fecha o lado FE da FEAT-08 com MSW; depois, `/retorno-backend` contra o backend real. Valor do Apêndice A: só `actionPointsPerTurn`, já no laboratório (REQ-06).

**FEAT-09 — Deck de atributos (lado frontend)** (CONTRATO v0.37 §3 FEAT-09 `implementado (BE)`; altera as seções `validado` FEAT-03/06/07/08)

- [x] **T-41 — Cliente da FEAT-09** (REQ-39 a REQ-42; D-57). Em `src/api/`: 5 chaves novas em `GameConfigValues`; `build`, `buildSize`, `tcgFolder`, `tcgFolderCapacity` (`CardCopies`) em `PlayerState`; `RecoverAction` e `AdjustDeckAction` em `PartyAction` (`availableActions` aceita `recover` e `adjustDeck`); `ActionNotAllowedDetails` com os motivos novos e `cardId` opcional. Em `src/mocks/`: chaves e padrões no `LabConfig`; campos novos em todas as fixtures do `Party`; cenários da D-57 item 6 no handler de ações. Como verificar: unitários da camada de cliente; os testes das FEAT-03/05/06/07/08 continuam passando.
- [x] **T-42 — Laboratório, build e pasta** (REQ-39, REQ-40). 5 campos novos na configuração; listas "Build" e "Pasta de TCG" na seção do membro. Como verificar: `npm run dev` (mocks) em `/lab` e em `/grupo/:partyId`; unitários e e2e das áreas `lab` e `party`.
- [x] **T-43 — Recuperar** (REQ-41). Grupo de botões na região "A vez", envio, mensagens. Como verificar: `npm run dev` (mocks), cada opção; unitários e e2e da área `party`.
- [x] **T-44 — Ajustar deck** (REQ-42). Botão, seção com o formulário, envio, recusas por motivo. Como verificar: `npm run dev` (mocks), salvar sem mudança e ver as recusas; unitários e e2e da área `party`.

A T-44 fecha o lado FE da FEAT-09 com MSW; depois, `/retorno-backend` contra o backend real. Valores do Apêndice A: `maxCopiesPerCard`, `tcgFolderCapacity`, `recoverHealthPercent`, `recoverVigorPercent`, `recoverHandSize` (REQ-39).

**FEAT-10 — Inventário, equipar e bolsa (lado frontend)** (CONTRATO v0.41 §3 FEAT-10 `implementado (BE)`; altera as seções `validado` FEAT-03/06/07/08/09)

- [x] **T-45 — Cliente da FEAT-10** (REQ-43 a REQ-46; D-58). Em `src/api/`: `inventoryCapacity` e `purseCapacity` em `GameConfigValues`; `inventory` (`InventorySlot`), `inventoryCapacity`, `equipment`, `purseCapacity`, `effectiveModifiers` em `PlayerState`; `PrepareAction` em `PartyAction` (`availableActions` aceita `prepare`); motivos novos em `ActionNotAllowedDetails`; `useLabGrant()` (`{ partyId, memberId, grant }` na mutação) com `LabGrantInvalidError` (`fields`) e `LabGrantNoSpaceError` (`reason`); `useParty(partyId)` (`GET /parties/:partyId`, para a doação). Em `src/mocks/`: chaves e padrões no `LabConfig`; campos novos em todas as fixtures do `Party`; cartas novas da `fixture` (só com o que o contrato fixa, nomes de exemplo; D-58 item 6); cenários da D-58 item 4 nos handlers de ações e de doação. Como verificar: unitários da camada de cliente; os testes das FEAT-03 a 09 continuam passando.
- [x] **T-46 — Laboratório, inventário, equipamentos e bolsa** (REQ-43, REQ-44). 2 campos novos na configuração; ouro com a bolsa, modificadores efetivos e da classe, listas "Equipamentos" e "Inventário" na seção do membro. Como verificar: `npm run dev` (mocks) em `/lab` e em `/grupo/:partyId`; unitários e e2e das áreas `lab` e `party`.
- [x] **T-47 — Preparar** (REQ-45). Botões "Equipar"/"Guardar", envio, mensagens e recusas por motivo. Como verificar: `npm run dev` (mocks), equipar, guardar e ver as recusas; unitários e e2e da área `party`.
- [x] **T-48 — Doação do laboratório** (REQ-46). Seção "Doação" em `/lab`, com a carta escolhida pela lista do catálogo. Como verificar: `npm run dev` (mocks), doar carta e ouro e ver os erros; unitários e e2e da área `lab`.

A T-48 fecha o lado FE da FEAT-10 com MSW; depois, `/retorno-backend` contra o backend real. Valores do Apêndice A: `inventoryCapacity`, `purseCapacity` (REQ-43).

**FEAT-32 — Cofre, limbo, deck de recompensas e Vasculhar (lado frontend)** (CONTRATO v0.46 §3 FEAT-32 `acordado`; altera as seções `validado` FEAT-03/04/06/07/08/09/10/31)

- [x] **T-49 — Cliente da FEAT-32** (REQ-47 a REQ-52; D-59). Em `src/api/`: 3 chaves novas em `GameConfigValues`; `ItemCard.toolKind`/`scavengeZoneTypes`/`scavengeTool`, `EquipmentCard.scavengeTool`, `DimensionCard.rewardDecks` (o `CardInput` do editor acompanha); `vault` (`Vault`), `vaultCapacity`, `vaultDeckSlots`, `vaultGoldCapacity`, `scavengeTargets`, `lastScavenge` em `PlayerState`; `UseVaultAction` (`VaultOperation`) e `ScavengeAction` em `PartyAction` (`availableActions` aceita `scavenge` e `useVault`); motivos novos e `operationIndex` em `ActionNotAllowedDetails`; `invalidLength` e `notNonNegativeInteger` em `ActionInvalidDetails`. Em `src/mocks/`: D-59 item 6. Como verificar: unitários da camada de cliente; os testes das FEATs 03 a 10 e 31 que usam cartas e `Party` continuam passando (com `useVault` nos `availableActions` da cidade).
- [x] **T-50 — Laboratório e catálogo** (REQ-47, REQ-48). 3 campos novos na configuração; ferramenta, "Coletada com" e "Decks de recompensas" nas cartas. Como verificar: `npm run dev` (mocks) em `/lab`; unitários e e2e da área `lab`.
- [x] **T-51 — Editor: ferramentas e decks de recompensas** (REQ-49). Como verificar: `npm run dev` (mocks) em `/lab/editor`; unitários e e2e da área `editor`.
- [x] **T-52 — Cofre na tela do grupo e Vasculhar** (REQ-50, REQ-51). Como verificar: `npm run dev` (mocks), abrir `/grupo/party-com-vara` (D-59 item 11), vasculhar e ver o resultado; unitários e e2e da área `party`.
- [x] **T-53 — Usar cofre** (REQ-52). Seção, formulários, lista de operações, envio, recusa com `operationIndex`. Como verificar: `npm run dev` (mocks), montar e confirmar um lote e ver a recusa; unitários e e2e da área `party`.

A T-53 fecha o lado FE da FEAT-32 com MSW; depois, `/retorno-backend` contra o backend real, quando o BE chegar a `implementado (BE)`. Valores do Apêndice A: `vaultCapacity`, `vaultDeckSlots`, `vaultGoldCapacity` (REQ-47).

**FEAT-11 — Efeitos e status** (CONTRATO v0.53 `validado`; README 13 e 13.6, B K2). Implementação e validação integral autorizadas pelo autor em 2026-11-19.

- [x] **T-54 — Cliente e fixtures de efeitos** (REQ-53/54/55): schemas das quatro partes, efeitos, status, efeitos ativáveis, ação e erros; fixtures estáticas compatíveis. `src/api/effects.ts` centraliza schemas; nenhuma regra de execução.
- [x] **T-55 — Cartas e editor de efeitos** (REQ-53/55): marcação e polaridade; campos JSON validados escolhidos pelo autor; testes unitários e e2e `lab`/`editor`.
- [x] **T-56 — Status e ativação na partida** (REQ-54): apresentação, pagamento por cópia e atualização autoritativa; testes unitários e e2e `party`.
- [x] **T-57 — Validar FEAT-11 contra o backend real**: todos os cenários do contrato com MSW desligado, incluindo telas, editor e recusas; registrar resultados e só marcar validado se todos passarem.

**D-60 — FEAT-11:** os schemas verificam formato; regras cruzadas pertencem ao backend. Editor usa campos JSON por parte, opção escolhida pelo autor em 2026-11-19. Valores iniciais são apenas rascunhos editáveis. Telas afetadas (3.5): catálogo em `/lab`, editor em `/lab/editor`, partida em `/grupo/:partyId`; áreas e2e `lab`, `editor`, `party`. Sem valores novos do Apêndice A. `PlayerStatus.text` é independente do catálogo; `handPayment` é a única fonte da instrução e quantidade de pagamento. Tipos compartilhados de enumeração podem ser extraídos de `catalog.ts` para evitar ciclo entre catálogo e efeitos.

### FEAT-12 — Eventos aleatórios

- [x] **T-58 — Cliente e fixtures** (REQ-56 a REQ-59). Schemas, ações, erros e casos determinísticos do CONTRATO v0.57.
- [x] **T-59 — Catálogo, editor e configuração** (REQ-56). Compatibilidade legada e executável, decks por zona e valores do laboratório.
- [x] **T-60 — Encontro na tela do grupo** (REQ-57 e REQ-58). Antecipação, recarga, consumível, pagamentos por cópia, recusas, desistência e fuga.
- [x] **T-61 — Recompensas e Vasculhar** (REQ-59). Escolhas pendentes, recarga, descarte e resultado de Vasculhar.
- [x] **T-62 — Validação integrada da FEAT-12.** Repetir os cenários do contrato contra o backend real com MSW desligado, quando disponíveis a seção implementada, a URL e os dados de teste. Cenários de relógio multiplayer seguem a integração FEAT-26.

**D-61 — FEAT-12:** o frontend deriva opções e progresso dos campos autoritativos do contrato. As fixtures são estáticas por cenário. A apresentação de requisitos usa `handCardSelection`, IDs de cópia e recibos do backend. Áreas de teste `lab`, `editor` e `party`.

### FEAT-13 — Combate solo

- [x] **T-63 — Cliente e fixtures MSW** (REQ-60 a REQ-62). Contrato de catálogo, laboratório, combate, escolhas e recusas.
- [x] **T-64 — Catálogo, editor e laboratório** (REQ-60).
- [x] **T-65 — Tela, ações, pagamentos e desfechos de combate** (REQ-61).
- [x] **T-66 — Escolha de efeitos disparados** (REQ-62). Exercitar os quatro cenários acordados com MSW.
- [x] **T-67 — Validação integrada.** Repetir os cenários da FEAT-13 com MSW desligado após a entrega do backend, com URL e dados de teste.

### FEAT-14 — Nocaute, spawn e respawn

- [x] **T-68 — Cliente e fixtures MSW de nocaute e respawn** (REQ-63 a REQ-65). Após aprovação da spec e acordo do contrato, escrever primeiro testes identificados pelos REQs para os novos formatos e cenários. Confirmar a falha esperada, alinhar schemas, cliente de ações, estado do grupo e configuração do laboratório e preparar fixtures para sucesso, recusas, desfecho e recarga. Concluir com os testes afetados e a checagem de tipos aprovados. As telas e a validação integrada ficam para tarefas posteriores.

### FEAT-15 — Missões e progressão de classes

- [x] **T-69 — Cliente e fixtures MSW de missões e progressão de classes** (REQ-66 a REQ-70). Após acordo do contrato, escrever primeiro os testes identificados pelos REQs e confirmar as falhas esperadas. Implementar schemas, cliente e fixtures para sucesso, recusa, desfecho e recarga. Rodar os testes afetados e a checagem de tipos. Interface de jogo, laboratório, editor e validação real ficam nas entregas seguintes.

### FEAT-16 — Mercado

- [x] **T-70 — Cliente e fixtures MSW do mercado** (REQ-71 a REQ-76). Schemas e tipos do CONTRATO v0.81 (`market`, `expansions`, `lastMarketVisit`, `lastBoosterOpening`, `VisitMarketAction`, `openBooster`, campos novos das cartas, 37 chaves, `sumMismatch`, motivos novos, fonte `booster`), `usePartyAction` com as ações novas e as fixtures da D-62 item 5, inclusive `visitMarket` nos `availableActions` já existentes na cidade. Testes primeiro; tipos e testes afetados verdes.
- [x] **T-71 — Laboratório, catálogo e editor** (REQ-71, REQ-72). E2E nas áreas `lab` e `editor`.
- [x] **T-72 — Ir ao Mercado na tela do grupo** (REQ-73, REQ-74, REQ-76). E2E na área `party`.
- [x] **T-73 — Abrir booster** (REQ-75). Preparar, Usar cofre e origem da entrega pendente; e2e na área `party`.
- [x] **T-74 — Validação integrada da FEAT-16.** Repetir os cenários do contrato contra o backend real com MSW desligado, com as campanhas preparadas pelo backend (CONTRATO v0.81).

### FEAT-17 — Ferreiro e Oficina do Artífice

- [x] **T-75 — Cliente e fixtures MSW do ferreiro** (REQ-77 a REQ-81). Schemas e tipos do CONTRATO v0.85 (`EquipmentState`, `equipmentStates`, `equipmentState` no inventário, no cofre e em `sellOffers`, `inventorySlotIndex` no `sell`, `blacksmith`, `lastBlacksmithVisit`, `VisitBlacksmithAction`, `ArtificerWorkshopAction`, `MaterialRequirement`, `refinement.materials` e `enchantment` estruturados, `recipe`, `ZoneCard.blacksmith`, 19 chaves, motivos novos), `usePartyAction` com as ações novas e as fixtures da D-63 item 6, inclusive `visitBlacksmith` nos `availableActions` já existentes na cidade. Testes primeiro; tipos e testes afetados verdes.
- [x] **T-76 — Laboratório, catálogo e editor** (REQ-77, REQ-78). E2E nas áreas `lab` e `editor`.
- [x] **T-77 — Estado do equipamento e venda por cópia** (REQ-79). E2E na área `party`.
- [x] **T-78 — Ir ao Ferreiro e Oficina: seção e lote** (REQ-80, REQ-81). E2E na área `party`.
- [x] **T-79 — Validação integrada da FEAT-17.** Repetir os cenários do contrato contra o backend real com MSW desligado, com as campanhas preparadas pelo backend (Artífice ativo e Ferreiro Arcano).

### FEAT-18 — Montarias e Estábulo

- [x] **T-80 — Cliente e fixtures MSW da montaria** (REQ-82 a REQ-89). Schemas e tipos do CONTRATO v0.90 (`MountCard`, `cardCounts.mount`, `market.mounts`, 7 chaves, `mount`, `moveRoutes`, `viaZoneId`, `transferMount`, `stable`, `buyMount`/`sellMount` e resultados, `loseMount`, `mountAlreadyOwned`, os 4 motivos novos, `ReceiveSpace` em todos os destinos, `received`, `lastRewardDelivery.space`, `discardOptions`/`keep` com `space`, origens da montaria e `mountAbility`), `usePartyAction` com as ações novas e as fixtures da D-64 item 6. Campos novos com `.default()` nos valores legados (saves antigos leem `mount: null`). Como na D-62 item 8, o que o tipo exigir na tela entra só com a `message`.
- [x] **T-81 — Laboratório, catálogo e editor da montaria** (REQ-82, REQ-83). E2E nas áreas `lab` e `editor`.
- [x] **T-82 — Montaria na tela do grupo e Transferir** (REQ-84, REQ-85). E2E na área `party`.
- [x] **T-83 — Movimentar com montaria** (REQ-86). E2E na área `party`.
- [x] **T-84 — Estábulo** (REQ-87). E2E na área `party`.
- [x] **T-85 — Destinos prontos e descarte com montaria** (REQ-88). E2E na área `party`.
- [x] **T-86 — Efeitos e habilidades da montaria** (REQ-89). E2E na área `party`.
- [x] **T-88 — Alinhar o cliente ao CONTRATO v0.92** (REQ-88). Resultado `craft` com `destination` (padrão `'inventory'`) e texto do resultado do ferreiro dizendo onde o equipamento criado entrou; `PendingReward.destination` lido como espaço principal (D-64 item 4); fixtures do MSW com `rewardDoesNotFit` para cópias acima do espaço. E2E na área `party`. Vem antes da T-87.
- [x] **T-87 — Validação integrada da FEAT-18.** Repetir os cenários do contrato contra o backend real com MSW desligado, com as campanhas preparadas pelo backend (Estábulo, montaria com conteúdo, inventário cheio, mapa com dois caminhos a 2 zonas) e a `fixture.war-pony`.

### FEAT-19 — Conclusão da dimensão, chefe final, passagem e save congelado

- [x] **T-89 — Cliente e fixtures MSW da conclusão** (REQ-90 a REQ-96). Schemas e tipos do contrato da FEAT-19 (campos de conclusão da Carta de Dimensão, item de conclusão, área de itens de conclusão do jogador, ação de conclusão, resumo de conclusão, situação congelada do save, chaves novas e códigos de erro), com `.default()` nos valores legados; fixtures e grupos de dev da D-65 item 6. Só depois do contrato `acordado`.
- [x] **T-90 — Laboratório, catálogo e editor da conclusão** (REQ-90, REQ-91). E2E nas áreas `lab` e `editor`.
- [x] **T-91 — Itens de conclusão e requisito na tela do grupo** (REQ-92). E2E na área `party`.
- [x] **T-92 — Concluir dimensão e painel de conclusão** (REQ-93, REQ-95). E2E na área `party`.
- [x] **T-93 — Chefe final** (REQ-93, REQ-94). E2E na área `party`.
- [x] **T-94 — Save congelado** (REQ-95, REQ-96). E2E nas áreas `app` e `party`.
- [x] **T-95 — Validação integrada da FEAT-19.** Repetir os cenários do contrato contra o backend real com MSW desligado, com as campanhas preparadas pelo backend (no limiar da conclusão, sem e com chefe final, última dimensão lançada). Perfil base verificado diretamente na API real e evidências dos perfis chefe e montaria registradas na T-86 do backend. Ver [devlog 125](devlog/125-T-95-validacao-integrada-feat-19.md).

### FEAT-33 — Coleções estendidas e reprint

- [x] **T-96 — Cliente e fixtures MSW** (REQ-97 a REQ-101). Atualizar schemas, tipos e fixtures de catálogo, editor e mercado após o contrato ficar `acordado`. Cobrir legado, extensão, reprint e coleção fora de vigência.
- [x] **T-97 — Carta de Dimensão no catálogo e no editor** (REQ-97). Editar e exibir as listas, persistir os IDs e mostrar erros indexados. Verificar reabertura e importação de conteúdo legado.
- [x] **T-98 — Mercado e abertura com múltiplas coleções** (REQ-98 a REQ-100). Cobrir lote, recusa por operação, compra por slot e abertura nos dois fluxos. Ajustar pressupostos de coleção única que os cenários revelarem.
- [x] **T-99 — Validação integrada** (REQ-97 a REQ-101). Repetir os cenários acordados contra a API real com MSW desligado, incluindo transição e save legado. Registrar evidências no devlog.

### FEAT-20 — Ajudantes de IA

- [x] **T-100 — Cliente e fixtures MSW** (REQ-102 a REQ-106). Após o contrato ficar `acordado`, atualizar schemas e fixtures para solo legado, limite, recusa, IA em primeiro lugar e ajudantes consecutivos.
- [x] **T-101 — Quantidade de ajudantes em Novo jogo** (REQ-102). Usar limites vigentes e erros de campo. E2E em `app` e `party`.
- [x] **T-102 — Composição e avanço automático** (REQ-103 a REQ-105). Mostrar ordem e aplicar respostas de avanço, retomada e transição. E2E em `party`, com virada de rodada e recuperação após falha.
- [x] **T-103 — Prioridades no laboratório** (REQ-106). Integrar à tela existente. E2E em `lab`.
- [x] **T-104 — Validação integrada** (REQ-102 a REQ-106). Repetir os cenários do contrato com MSW desligado e registrar as evidências no devlog.

### FEAT-21 — Acompanhar as vezes dos ajudantes

- [x] **T-105 — Cliente e fixtures MSW** (REQ-107 a REQ-109). Após o acordo, validar respostas de ação e sessão, revisão e lotes vazios, mistos e recuperados.
- [x] **T-106 — Apresentação sequencial** (REQ-107 e REQ-108). Integrar mapa, evento aleatório e combate na tela do grupo, oferecer a opção de pular e testar o bloqueio de ações em E2E de `party`.
- [x] **T-107 — Recuperação e reenvio** (REQ-109). Testar retomada, deduplicação e descarte de recibo antigo com MSW.
- [x] **T-108 — Validação integrada** (REQ-107 a REQ-109). Executar os cenários do contrato com MSW desligado e registrar a evidência.

### FEAT-22 — Recrutar ajudantes e combate em grupo

- [x] **T-109 — Cliente e fixtures MSW** (REQ-110 a REQ-114). Após o acordo, cobrir decisões pendentes, projeção de combatentes, desfechos individuais, recibos e solo legado.
- [x] **T-110 — Recrutamento e pausa da IA** (REQ-110, REQ-111, REQ-114). Cobrir convite nos dois sentidos, confirmação, desempate, recusa e recarga fora da vez humana.
- [x] **T-111 — Combate e recompensas em grupo** (REQ-112 a REQ-114). Apresentar combate por participante, rodízio e progresso de missão ou dimensão. Cobrir reenvio e recibo antigo.
- [x] **T-112 — Validação integrada** (REQ-110 a REQ-114). Executar os cenários do contrato com MSW desligado e registrar evidência HTTP e da interface.

### FEAT-30 — Acabamento visual da campanha solo

- [x] **T-113 — Definir a direção visual e os recursos** (REQ-115 a REQ-119). Revisar as telas solo, aprovar a composição das telas inicial, de exploração e de combate e inventariar artes e ícones do autor por tela, registrando os recursos faltantes e sua apresentação prevista.
- [x] **T-114 — Aplicar o layout de PC à entrada e à exploração** (REQ-115 e REQ-116). Dar acabamento à criação, aos saves, ao mapa e aos painéis de personagem e zona. Reaproveitar os componentes atuais e verificar as duas resoluções e a navegação por teclado.
- [x] **T-115 — Dar acabamento aos estados e desfechos** (REQ-117 a REQ-119). Aplicar a direção visual a encontros, combate, recompensas e conclusão. Integrar artes, ícones e transições, incluindo booster e forja. Verificar recusa de ação, arte ausente e movimento reduzido.
- [x] **T-116 — Validar e entregar a revisão solo** (REQ-115 a REQ-119). Executar as verificações de frontend com MSW e o roteiro abaixo com API real. Entregar a revisão identificada e o roteiro reproduzível ao autor.

#### Direção visual para a revisão com ajudantes de IA (Momento 2)

Os protótipos do autor orientam apenas a composição e a perspectiva. As cores, as artes e o estilo visual das imagens ficam fora da referência. A posição dos elementos pode ser ajustada durante a implementação.

- [Exploração](visual-references/feat-30/vision_in_game_1.png) e [evento ou combate](visual-references/feat-30/facing_event.png). Mapa no centro da exploração, evento ou inimigo em destaque no encontro e mão na borda inferior, próxima ao jogador.
- [Perspectiva da mesa 1](visual-references/feat-30/example_of_user_pov_1.png) e [perspectiva da mesa 2](visual-references/feat-30/example_of_user_pov_2.png). Mostrar a mesa do lado do jogador, em ângulo que faça as cartas parecerem deitadas sobre a superfície.
- A mão fica em leque. Ao passar o mouse sobre uma carta, ela aumenta.
- O clique direito em qualquer carta abre um modal sobre a mesa com a imagem ampliada e as informações da carta. O conteúdo e a organização do modal serão refinados com o autor.
- Fora de batalha, o inventário começa recolhido. Um botão abre um painel lateral à direita por padrão. O lado de abertura deverá ser ajustável nas configurações.
- Mostrar contadores discretos junto ao deck do jogador e à pilha de descarte de atributos, com o número de cartas restantes no deck e o número de cartas no descarte.

Consultar estas referências antes de propor a composição da revisão visual. Ajustar a composição dentro dessas diretrizes e consultar o autor durante a implementação de cada elemento quando houver dúvida sobre sua preferência.

**Validação real da T-116.** Usar Chrome com `VITE_USE_MOCKS=false` e a API disponibilizada pelo autor, com classe inicial e dimensão publicada concluível por um personagem. Criar um save novo pela interface, abrir a sessão, movimentar, executar uma ação de zona, encerrar a vez e recarregar para conferir a retomada. Cumprir os requisitos publicados, chegar à zona de conclusão e resolver o chefe final, se houver. Conferir resumo, prêmio, estado persistido e passagem à sucessora ou congelamento. Conferir o outro desfecho em cenário complementar, que pode usar dados preparados. A validação exige o percurso completo e os dois desfechos. Registrar revisões do frontend e do backend, navegador, dimensão, ID do save, evidências HTTP e de tela e resultado por cenário.

### FEAT-23 — Negociação

- [x] **T-117 — Integrar cliente e MSW** (REQ-120 a REQ-124). Tipar intenções, inclusive `cancelTrade`, projeções, resultados, erros e acontecimentos. Preparar fixtures determinísticas de recibos históricos, pausas consecutivas e reenvios.
- [x] **T-118 — Compor oferta e apresentar resultado** (REQ-120 a REQ-122). Integrar ação de zona, destinatário, revisão bilateral, confirmação, resultados e recusas.
- [x] **T-119 — Responder a convite e retomar a campanha** (REQ-123 e REQ-124). Integrar decisão pendente, histórico e recuperação de recibos e verificar regressões nas FEATs 20–22.
- [x] **T-120 — Validar com API real** (REQ-120 a REQ-124). Executar a matriz com MSW desligado. Registrar revisões dos dois lados, saves, evidências HTTP e de tela e resultado por cenário. Marcar a FEAT como validada após a aprovação de todos os cenários aplicáveis.

| Cenário | MSW | API real |
|---|---|---|
| Humano → IA com 0 PA | Exercitar aceite e recusa, payload bilateral e resultado em tela. | Conferir 200, resultado explícito, oferta pendente nula, PA preservados, transferência só no aceite e recibo original no reenvio. |
| Projeção e legado | Exibir equipamentos padrão e modificados, bens da montaria, bloqueios e recibos legados. | Comparar estado dos equipamentos e bens com as origens. Conferir opções nulas e ação ausente nos cinco bloqueios do contrato. Carregar save legado e recuperar recibo histórico. |
| IA → humano | Aceitar, recusar, recarregar durante a oferta e apresentar nova escolha no recibo da resposta. | Comparar oferta, revisão, ações e prazo nulo entre resposta, GET e nova sessão. Conferir retomada do ator e rodada, nova pausa e igualdade integral dos recibos reenviados. |
| IA → IA | Exibir abertura e resolução em ordem para aceite e recusa e deduplicar o lote repetido. | Usar dimensão que exige A e B e preparar compra de B que habilita a conclusão. Preparar recusa por perda líquida da convidada conforme o contrato. Conferir desfechos, bens, IDs e ordem no reenvio. |
| Capacidade bilateral | Aplicar projeção de aceite e mostrar membro e causa nas recusas. | Trocar entre inventários cheios com espaço liberado pelas saídas, preservar refino, encantamentos, reparos e quebra, usar a pasta extra e conferir bolsa no limite. Uma unidade acima deve retornar `purseFull` e preservar todos os bens. |
| Recusas e revalidação | Exercitar corpo inválido, revisão antiga, motivos de indisponibilidade e oferta aberta após falha no aceite. | Conferir 400 e precedência dos 409, com membro e causa quando aplicáveis. Alterar posse ou capacidade em estado controlado e comparar oferta, bens, PA, revisão e RNG após o aceite rejeitado. |
| Concorrência e cancelamento | Simular avanço pendente, recuperação, conflito de chave, oferta superada e cancelamento pelo convidado. | Enviar duas chaves e interromper após o consumo em cenário controlado. Conferir avanço pendente, recuperação pela chave original ou sessão, consumo único, oferta superada após conclusão e conflito com corpo diferente na chave vencedora. Cancelar como convidado deve produzir `choicePending` com ID corrente e `staleTrade` com ID superado. O cancelamento autorizado é cenário de domínio do backend. |

A T-120 depende da API e de dados determinísticos disponibilizados pelo autor. A interrupção após consumo e a alteração de posse ou capacidade durante a pausa dependem de cenários controlados no backend. O MSW cobre a reação da interface enquanto esses cenários são preparados.

### FEAT-24 — Métricas da IA no laboratório

- [x] **T-121 — Integrar cliente e MSW** (REQ-125 a REQ-127). Tipar e validar as quatro chaves novas de `LabConfig`, `AiSimulationRequest`, `AiSimulationReport` e `AiSimulationInvalidDetails`; mutação `useRunAiSimulation()`; fixtures do MSW copiadas dos cenários do contrato (relatório com conclusões, relatório sem conclusão com `null`, `AI_SIMULATION_INVALID`, `CARD_NOT_FOUND`).
- [x] **T-122 — Valores e seção "Métricas da IA" no `/lab`** (REQ-125 a REQ-127). Rótulos das chaves, formulário, estados de envio e erro, resumo, metas e tabela de execuções; e2e em `tests/e2e/lab/`.
- [x] **T-123 — Validar com API real** (REQ-125 a REQ-127). MSW desligado, conteúdo `fixture` do backend: rodar todos os cenários do CONTRATO FEAT-24, comparar a tela com os corpos HTTP (mesmo pedido → mesmo relatório; `aiSimulationMaxRounds: 1`; erros), conferir que `/parties` não muda, e registrar o tempo de resposta com padrões e limites máximos contra o timeout do cliente. Marcar a FEAT como validada.

### Revisão visual com ajudantes de IA (Momento 2)

- [x] **T-124 — Compor a mesa e o detalhe da carta** (REQ-128 a REQ-130). Revisar com o autor a composição a partir das referências da FEAT-30; mesa em perspectiva, mão em leque com aumento, contadores, modal de detalhe por clique direito e teclado, inventário recolhido e "Configurações" com o lado do painel (D-71). E2E em `party` e `app` nas duas resoluções.
- [x] **T-125 — Acabamento da criação e das vezes da IA** (REQ-131, REQ-132). E2E em `app` e `party`, com movimento reduzido e pular.
- [x] **T-126 — Acabamento do recrutamento, do combate em grupo e da negociação** (REQ-133, REQ-134). E2E em `party`, com recusa preservando o estado.
- [x] **T-127 — Acabamento das métricas no laboratório** (REQ-135). E2E em `lab`.
- [x] **T-128 — Validar a campanha com IA e entregar a pausa** (REQ-128 a REQ-136). Chrome, `VITE_USE_MOCKS=false`, API real e dimensão concluível com ajudantes: percurso completo e os dois desfechos (sucessora e congelado; o segundo pode usar dados preparados). Registrar revisões dos dois lados, save, evidências HTTP e de tela; conferir as evidências já registradas e fechar as caixas pendentes da T-104 e da T-105. Entregar ao autor a versão jogável no navegador (revisão identificada dos dois lados, CONTRATO v1.33) e o roteiro reproduzível de uma campanha com IA, da criação do save à conclusão da dimensão; registrar no devlog e interromper o desenvolvimento nos dois repositórios (ROADMAP §3, pausa obrigatória).

### HUD da partida (ajustes do teste do autor na pausa)

- [x] **T-129 — Camadas sobrepostas** (REQ-137). `Modal`, `Popover` e `Tooltip` em `src/ui/`, na vitrine do laboratório; testes de componente.
- [x] **T-130 — Detalhe da carta em tela inteira** (REQ-138). E2E em `party`.
- [x] **T-131 — Popover da zona com as ações** (REQ-139). Sai "Zona escolhida". E2E em `party`.
- [x] **T-132 — Câmera do mapa** (REQ-140). E2E em `party` (roda, arrasto sem clique, botões, teclado).
- [x] **T-133 — Estrutura do HUD e faixa de status** (REQ-141, REQ-142). Cabeçalho colado, palco, mão e deck fixos; e2e em `party` nas duas resoluções.
- [x] **T-134 — Menu e Objetivo** (REQ-143). E2E em `party`.
- [x] **T-135 — Relógio da vez** (REQ-144). E2E em `party`, com movimento reduzido.
- [x] **T-136 — Ficha do jogador** (REQ-145). E2E em `party`.
- [x] **T-137 — Botões de painel** (REQ-146). Inventário em modal e Pasta TCG; tirar a opção de lado de "Configurações". E2E em `party` e `app`.
- [x] **T-138 — Modificadores e equipamentos** (REQ-147, REQ-148). E2E em `party`.
- [x] **T-139 — Cofre em modal** (REQ-149). E2E em `party`.
- [x] **T-140 — Tooltip das ações** (REQ-150). Textos aprovados pelo autor no catálogo de termos. E2E em `party`.
- [x] **T-141 — Contrato da composição e do avatar** (REQ-151, REQ-152). `/contrato`; Aviso de backend.
- [x] **T-142 — Composição e avatar com MSW** (REQ-151, REQ-152). Cliente, fixtures e telas; e2e em `party`.
- [x] **T-143 — Validar o HUD com API real** (REQ-137 a REQ-152). MSW desligado; percurso de exploração, evento, combate, mercado e cofre.

### Editor de conteúdo no laboratório (visual)

- [x] **T-144 — Visual do editor de conteúdo** (REQ-153). Via `/visual`: layout em regiões (lista e formulário lado a lado), barras de ação, filtros, formulários em grade, resumo das contagens e área de status. Sem mudar textos nem comportamento; e2e em `tests/e2e/lab/` nas duas resoluções. Independe do backend: pode ser feita enquanto a T-141 aguarda o retorno do backend; senão, logo depois da T-143.

### Arte das cartas

- [x] **T-145 — Arte da carta pelo id** (REQ-154, D-78). Resolver o arquivo pelo id em `src/ui/cards/`, imagem no `CardFrame` e moldura pendente sem arquivo; atualizar a skill `/assets` (§3, §4, §6). Testes com uma arte `test-` e com carta sem arte; e2e em `party` (mão e detalhe). Independe do backend.

### Imagens do conteúdo (FEAT-35)

Contrato `acordado` (CONTRATO v1.41). Valores do Apêndice A: nenhum (os limites de 2 MB e 50 MB são do backend, não do laboratório).

- [x] **T-146 — Cliente e MSW das imagens** (REQ-155 a REQ-159, D-79). Schemas de `Asset`, `artAssetId`/`imageUrl` em todas as variantes de `Card`, `CardInput` com `artAssetId`, `AvatarOption` com `assetId`/`imageUrl`, `AvatarInput`, `CollectionExport` v2 com `assets`; helper multipart; hooks `useEditorAssets`, `useUploadAsset`, `useDeleteAsset`, `useEditorAvatars`, `useCreateAvatar`, `useSaveAvatar`, `useDeleteAvatar`; erros `ASSET_*`, `AVATAR_NOT_FOUND`, `IMPORT_TOO_LARGE`; fixtures e handlers dos cenários do contrato. Unitários de `src/api/`.
- [x] **T-147 — Arte e avatar pela URL** (REQ-155). `CardFrame` e avatar pela `imageUrl` com substituto; remover os resolvedores da D-78 e do REQ-152; atualizar a skill `/assets`. e2e em `party` (mão, detalhe, galeria, cabeçalho) e `lab` (catálogo).
- [x] **T-148 — Seção "Imagens" no editor** (REQ-156). e2e em `editor`.
- [x] **T-149 — Arte no formulário de carta** (REQ-157). e2e em `editor`.
- [x] **T-150 — Seção "Avatares" no editor** (REQ-158). e2e em `editor`.
- [x] **T-151 — Exportar e importar com imagens** (REQ-159). Unitários e e2e em `editor`.
- [x] **T-152 — Validar a FEAT-35 com API real** (REQ-155 a REQ-159). `/retorno-backend` com o backend e o servidor de imagens no ar, MSW desligado: cenários do contrato e o percurso enviar imagem → ligar à carta → ver na mão; criar avatar → usar no novo jogo; exportar → importar.
- [x] **T-153 — Atalho para o laboratório** (REQ-160). Já implementado antes da spec (link entregue por `src/main.tsx` via `devNav`, sem o `App` importar `src/lab/`); falta revisão e devlog. Como verificar: `npm run dev` em `/`; `npm run test:build`; e2e da área `lab`.
- [x] **T-154 — Abas e barra fixa do laboratório** (REQ-161, REQ-163; D-80). Abas com `?aba=`, painéis, marcadores de alteração/erro, barra fixa de Salvar/Restaurar; campos ainda sem grupos. Alinha os testes do REQ-06 e seguintes que dependem do layout. Como verificar: `npm run dev` (mocks) em `/lab?aba=…`; unitários e e2e da área `lab`.
- [x] **T-155 — Grupos, busca e ajuda dos valores** (REQ-162; D-80). Tabela de grupos e textos por chave, campo "Buscar valor", botões "?" com tooltip em "Valores do jogo", "Comportamento" e "IA". Textos entregues ao autor para revisão antes de fechar. Visual pelo `ux-designer` (`/visual`). Como verificar: `npm run dev` (mocks) em `/lab`; unitários e e2e da área `lab`; `/revisar-visual`.

### Mesa de coleções no editor (FEAT-36)

Contrato a propor (`/contrato FEAT-36`). Valores do Apêndice A: nenhum. Ordem: cada tarefa usa a anterior.

- [x] **T-156 — Abas e páginas de edição do editor** (REQ-164). Mover os formulários de hoje para as rotas novas, sem mudar textos nem comportamento; abas do editor; `?colecao=`. Alinha os testes do REQ-19 a REQ-26, REQ-31 a REQ-33 e REQ-156 a REQ-158 que dependem do layout. Independe do backend. Unitários e e2e em `editor`.
- [x] **T-157 — Barra e divisão da tela de coleções** (REQ-165; D-81). Combobox com busca, botões da barra, ajuda, duas regiões e divisor com limites e `localStorage`. As regiões ainda mostram os conteúdos simples de hoje (lista de cartas e contagens). Independe do backend. Unitários e e2e em `editor`.
- [x] **T-158 — Cliente e MSW da FEAT-36** (REQ-166, REQ-169). Depois do contrato `acordado`: a lista do editor passa a `EditorCard[]` e aceita os filtros novos; fixtures com cartas de todos os tipos, com e sem arte. Unitários de `src/api/`.
- [x] **T-159 — Mesa de cartas** (REQ-166; D-81). Cartas renderizadas, grade inicial, arrasto, pan, zoom, teclado e preferências por coleção. Unitários e e2e em `editor`.
- [x] **T-160 — Visualizador** (REQ-167). Coleção, carta sob o ponteiro, carta fixada, links de edição, duplo clique e Enter. Unitários e e2e em `editor`.
- [x] **T-161 — Ampliar a carta** (REQ-168). Unitários e e2e em `editor`.
- [x] **T-162 — Filtros customizáveis** (REQ-169). Painel, subtipo por tipo, contagem de ativos, "Limpar filtros". Unitários e e2e em `editor`.
- [x] **T-163 — Visual da mesa** (REQ-165 a REQ-169). Via `/visual`: superfícies, divisor, estados de hover/fixada/arrasto, painel de filtros e ampliação no estilo PSX, nas resoluções de PC; sem mudar textos nem comportamento. `/revisar-visual`.
- [x] **T-164 — Validar a FEAT-36 com API real** (REQ-166, REQ-169). `/retorno-backend` com MSW desligado: lista completa e cada filtro novo, sozinho e combinado com os de hoje.

### Mesa compacta e ações rápidas (ajustes do autor, 2026-12-03)

- [x] **T-165 — Cabeçalho e barra compacta** (REQ-170). Cabeçalho de uma linha, barra logo abaixo com "Organizar" desabilitado até a T-167, sem título "Cartas", mesa na altura inteira, espaços reduzidos; alinhar testes do REQ-164 e REQ-165. Unitários e e2e em `editor`.
- [x] **T-166 — Ajudas em popover** (REQ-171). "Comandos da mesa" e "Importar coleção" em popover; alinhar testes do REQ-26 e REQ-165. Unitários e e2e em `editor`.
- [x] **T-167 — Organizar a mesa** (REQ-172). Popover, grade com zoom para caber, pilhas por tipo e por raridade com rótulos. Unitários (cálculo de posições em `tableLayout.ts`) e e2e em `editor`.
- [x] **T-168 — Menu de ações rápidas e ampliar no visualizador** (REQ-173). Menu "Editar carta", ampliação pela carta do visualizador, roda rola o visualizador com carta fixada; alinhar testes do REQ-168. Unitários e e2e em `editor`.
- [x] **T-169 — Investigar a imagem enviada que não aparece** (REQ-156, REQ-157). Reproduzir com MSW e com o backend real; corrigir só se a causa for do frontend (com teste que a cubra); se for do backend, Aviso de backend. Registrar a causa no devlog.
- [x] **T-170 — Compartilhar o cabeçalho do Editor e compactar a edição de coleção** (REQ-174). Reusar o cabeçalho e o popover, cobrindo também a guarda ao trocar de aba. Unitários e e2e em `editor`.

### Revisão do laboratório e do editor (FEAT-37)

- [x] **T-171 — Toasts do laboratório** (REQ-175). Cobrir pilha, expiração, dispensa, navegação e erros de campo em testes da área `lab` e do Editor.
- [x] **T-172 — Roda da mesa e visualizador** (REQ-176). Cobrir fundo com carta fixada e duas cartas diferentes sob o ponteiro e no painel, além de preservar o menu de edição e a ampliação.
- [x] **T-173 — Formulário de carta, imagem ampliada e upload** (REQ-177). Implementar o painel, upload, ajuda de Criatura e guarda de troca usando o contrato vigente. A busca completa segue T-177.
- [x] **T-174 — Modais de efeitos e habilidades** (REQ-178). Cobrir edição, cancelamento, ordem, arquivo válido e arquivo recusado sem alteração dos itens.
- [x] **T-175 — Hub e revisão das abas do laboratório** (REQ-179). Conferir coberturas e consumidores antes das remoções. Usar dados disponíveis no contrato vigente para os indicadores. Se faltar algum agregado, registrar a lacuna para a T-176. Cobrir navegação, foco, dados e build de release.
- [x] **T-176 — Acordar contrato da FEAT-37** (REQ-177, REQ-180). Acordado no CONTRATO v1.51, incluindo os três cenários adicionais da v1.50. T-171 a T-175 podem avançar com os contratos atuais.
- [x] **T-177 — Busca completa de arte e importação em lote** (REQ-177, REQ-180). Cliente, interface e cenários MSW do CONTRATO v1.51 concluídos no devlog 222. A conferência com API real fica na T-178 após a entrega do backend.
- [x] **T-178 — Completar o guia de geração e validar a FEAT-37** (REQ-181, REQ-175 a REQ-180). Guia e exemplos conferidos. Apelidos após reinício, vínculos, upload e lotes verificados com MSW desligado e API real v1.52. Resultados no devlog 223.

### Cartas de atributo e edição de build (FEAT-38)

- [x] **T-179 — Face e detalhe das cartas de atributo** (REQ-182). Dez artes locais incorporadas, face por tipo e atributos e efeitos no detalhe. Nove ícones, três títulos, arte escolhida, URL quebrada e superfícies de cartas verificadas com fixtures locais no devlog 226.
- [x] **T-180 — Editor e contrato das cartas de atributo** (REQ-182, REQ-183). Classificação e vínculo de arte integrados, com criação, edição, prévia e recusa de publicação cobertas com MSW no devlog 227.
- [x] **T-181 — Aquisição e edição da build** (REQ-184). Oferta ilimitada e disponibilidade por posse integradas a Ajustar deck e Editar build, com oferta de básicas padrão, 7/8 cópias exclusivas e resultado de booster cobertos com MSW no devlog 228.
- [x] **T-182 — Validar FEAT-38 com API real** (REQ-182 a REQ-184). Editor, catálogo, decks, builds, boosters e conteúdo legado verificados com MSW desligado e CONTRATO v1.57 no devlog 229.

### Revisão dos formulários de cartas e do guia de geração

Ordem de execução após aprovação dos critérios. A primeira etapa entrega o guia de forma independente. As etapas de interface começam pela navegação e pelas apresentações comuns, que os formulários específicos reutilizam. Para cada etapa com mudança de comportamento, registrar a falha esperada antes da implementação e executar os testes afetados.

- [x] **T-183 — Guia autossuficiente de geração de cartas** (REQ-185). Referência JSON incorporada ao guia e exemplos dos nove tipos e dos três fluxos verificados localmente. Registro no devlog 231.
- [x] **T-184 — Notificações, arte e retorno à coleção** (REQ-186 e REQ-187). Notificações com detalhe, arte única com ampliação, ajuda dos controles e retorno da carta nova à coleção. Registro no devlog 232.
- [x] **T-185 — Zona, vínculos e serviços** (REQ-188). Conferir os filtros e as validações de referência com as consultas do Editor antes de implementar os seletores e o cadastro em contexto. Cobrir cancelamento, falha, referências incompatíveis, reordenação, setas, ações obrigatórias, Mercado e Ferreiro.
- [x] **T-186 — Atributos, equipamento e fluxo de efeitos** (REQ-189). Cobrir alternância de tipo, edição de conteúdo existente, etiquetas, modificadores, preço e ajuda dos seletores do fluxo de efeito. Implementada em 2026-12-04 (devlog 234); auditada e fechada em 2026-12-07 (devlog 279), com ajuda acrescentada aos seletores de valor (fixo, fórmula, sem valor).
- [x] **T-187 — Requisitos e resultados de evento** (REQ-190). Cobrir requisitos textuais e executáveis, passos de resultado e ida e volta dos dados existentes pelo formulário. Implementada em 2026-12-04 (devlog 235); auditada e fechada em 2026-12-07 (devlog 280), com ajuda acrescentada aos seletores de estatística, duração e tipo.
- [x] **T-188 — Revisão transversal dos formulários** (REQ-185 a REQ-190). Padrões verificados em criação e edição, por teclado, em 1280×720 e 2560×1440 com MSW. Roteiro, resultados e pendências no devlog 236.

**Ajustes da revisão do Laboratório e Editor (FEAT-37, com dependência da FEAT-11 para pagamentos).** Retomada no devlog 237.

- [x] **T-189 — Toasts e modal de problemas** (REQ-191). Cobrir importação de coleção e lote, falha de consulta, dispensa, teclado e recuperação da lista.
- [x] **T-190 — Formulário, arte e miniaturas** (REQ-192). Cobrir criação, edição, retorno com alterações, larguras de desktop e estreita, ausência de arte e preservação da posição das cartas.
- [x] **T-191 — Zona e formulários de serviços** (REQ-193). Cobrir setas manuais e aleatórias por tipo, dados existentes, descarte ao desmarcar, reativação vazia, persistência, reordenação e ajudas.
- [x] **T-192 — Modal e auditoria dos efeitos** (REQ-194). Inventariar variantes, ampliar o modal e cobrir opções com execução comprovada, ida e volta de dados e navegação por teclado. Encerrada em 2026-12-07 (devlog 277): as variantes com execução comprovada têm autoria guiada; quatro lacunas sem evidência de execução ficam como pendências do REQ-194.
- [x] **T-193 — Revisão integrada dos ajustes** (REQ-191 a REQ-194). Fluxos verificados com MSW e API real nas resoluções do devlog 236. Resultados e pendências no devlog 244.
- [x] **T-194 — Restrições de pagamentos** (REQ-195). Autoria, persistência, elegibilidade e recusas validadas contra a API real do CONTRATO v1.62. Evidências no devlog 239.

**Dependência de API.** As etapas partem do contrato vigente. Se a conferência revelar uma referência que as consultas atuais não conseguem oferecer, uma validação divergente ou outro suporte de API em falta, documentar o cenário e aplicar o protocolo do ROADMAP §2 à parte afetada.

### Revisão do autor de 2026-12-07 (FIXES)

Uma tarefa por vez, nesta ordem. As tarefas sem backend seguem com MSW; as que dependem da FEAT-39 ou FEAT-40 esperam o contrato `acordado` para fechar contra a API real.

- [x] **T-195 — Fundação** (D-85, D-86, D-87, D-89). Instalar `@react-spring/web` e `@dnd-kit/*`; mover as imagens para `src/assets/` e `assets-src/avatars/`; criar `HelpBadge`, `EditableList`, `StepperModal`, `OptionExplanation`, `GlassPanel` e o ícone de modificador (REQ-215) com testes.
- [x] **T-196 — Frame de carta** (REQ-196, D-84, D-92). `CardFrame` e adaptador por tipo; aplicar no Editor e na mão.
- [x] **T-197 — Carta de atributo no Editor e mão** (REQ-197, REQ-198, D-93). Arte sem moldura (menu "Visualizar arte" e botão direito no visualizador), tipo "Atributo básico/sinérgico/aprimorado" abaixo da arte e carta da mão ampliada inteira.
- [x] **T-198 — Etiquetas e modificadores** (REQ-199, REQ-200, D-94). Etiquetas e modificadores do equipamento (e etiquetas do item) como `EditableList`, com editor, validações, ícone e marca de principal.
- [x] **T-199 — Steppers do Editor** (REQ-201, D-95).
- [x] **T-200 — Modal de efeito e importação** (REQ-202, REQ-203, D-96).
- [x] **T-201 — Encantamento e efeitos do equipamento** (REQ-204, D-97).
- [x] **T-202 — Replicação nos formulários e evento aleatório** (REQ-205, D-98).
- [x] **T-203 — Auditoria das requisições** (REQ-216) e "Voltar ao início" no laboratório (REQ-211).
- [x] **T-204 — Cabeçalho e controles da partida** (REQ-206, REQ-215, D-100).
- [x] **T-205 — Equipamentos em uso** (REQ-207, D-101).
- [x] **T-206 — Mapa como tabuleiro** (REQ-208, D-88, D-102).
- [x] **T-207 — Evento em sobreposição** (REQ-210, D-103).
- [x] **T-208 — Imagens leves no frontend** (REQ-217, parte sem contrato).
- [x] **T-209 — Novo jogo em etapas** (REQ-212 a REQ-214, D-90). Com MSW até a FEAT-39.
- [x] **T-210 — Configurações e fundo do mapa** (REQ-209, D-106). Com MSW até a FEAT-39.
- [x] **T-211 — Editor: textos de classe, afinidades, especializações e capa de coleção** (REQ-218, D-107, FEAT-39).
- [x] **T-212 — Validação da FEAT-39 e da FEAT-40 contra a API real** (REQ-209, REQ-212 a REQ-214, REQ-217). Fecha a revisão e apaga `FIXES/`.

### Revisão do autor de 2026-12-09 (FIXES)

Uma tarefa por vez, nesta ordem, todas com MSW e sem backend. A pasta `FIXES/` é apagada ao fim da T-221.

- [x] **T-213 — Ícones da interface** (REQ-219, D-108). Copiar os ícones de forma, recarga e ajuda para `src/assets/`; `HelpIcon` no `HelpBadge` e nos botões "?"; ajuda de "Criatura" como tooltip.
- [x] **T-214 — Frame da carta** (REQ-220). Carrossel da direita para a esquerda sem troca de fonte, também na linha de modificadores; medalhão do pico; raridade só em losangos; blocos de habilidade com os ícones.
- [x] **T-215 — Carta de atributo e visualizador** (REQ-221). Ícones dos atributos empilhados à esquerda, sem caixa de texto; visualizador sem "Dados completos", com id e situação abaixo do frame.
- [x] **T-216 — Mesa do Editor** (REQ-222). Frame compacto e menu de contexto em coluna.
- [x] **T-217 — Termos na caixa de texto** (REQ-223).
- [x] **T-218 — Formulário da carta** (REQ-224). Coluna única, nova ordem, prévia fixa ao vivo e ajudas.
- [x] **T-219 — Tabela de listas** (REQ-225). Componente de tabela; Habilidades e Efeitos.
- [x] **T-220 — Refino e encantamento em tabela** (REQ-225).
- [x] **T-221 — Regras do jogo** (REQ-226). Instalar `marked`, rota `/regras`, modal com âncora, links nas citações; apagar `FIXES/`.


### Revisão do autor de 2026-12-09 (segunda pasta FIXES)

Uma tarefa por vez, nesta ordem, todas com MSW; a T-228 depende do backend.

- [x] **T-222 — Frame e ícones de ajuda** (REQ-228). "?" sem padding do Editor; fonte única no letreiro; texto da carta do topo com rolagem; mesa sem título; arte padrão do atributo no frame.
- [x] **T-223 — Erros legíveis** (REQ-229). Nomes dos campos no detalhe do toast e no formulário.
- [x] **T-224 — Telas de criação divididas** (REQ-230). Duas colunas em todos os tipos; prévia sempre visível.
- [x] **T-225 — Modal de habilidade e tabelas** (REQ-231, REQ-232). Quatro etapas, custo da habilidade no formulário, textos das opções; colunas ajustadas e "Ver" limpo.
- [x] **T-226 — Missão de zona** (REQ-233). Etapas e recompensas em tabela com modal, ajudas e descrições; auditoria dos "?" nas telas de criação.
- [x] **T-227 — Id da coleção** (REQ-234).
- [x] **T-228 — Lados das setas de conexão** (D-117 (1), D-124; REQ-193, REQ-196). `/contrato` feito em 2026-12-09 (CONTRATO v1.83, aditivo FEAT-06 / FEAT-31 `acordado` na v1.84: `ZoneCard.arrowSides`, com as mensagens de `CONTENT_INVALID`); segue com MSW; validação real após `implementado (BE)`. Depois: schema e fixtures com `arrowSides`, prévia e editor com os lados salvos.

### Revisão do autor de 2026-12-10 (FIXES)

- [x] **T-229 — Ícones do frame** (REQ-235).
- [x] **T-230 — Prévia e tabelas do editor** (REQ-236).
- [x] **T-231 — Destaques, Vigor e Pico** (REQ-237).
- [x] **T-232 — Ampliação no visualizador** (REQ-238).
- [x] **T-233 — Lista de ações da zona** (REQ-239).
- [x] **T-234 — Toasts e upload de capa** (REQ-240).
- [x] **T-235 — Origem da arte nos seletores** (REQ-241, aditivo FEAT-35 / FEAT-37 validado no CONTRATO v1.90; devlog 329).
- [x] **T-236 — Fundos e ajuda dos itens** (REQ-242, devlog 330).
- [x] **T-237 — Revisar os fluxos e arquivar as referências** (devlog 331). Composição verificada pelos prints e vídeo, fluxos visuais conferidos em 1280×720 e 2560×1440, referências arquivadas em `docs/visual-references/` e `FIXES` removida. Roteiro entregue para o teste do autor na pausa do Momento 2.

- [x] **T-238 — Revisão visual complementar do Momento 2** (REQ-243, devlog 332). Verificada em 1280×720 e 2560×1440. Referências arquivadas e FIXES removida.
- [x] **T-239 — Corrigir o popover e o menu das cartas** (REQ-244, devlog 333). Verificada em Chromium nas duas resoluções da revisão. Seis prints arquivados e FIXES removida.
- [x] **T-240 — Carta de evento aleatório e ícone de símbolos quaisquer** (REQ-245, REQ-246; D-125, devlog 336). Aprovada pelo autor em 2026-12-14. Referências arquivadas e FIXES removida.
- [x] **T-241 — Catálogo de ícones de recurso e `ResourceIcon`** (REQ-249, D-126, D-127, devlog 343). Imagens em `assets-src/resources/` e `src/assets/resources/`, catálogo fechado de ids, componente com seta, rótulo de valor e tooltip nas quatro partes, e os novos termos no `termCatalog`, com o nome até os textos do autor chegarem. Testes unitários e vitrine no laboratório (REQ-07).
- [x] **T-242 — Ícones nos efeitos dos desfechos** (REQ-247, D-128, devlog 344). Mapeamento ação → ícone, rótulo e seta em `RandomEventFace`, e fim da repetição de texto. Unitários e e2e em `party` e no editor.
- [x] **T-243 — Ícones de recurso no HUD, evento, combate, mercado e cofre** (REQ-248, D-129, devlog 345). E2e em `party` nas duas resoluções.
- [x] **T-244 — Textos dos tooltips de recurso** (REQ-249, D-130, devlog 346). Textos aprovados pelo autor no catálogo; fim do fallback.
- [x] **T-245 — Rodada e Limiar de fuga com destaque** (REQ-250, D-131, devlog 350). Formas alternativas no catálogo de termos, entradas `round` e `escapeThreshold`, e o termo destacado na linha do limiar da carta de evento. Testes unitários e e2e da carta.
- [x] **T-246 — Regras executáveis dos eventos em tabela com etapas** (REQ-251, D-132, devlog 352). As cinco listas no `GuidedList`. Unitários em `CardForm.test.tsx` (inclui ajustar os testes atuais que usam os campos soltos e "Subir"/"Descer") e e2e no editor.
- [x] **T-247 — Corpo da carta de combate no layout do evento** (REQ-252, D-133, devlog 354). Remove a caixa de texto e a faixa rolante. Mostra os blocos por inimigo com a grade de modificadores em duas colunas e os desfechos "Coisa boa" e "Coisa ruim" nas visões de edição e in-game. Unitários em `CombatEventCard.test.tsx` e `cardFace.test.ts`, com ajustes nos testes atuais que esperam a faixa e as linhas de texto, mais e2e em `party` e no editor.
- [x] **T-248 — Ícones de inimigo no canto da carta de combate** (REQ-252, D-133, devlog 355). Fileira por inimigo com tipos, vida, comportamento e elemento, bases no estilo do medalhão de Pico, tooltips e nomes acessíveis, e emojis provisórios. Unitários e e2e da carta nas duas resoluções.
- [x] **T-249 — Carta de combate no painel e no relatório de combate** (REQ-253, D-134, devlog 357). `CombatPanel` com a carta in-game sem desfechos; `CombatReport` recebe o mapa de cartas e mostra a carta com o desfecho decidido. Unitários em `CombatPanel.test.tsx` e e2e em `party` (`trade-combat-finish.spec.ts` ou arquivo novo) nas duas resoluções.
- [x] **T-250 — Carrossel de inimigos e ícone de Vigor na carta de combate** (REQ-254, D-135, devlog 359). Setas sobre a moldura, troca infinita, só a fileira de ícones do inimigo visível, animação com movimento reduzido e alinhamento do Vigor na grade. Unitários em `CombatEventCard.test.tsx` (1, 2 e 3 inimigos, volta nas duas direções, teclado) e e2e em `party` e no editor.
- [x] **T-251 — Ícones de descarte e de seleção de atributo** (REQ-247, D-136, devlog 360). Mover as imagens para `assets-src/actions/` e `src/assets/actions/`, registrar no catálogo de ícones (`/assets`), acrescentar ao `ResourceIcon` e ao `effectIcons` pela tabela do REQ-247. Unitários em `effectIcons.test.ts`; e2e de um desfecho com descarte.
- [x] **T-252 — Desfechos opcionais na carta de combate** (REQ-255, D-137). Esconder o bloco vazio no `CombatEventFace`, liberar os campos em branco no formulário de combate e gravar `{ "text": "", "steps": [] }`; MSW com uma fixture de combate sem coisa ruim. Unitários em `CombatEventCard.test.tsx` e `CardForm.test.tsx`; e2e no editor e em `party`. Depende do aditivo da CONTRATO 1.92 no backend (`implementado (BE)` na 1.94, 2026-12-16: liberada).
- [x] **T-253 — Ícones compostos no canto da carta de combate** (REQ-256, D-138). Separar o glifo em principal e selo em `enemyIcons.ts`, encaixe quadrado fixo no `CardFrame.css`, largura mínima do título e quebra da fileira. Unitários em `CombatEnemyIcons.test.tsx`; e2e na grade e na prévia do Editor com 1, 2 e 3 tipos de inimigo.
- [x] **T-254 — Ícones na linha do inimigo, margem da rolagem e popover da carta** (REQ-257, D-139). `CombatEventFace`, `CardFrame`, `cardFace`, `terms.ts`, `parts.tsx`, `CombatEventCard.tsx` e o CSS do popover. Unitários em `CombatEnemyIcons.test.tsx` e `CombatEventCard.test.tsx`; e2e no Editor. Devlog 367.
- [x] **T-255 — "Vez" com destaque** (REQ-258, D-140). Entrada `turn` em `terms.ts` com as formas "vezes suas" e "vez sua". Unitários em `TermText.test.tsx`/`splitTerms`; e2e na coisa ruim do evento no Editor (visualizador e popover). Popover: desfechos do `RuleBlock` com `TermText`. Devlog 368.
- [x] **T-256 — Popover de informações horizontal** (REQ-259, D-140). CSS do `overlay-popover--card` e da `card-info`, colunas no `FullCard` de evento de combate e de equipamento, grade dos modificadores. Unitários das classes/estrutura; e2e no Editor com a janela larga e estreita. Devlog 369.
- [x] **T-257 — Legibilidade dos desfechos** (REQ-260, D-141). CSS de `.event-rewards` e `.event-reward--effect`, rótulo e termo `rewardDeck` (`RandomEventFace.tsx`, `terms.ts`), `effectIcons.ts` (`loseMount`, `drawCards`), Vigor nos efeitos e filtro dos modificadores (`kit.css`). Unitários em `effectIcons.test.ts`, `RandomEventFace.test.tsx` e `TermText`; e2e no evento do Editor e no combate (filtro do `ModifierIcon`). Devlog 370.
- [x] **T-258 — Subtítulo do evento de combate sem tooltip** (REQ-261, D-141). `CardFrame.tsx`. Unitário e e2e no evento de combate do Editor. Devlog 371.
- [x] **T-259 — Estabilizar o e2e do carrossel de inimigos** (REQ-254). Só teste, sem mudança de comportamento: `editor/combat-card.spec.ts` "REQ-254: carrossel de inimigos… Vigor alinhado" falha às vezes (2px em `x` entre Vigor e Defesa) quando o arquivo roda inteiro em paralelo; reproduzido no commit `2a48864`, antes da T-258 (devlog 371). Hipótese: as medidas depois do `expect.poll` são lidas de novo, fora da espera, e podem pegar o deslize do carrossel ainda em curso. Pronto quando o teste passa em `--repeat-each=10` com o arquivo inteiro, sem afrouxar a tolerância de 1px. Devlog 372.
- [x] **T-260 — Ajustes do evento de combate e dos desfechos** (REQ-262, D-142). `CombatEventCard.tsx` (ordem do Comportamento), `terms.ts` (formas de `rewardDeck`, termo `attributeDeck`), `cardFace.ts` (rótulos), `CombatEventFace.tsx` (índice), `RandomEventFace.css` (borda, centralização, espaço), fixture "Carroça na estrada" e `docs/PROMPT-GERACAO-DE-CARTAS.md`. Unitários nos testes da área; e2e no combate e no evento do Editor. Devlog 373.
- [x] **T-261 — Classes, efeitos e descrição na face** (REQ-263, D-144). `cardFace.ts` (frase de classes, efeito sem rótulo de polaridade), `CardFrame.tsx` (`AbilityBlockView` com o texto; números com sinal coloridos). Unitários na área; e2e no equipamento do Editor. Devlog 380.
- [x] **T-262 — Materiais de refino em miniatura** (REQ-263, D-144). `CardFrame.tsx` e a miniatura de recompensa de `RandomEventFace.tsx` reaproveitada, com o rascunho no Editor. Unitário e e2e no equipamento do Editor. Devlog 381.
- [x] **T-263 — Ícones de modificador e tabelas do editor** (REQ-263, D-144). `CardFrame.css` (coluna sem quadro, 1,5×, filtro do REQ-260) e CSS das tabelas "Materiais" e "Slots", via `/visual`; e2e no equipamento do Editor. Devlog 382.

### FEAT-41 — Realinhar equipamento (D-145)

- [x] **T-264 — Contrato e MSW** (REQ-264 a REQ-266). Schemas, tipos, chaves e motivos, estado legado, ofertas, operação e resultado. Fixtures e testes com as duas armas do CONTRATO v1.97.
- [x] **T-265 — Laboratório e principal por cópia** (REQ-264). Controles, limites e apresentação do estado nos locais do REQ-79 e no ferreiro.
- [x] **T-266 — Escolha e lote do ferreiro** (REQ-265). Oferta, seleção, lista e envio. Cobrir Oficina, alvo quebrado e reordenação.
- [x] **T-267 — Resultado e recusas** (REQ-266). Testar sucesso automático, falha, operação ignorada e erros com MSW. Verificar o fluxo integrado.
- [x] **T-268 — Validar FEAT-41 contra a API real** (REQ-264 a REQ-266). MSW desligado, executar os sete cenários do CONTRATO v1.97 §FEAT-41, incluindo pedidos inválidos diretamente à API. Excluir os casos exclusivos dos e2e do backend. Registrar resultados antes de marcar como validada.
- [x] **T-269 — Termos de resistência e imunidade a elemento** (REQ-267, D-146). Dois termos novos no catálogo de termos (`src/ui/terms.ts`), com as formas por elemento geradas dos rótulos de elemento. Os textos dos tooltips são aprovados pelo autor na tarefa (D-20). Testes do REQ-267 no `splitTerms`/`TermText` e e2e na prévia da carta do editor. Contrato sem mudança.
- [x] **T-270 — Correções de leitura da carta de equipamento** (REQ-268, D-147). Ordem das caixas, valor e tamanho dos ícones de modificador, texto do escudo, alvo da habilidade, cor de "X% mais/menos" e termos novos (turno e ciclo de combate, elementos, vulnerabilidade a elemento, "metade do dano"). Testes do REQ-268 no `cardFace`, no `CardFrame`, no `splitTerms` e e2e na prévia da carta do editor. Pedido de reescrita de textos ao backend (Aviso de backend). Contrato sem mudança.

### FEAT-42 — Amplificar habilidades (D-148)

CONTRATO v1.106, `validado`. P-03 a P-06 aprovadas em 2026-12-17.

- [x] **T-271 — Contrato e MSW** (REQ-269 a REQ-271). Schemas e tipos de `AbilityAmplify`, `AbilityAmplifyOption`, `amplify` nas ações, `amplifiedUnits` e motivos novos; legado sem `amplify` = `null` (no conteúdo da carta, ausente é lido como `null` sem normalizar, para o editor devolver o que recebeu). Fixtures com `fixture.rune-axe` e os cenários do CONTRATO §FEAT-42.
- [x] **T-272 — Amplificar na face da carta** (REQ-269). Parágrafo no `cardFace`/`CardFrame` e no popover; termo `amplify` no catálogo de termos (tooltip aprovado pelo autor, D-20). Testes do REQ-269 e e2e na prévia da carta.
- [x] **T-273 — Usar habilidade amplificada** (REQ-270). Seletor de unidades e escolha de cópias no combate e no Preparar, registro do combate e recusas. e2e com MSW no combate e fora dele.
- [x] **T-274 — Amplificar no editor** (REQ-271). Seção na etapa "Números e custo" do `StepperModal` da habilidade, prévia e erro `CONTENT_INVALID`. e2e no editor.
- [x] **T-275 — Validar FEAT-42 contra a API real** (REQ-269 a REQ-271). MSW desligado, cenários do CONTRATO §FEAT-42; registrar os resultados antes de marcar como validada.
- [x] **T-276 — Revisão do conteúdo existente** (D-148, README AC1 e AC2). Faces dos 12 equipamentos aprovados na T-203 conferidas no Chromium (Editor e combate simulado). Lote mantido em rascunho. Devlog 398.

### Ajustes de leitura

- [x] **T-277 — Leitura das cartas** (REQ-272, D-149). Alvos e Amplificar (REQ-269) validados na API real. Ganho direto de Poder revisado (devlog 399).
- [x] **T-278 — Títulos das caixas do equipamento** (REQ-272). [Efeitos] em destaque, "[Refino] Até +{N}" numa linha e a nota "Materiais por tentativa" no canto inferior direito (devlog 400, 404).
- [x] **T-279 — Alinhar Amplificar no parágrafo da habilidade** (REQ-269, REQ-272, D-150). Face (`CardFrame`) e popover com texto da habilidade e `amplify.text` num só parágrafo; forma "amplificar" no termo `amplify`. Testes do REQ-269 atualizados e e2e na prévia da carta (devlog 403).
- [x] **T-280 — Desvantagem elemental com destaque** (REQ-268, D-151). Termo `elementalDisadvantage` no catálogo de termos, com a forma minúscula; vale em todo texto que passa pelo destaque de termos (face, popover, efeitos, combate). Testes do REQ-268 no `splitTerms` e e2e na prévia da carta (devlog 406).

#### FEAT-43 — Lista global de habilidades (D-152). Contrato `acordado` na v1.109.

- [x] **T-281 — Cliente da lista de habilidades** (CONTRATO FEAT-43). Tipos e validação (`LibraryAbility`, `EditorAbility`, `AbilityPage`, `SpecializationRef`, `EnchantmentKind` `ability`, `abilityIds`, `specializationRestriction`), consultas e mutações, fixtures e handlers do MSW.
- [x] **T-282 — Aba "Habilidades" com tabela paginada e filtros** (REQ-273). e2e no editor.
- [x] **T-283 — Página da habilidade** (REQ-274, REQ-276). Migra o conteúdo do modal em etapas para a página; tira o stepper de habilidade. e2e no editor.
- [x] **T-284 — Seletor de classes e especializações** (REQ-277). Componente em `src/ui/`, usado na restrição de classe do equipamento e na face. e2e no formulário de equipamento.
- [x] **T-285 — Lista suspensa de habilidades com "Ver" e "Editar"** (REQ-275). Equipamento, inimigo de evento de combate e ferreiro. e2e no editor.
- [x] **T-286 — Slot de habilidade** (REQ-278). Editor, carta e tela do ferreiro. e2e no editor e no ferreiro.
- [x] **T-287 — Validar a FEAT-43 contra o backend real** (`/retorno-backend`), com o relatório da migração (todas as coleções; sobretudo `123-123-123`).
- [x] **T-288 — Lista suspensa de habilidades na montaria, na etapa de missão e no chefe final** (REQ-275), e a lista "Cartas afetadas" na importação com substituição. e2e no editor.
- [x] **T-291 — Bloco do inimigo no popover** (REQ-280, D-155, devlog 424). Unitários em `CombatEventCard.test.tsx`; e2e em `combat-card.spec.ts`.
- [x] **T-290 — Fundo da carta de montaria** (REQ-242, REQ-167, D-154, devlog 422). Unitários no frame e na face; e2e na mesa do Editor.
- [x] **T-289 — Duração «Enquanto esta habilidade contínua estiver ativa» na habilidade global** (REQ-279, D-153). Aditivo FEAT-43 (CONTRATO v1.115). Esquema de `effects.ts`, opção na página da habilidade e fixture do MSW. e2e no editor. Aditivo validado na API real (devlog 414). Validação completa da FEAT-43 na T-287.

#### Aditivo FEAT-05 — Saves paginados (D-156). Contrato `proposto (FE)` na v1.117.

- [x] **T-292 — Cliente da lista paginada de saves** (REQ-14, REQ-46, CONTRATO aditivo FEAT-05). `PartyQuery`, `PartyPage`, `useParties(query)` com a página anterior visível, `PARTY_QUERY_INVALID`; fixtures e handlers do MSW com páginas prontas por consulta; alinha a Doação do laboratório a `pageSize=50` e os testes que usam `partiesKey`. e2e da Doação no laboratório.
- [x] **T-293 — Tabela, ordenação e paginação** (REQ-14, REQ-281; REQ-283 para ordem, página e tamanho). Alinha os testes do REQ-14, REQ-17 e REQ-96 à tabela. e2e em `tests/e2e/app/` (devlog 427).
- [x] **T-294 — Filtros** (REQ-282; REQ-283 para os filtros). e2e em `tests/e2e/app/` (devlog 428).
- [x] **T-295 — Volta a `/` com a mesma consulta** (REQ-283, último critério). e2e em `tests/e2e/party/` (devlog 429).
- [x] **T-296 — Validar o aditivo contra o backend real** (`/retorno-backend`). Os 14 cenários passaram contra a API real (CONTRATO v1.120).

#### Correções do Novo jogo (D-157). Aditivo FEAT-39 (`strengths`, `weaknesses`) validado pelo frontend na v1.123.

- [x] **T-297 — Fundo em movimento, troca de etapa e modal do avatar** (REQ-284). e2e em `tests/e2e/party/new-game.spec.ts`. Move os prints de `FIXES/` para `docs/visual-references/correcoes-2026-12-21/`.
- [x] **T-298 — Cliente: pontos fortes e fracos da classe** (CONTRATO aditivo FEAT-39). `strengths` e `weaknesses` no esquema da classe (padrão `[]` para conteúdo antigo), no `PUT` do Editor e nas fixtures do MSW.
- [x] **T-299 — Apresentação da classe e ícone de atributo com arte** (REQ-285, dois primeiros critérios). e2e em `new-game.spec.ts`.
- [x] **T-300 — "Pontos fortes" e "Pontos fracos" no Editor de classes** (REQ-285, último critério). e2e no editor.
- [x] **T-301 — Ajuda, ícones e "Restaurar padrão" na Build** (REQ-286). e2e em `new-game.spec.ts`.
- [x] **T-302 — Validar o aditivo contra o backend real** (`/retorno-backend`). Fecha D-157 e apaga `FIXES/` (se ainda existir).

### Novo jogo — galeria padrão e upload (D-158, REQ-287)

- [x] **T-303 — Conferir o catálogo e coordenar o conteúdo padrão com o backend.** Identificar a fonte ativa (MSW ou API) e comparar IDs, origem e URLs com os arquivos do devlog 438. Alinhar com o backend a carga inicial e a atualização sem duplicar registros, sobrescrever edições ou romper vínculos. Verificar a procedência dos itens suspeitos antes de propor remoção.
- [x] **T-304 — Reproduzir e diagnosticar o upload.** Seguir o roteiro do devlog 438. Registrar a primeira divergência e encaminhar ao backend se aplicável. Antes de corrigir o frontend, demonstrar a falha em teste do REQ-287. Cobrir também o envio recusado e a escolha livre.
- [x] **T-305 — Validar a galeria e o envio.** Após a entrega do conteúdo, validar REQ-287 no navegador com API real e MSW desligado. Conferir os 12 retratos, uploads preservados, criação do grupo e retrato no cabeçalho e na ficha. Registrar evidências e pendências.
- [x] **T-306 — Alinhar a apresentação da classe e a largura do modal do avatar** (REQ-288, D-159). Altera `NewGameClass.tsx` e `NewGame.css`; remove o que fica sem uso (`otherLevels`, `affinityText` se ninguém mais usar, estilos de `.new-game__affinities` e dos cartões de especialização). Ajusta os testes do REQ-285 em `NewGame.test.tsx`. e2e em `tests/e2e/party/new-game.spec.ts`.

### Novo jogo — conteúdo padrão das classes (D-160, REQ-289)

- [x] **T-307 — Nome embaixo dos ícones da especialização** (REQ-289, 1º critério). Altera `SpecializationAttributes` em `NewGameClass.tsx` e o CSS. Testes do REQ-289 em `NewGame.test.tsx` e e2e em `tests/e2e/party/new-game.spec.ts`. Só com MSW; não depende do backend.
- [x] **T-308 — Validar o conteúdo padrão contra o backend real** (`/retorno-backend`, REQ-289, 2º e 3º critérios). Depende de o backend entregar o Aditivo FEAT-39 "Conteúdo padrão das classes". Rodar os cenários do contrato com o MSW desligado e conferir as 12 classes no navegador.

### Novo jogo — especializações só com ícones (D-161, REQ-290)

- [x] **T-309 — Alinhar a lista de especializações e a ajuda do título** (REQ-290). Altera `NewGameClass.tsx` (uma linha de ícones sem rótulo, `HelpBadge` em "Especializações") e o CSS; remove o que ficar sem uso. Ajusta os testes do REQ-288 e do REQ-289 em `NewGame.test.tsx` e o e2e em `tests/e2e/party/new-game.spec.ts`. Só com MSW; não depende do backend.

### Novo jogo — ordem, tipografia e grafo da Build (D-162, REQ-291 a REQ-293)

- [x] **T-310 — Ordem alfabética, divisores das especializações e proporção dos ícones** (REQ-291). Altera `NewGameClass.tsx` (ordena com `localeCompare('pt-BR', { sensitivity: 'base' })`, `<hr>` entre especializações) e o CSS de `AttributeIcon` e `.new-game__art` (`object-fit: contain`). Testes em `NewGame.test.tsx` e e2e em `tests/e2e/party/new-game.spec.ts`. Só com MSW; não depende do backend.
- [x] **T-311 — Paleta tipográfica por classe e cabeçalho da classe na Build** (REQ-292). Baixa as 12 fontes (woff2 latin + OFL) para `src/assets/fonts/`, cria `src/ui/classTypography.ts` (estilo por `playerClass` e por `id` de especialização, `satisfies Record<PlayerClass, …>`) e o CSS; aplica no nome das especializações e no cabeçalho novo de `NewGameBuild.tsx`. Testes e e2e na área `party`. Só com MSW; não depende do backend.
- [x] **T-312 — Layout da Build, química, anel da trava, "Como montar" e Esquiva** (REQ-293). Altera `NewGameBuild.tsx` e o CSS (card à esquerda, grafo maior, destaque e tooltip de química, anel com `lockMinimums`, título e parágrafo novos, escala do glifo de Esquiva em `kit.css`); ajusta os testes do REQ-214. Testes e e2e na área `party`. Só com MSW; não depende do backend.

### Mapa legível e destaque de interação (D-163, REQ-294 a REQ-297)

- [x] **T-313 — Peças maiores e "onde estou"** (REQ-294, REQ-295). Altera `PartyMap.tsx`, `MapCamera.tsx` (centrar ao abrir e quando a vez chega ao host) e o CSS da peça (tamanho fixo, arte inteira, faixa do título, moldura pulsante, selo). Testes e e2e na área `party`. Só com MSW; não depende do backend.
- [x] **T-314 — Destaque de interação e mini menu no mapa, inventário, equipamento e montaria** (REQ-296). Contorno e mini menu a partir das listas prontas do backend; os botões reaproveitam as intenções existentes (`move`, `prepare`/`activate`, `useAbility`). Testes e e2e na área `party`. Só com MSW; os campos já estão validados contra o backend.
- [x] **T-315 — Contrato e destaque das cartas da mão** (REQ-297). Começa por `/contrato` (campo com as cartas da mão utilizáveis agora e a intenção de cada uma) e pelo Aviso de backend; a implementação só entra depois do acordo. Depende do backend.

### Revisão da partida — fila aprovada (D-164)

- [x] **T-316 — Conferir o saldo inicial** (REQ-36, FEAT-08). Comparar configuração na criação, primeiro turno humano e HUD antes de agir. Verificar também o saldo após uma ação e a renovação da vez.
- [x] **T-317 — Diagnosticar as artes das zonas** (REQ-294). Comparar na coleção 123-123-123 uma zona com arte visível, uma com arte cadastrada ausente na mesa e uma sem arte, se disponível. Corrigir a causa comprovada.
- [x] **T-318 — Manter o desfecho no encontro** (REQ-299). Retirar o resultado persistente do mapa antes de reorganizar o palco.
- [x] **T-319 — Expandir o mapa e corrigir o arrasto** (REQ-298). Conferir todos os painéis auxiliares.
- [x] **T-320 — Ajustar composição e transições da mão** (REQ-300). Validar em conjunto com o espaço do mapa.
- [x] **T-321 — Guiar a progressão da coleção** (REQ-301). Auditar dados e lacunas antes de definir eventual proposta de contrato.
- [x] **T-322 — Alinhar o popover da zona na passagem de dimensão** (REQ-139, REQ-95). Defeito visto na validação da T-321 (devlog 459): o popover da zona antiga continua aberto, com o título "…" e "Travessias com: nenhuma", até recarregar. Altera `PartyMap.tsx`; testes e e2e na área `party`. Só com MSW; não depende do backend.
- [x] **T-323 — Alinhar o e2e do teclado à ordem alfabética das classes** (REQ-115, REQ-116, REQ-291). Desde a T-310, "Guerreiro" vem antes de "Ladino", e num grupo de rádios sem escolha o Tab entra pelo primeiro. O teste "campanha solo com teclado" ainda espera chegar a "Ladino" pelo Tab. Novo percurso: Tab até "Guerreiro" (foco visível), Espaço marca, seta para a direita marca "Ladino" (foco visível), seta para a esquerda volta a "Guerreiro"; o resto do teste não muda. Altera só `tests/e2e/party/solo-layout.spec.ts`; a tela não muda e não depende do backend.

### Tolerância nas prioridades da IA (FEAT-45, CONTRATO v1.139)

- [x] **T-324 — Tolerância das prioridades no laboratório** (REQ-106, REQ-161, REQ-162; D-168). Chave em `labConfig.ts` (schema, padrão, limites), MSW, rótulo, ajuda e campo no quadro "Prioridades dos ajudantes". Unitários e e2e da área `lab`.
- [x] **T-325 — Validar a FEAT-45 com a API real** (REQ-106). MSW desligado e API na v1.139: os quatro cenários do contrato pela tela, conferindo os corpos HTTP. Anotar a configuração antes e restaurá-la depois. Depende da T-324 e da API atualizada.

### Critérios extras dos inimigos (FEAT-46, CONTRATO v1.143)

- [x] **T-326 — Alinhar o cliente aos critérios de alvo e de habilidade** (REQ-60, REQ-161, REQ-162; D-169). `targetPriority`, `area` e `finisher` nos schemas, `enemyTargetPriorities` em `labConfig.ts`, MSW, quadro de alvo no laboratório e preservação no Editor. Unitários e e2e da área `lab`.
- [x] **T-327 — Validar a FEAT-46 com a API real** (REQ-60). MSW desligado e API na v1.143: os oito cenários do contrato, o 4 por HTTP (a tela não envia outros perfis). Anotar a configuração antes; usar uma coleção de teste com a carta em rascunho e apagá-la no fim; terminar com o reset. Depende da T-326 e da API atualizada.

### Fases e ataque anunciado (FEAT-47, CONTRATO v1.147)

- [x] **T-328 — Fases e ataque anunciado no cliente** (REQ-302, REQ-303; D-170). `phases`, `telegraphed`, `phase`, `announcement` e as três transições nos schemas; campo de fases e caixa de anúncio no Editor; fases na carta; painel, relatório e apresentação; MSW. Unitários e e2e das áreas `party` e `editor`.
- [x] **T-329 — Validar a FEAT-47 com a API real** (REQ-302, REQ-303). MSW desligado e API na v1.147: os oito cenários do contrato, com as campanhas do preparador. Usar uma coleção de teste e apagá-la no fim. Depende da T-328 e dos ids das campanhas.

### Revisão da partida pela pasta FIXES (D-171)

- [x] **T-330 — Tirar o registro lateral e ampliar equipamentos e cabeçalho** (REQ-304, REQ-305). Pontos 2, 6, 8 e 9. Vem primeiro porque define o espaço das demais.
- [x] **T-331 — Detalhe da carta em tamanho grande** (REQ-306). Pontos 3 e 10.
- [x] **T-332 — Popover horizontal da zona e setas do autor** (REQ-307). Ponto 1. Move as 8 setas de `FIXES/`. Corrige os acentos quebrados ("?") de `zoneActionHelp.ts`, textos que o tooltip mostra.
- [x] **T-333 — Fluidez da mão** (REQ-308). Ponto 4.
- [x] **T-334 — Inventário em grade e largura dos modais** (REQ-309). Pontos 11 e 12. Depende da T-331.
- [x] **T-335 — Pasta TCG como pasta de cartas** (REQ-310). Ponto 13. Depende da T-331 e da T-334.
- [x] **T-336 — Palco do combate e convite** (REQ-311). Ponto 7. Depende da T-330.
- [x] **T-337 — Contrato de um inimigo por bloco** (REQ-312). Ponto 7. README 14 e 18.1 (nova revisão do Apêndice B), CONTRATO e Aviso de backend, com a migração das cartas com `count` maior que 1 (3 na `base` e 16 na 123-123-123).
- [x] **T-338 — Um inimigo por bloco no cliente e no Editor** (REQ-312). Acordo fechado no CONTRATO v1.155. O cliente ignora `count` e `copyIndex` em respostas gravadas antes da mudança. Termina com a validação dos oito cenários na API real; o cenário 6 usa um save criado antes de atualizar o backend.
- [x] **T-339 — Conferir os pontos e apagar `FIXES/`** (REQ-304 a REQ-312). Conferir cada ponto contra o print em 1280×720 e 2560×1440 e só então apagar a pasta.
- [x] **T-340 — Estabilizar a prévia e paginar os decks da dimensão** (REQ-313).

### Modo de jogo, continuar campanha, tempo da partida e início da vez (D-177)

- [x] **T-341 — Contrato da FEAT-48** (REQ-314 a REQ-319). Proposto no CONTRATO v1.158, com README B.32. Acordo fechado no CONTRATO v1.159.
- [x] **T-342 — Overlay de início da vez** (REQ-320). Não depende do contrato; pode ser feita enquanto o backend implementa a FEAT-48. E2E de `party`.
- [x] **T-343 — Cliente e fixtures da FEAT-48** (REQ-315, REQ-317 a REQ-319). `src/api/` e MSW: dimensões do catálogo, campos novos do save, aviso de tempo e resumo visto. Depende da T-341.
- [x] **T-344 — Tela Modo de jogo** (REQ-314, REQ-315). Rota `/jogar`, cabeçalho compartilhado e "Jogar" na inicial. E2E de `app`, com os que hoje partem de "Novo jogo" ajustados. Depende da T-343.
- [x] **T-345 — Tela da campanha** (REQ-316, REQ-317). Rota `/jogar/campanha`, tabela com colunas próprias, "Voltar" de `/novo` e volta à tela de origem. E2E de `app` e `party`. Depende da T-344.
- [x] **T-346 — Tempo da partida** (REQ-318, REQ-319). Avisos na tela da partida e tempo no painel de conclusão. E2E de `party`. Depende da T-343.
- [x] **T-347 — Validação integrada da FEAT-48** (REQ-314 a REQ-319). Os doze cenários do contrato na API real, com MSW desligado. Depende das T-343 a T-346 e do backend entregue.

### Revisão visual solo (D-180)

- [x] **T-348 — Build** (REQ-321)
- [x] **T-349 — Modo de jogo** (REQ-322)
- [x] **T-350 — Campanha** (REQ-323) FEAT-49 validada com MSW e API real (CONTRATO v1.164). S1 a S6, páginas de dois, limites, desempates e paginação por altura. Inicial preservada. Devlog 498.
- [x] **T-351 — Classe** (REQ-324) Validada com MSW desde 1280×720. Devlog 499.
- [x] **T-352 — Mão** (REQ-325)
- [x] **T-353 — Objetivos** (REQ-326)
- [x] **T-354 — Mapa** (REQ-327)
- [x] **T-355 — Encontro** (REQ-328)
- [x] **T-356 — Ativação e pagamento** (REQ-329)

### Revisão do autor de 2026-12-28 (D-183)

- [x] **T-357 — Fonte, botão "X" e retomada** (REQ-330, REQ-343). Pontos 3, 7 e 10.
- [x] **T-358 — Novo jogo: classe e build** (REQ-331, REQ-332). Pontos 1 e 2.
- [x] **T-359 — Cabeçalho, mapa e popover da zona** (REQ-333 a REQ-335). Ponto 9.
- [x] **T-360 — Evento aleatório, Desistir, Fugir e voltar ao mapa** (REQ-336, REQ-337, REQ-342). Pontos 3 e 8.
- [x] **T-361 — Carta do inimigo e Objetivos** (REQ-338, REQ-343). Pontos 4 e 6.
- [x] **T-362 — Arena do combate e menu do inimigo** (REQ-339, REQ-340). Ponto 5.
- [x] **T-363 — Apresentação das transições do combate** (REQ-341). Ponto 5.
- [x] **T-364 — FEAT-50 no cliente** (REQ-344, REQ-345). Pontos 4, 5, 6, 9 e 11. Contrato `acordado` (v1.168): tipos, fixtures do MSW, telas e Editor. Fica pronta antes de o backend local ser atualizado.
- [x] **T-365 — Validar a FEAT-50 com a API real** (REQ-344, REQ-345). Os doze cenários, com MSW desligado.
- [x] **T-366 — Conferir os pontos e arquivar `FIXES/`.** Mover as imagens para `docs/visual-references/correcoes-2026-12-28/` e apagar a pasta.

### Manutenção dos e2e (2026-12-28)

- [x] **T-367 — Corrigir os sete e2e antigos que falham** (REQ-49, REQ-155, REQ-158, REQ-164, REQ-170, REQ-257, REQ-259). Falham desde antes da T-364 (commit `6cca145`, devlog 523). Para cada um: achar a causa e o commit que a trouxe; se o teste ficou para trás de um comportamento aprovado, atualizar o teste; se o produto deixou de cumprir o REQ, corrigir o produto. Nenhum teste é apagado, pulado ou afrouxado, nem ganha tempo de espera maior sem a causa conhecida. Se corrigir exigir mudar um REQ, parar e perguntar. Requisitos sem mudança.
  - `editor/collections.spec.ts:135`: o teste espera três abas; a tela tem também "Habilidades".
  - `editor/avatars.spec.ts:3`: espera "Sem imagem" no primeiro avatar; aparece "Avatar A · test-avatar-a".
  - `party/images.spec.ts:51`: espera o Avatar B sem imagem; a fixture traz uma.
  - `editor/card-form.spec.ts:517`: não encontra "Tipo de zona do deck 1" na Dimensão de Teste.
  - `editor/combat-card.spec.ts:87`: o corpo da carta "Lobos Uivantes" não tem mais rolagem, e o teste precisa dela para medir a margem.
  - `editor/combat-card.spec.ts:416` e `party/images.spec.ts:5`: tempo esgotado em 30 s; causa a descobrir.
  - **Pronto quando:** os sete passam em três rodadas seguidas, os demais testes dos cinco arquivos continuam passando e o devlog diz, para cada um, se o erro era do teste ou do produto.
- [x] **T-368 — Estabilizar o e2e do REQ-193** (REQ-193). `editor/card-form.spec.ts:330` falha às vezes: salva duas vezes e, na segunda, a espera por "Carta salva." aceita o aviso do primeiro salvamento, que ainda está na tela. O teste sai da página antes de o segundo salvamento terminar e abre "Descartar alterações?" (devlog 525). Fazer o teste esperar o fim do segundo salvamento, sem espera fixa, sem repetição automática e sem perder nenhuma verificação. Pronto quando: com a resposta do salvamento atrasada em 400 ms (hoje falha 3 de 3), passa; e passa em 20 repetições seguidas sem atraso. Se a causa estiver no produto, parar e perguntar. Requisitos sem mudança.
- [x] **T-371 — Estabilizar os e2e do REQ-306 e do REQ-338** (REQ-306, REQ-338, REQ-138). Três testes falham às vezes por erro do teste, não do produto (devlog 475, 528 e 529). Só mudam os testes, sem espera fixa, sem repetição automática, sem aumentar tempo de espera e sem perder nenhuma verificação. Se a causa estiver no produto, parar e perguntar. Requisitos sem mudança.
  - `party/table.spec.ts:390` (REQ-306) e `party/table.spec.ts:455` (REQ-138): o clique direito na zona acontece antes de a carta dela chegar do catálogo. Nesse intervalo a peça mostra "…" no lugar do nome e não há detalhe para abrir. O teste passa a esperar o nome da zona na peça antes de clicar.
  - `party/combat-card.spec.ts:54` (REQ-338): o teste mede o nome e depois os ícones, em dois momentos, enquanto a carta ainda entra em cascata. Os dois passam a ser medidos no mesmo quadro.
  - **Pronto quando:** com as cartas do catálogo atrasadas em 1,5 s (alteração temporária), os dois testes da zona passam nas duas resoluções; os três testes passam em 40 repetições com 6 processos em paralelo; e os demais testes dos dois arquivos continuam passando.
- [x] **T-372 — Investigar o e2e instável do REQ-304** (REQ-304, REQ-334). `party/stage.spec.ts:21`, em 1280×720, falha às vezes: do topo de "Cabeça" ao fim de "Calçado" há 409 px, e o teste exige mais de 419 px (90% do espaço acima de "Inventário" e "Pasta TCG"). Falhou 1 vez na área `party` e 2 em 60 repetições (devlog 530). A causa não é conhecida.
  - Descobrir primeiro se o erro é do teste (por exemplo, medir em momentos diferentes, antes de a lateral assentar) ou do produto (a lateral fica mesmo com menos altura), com uma medição que mostre a causa.
  - Causa no teste: corrigir só o teste, sem espera fixa, sem repetição automática, sem aumentar tempo de espera, sem afrouxar os 90% e sem perder nenhuma verificação. Causa no produto: parar e perguntar antes de mudar `src/`.
  - **Pronto quando:** o devlog diz a causa, com a medição; o teste passa em 40 repetições com 6 processos em paralelo, nas duas resoluções; e os demais testes do arquivo continuam passando. Requisitos sem mudança.

### Textos crus (2026-12-28, D-185)

- [x] **T-369 — Motivo da fuga indisponível em pt-BR** (REQ-346). O rodapé da arena troca o código pelo texto. A fixture do chefe final passa a usar `escapeForbidden`, porque `noEscape` não é um motivo do contrato. Testes unitários da arena e e2e da área `party`.
- [x] **T-370 — Nome em pt-BR para todo campo do Editor** (REQ-347). Nomes e itens da D-185 em `fieldPaths.ts`, com o teste que percorre os esquemas. Testes unitários e e2e da área `editor` com um erro em efeito e outro na dica do requisito.

### Segunda revisão do autor de 2026-12-28 (D-186)

Só frontend, em sequência autorizada pelo autor:

- [x] **T-373 — Avisos em toast** (REQ-348).
- [x] **T-374 — Playmat e animações das cartas** (REQ-349).
- [x] **T-375 — Resultado, rodapé do combate e grafo da build** (REQ-350, REQ-357, REQ-358).
- [x] **T-376 — Cartas na área de pagamento** (REQ-354).
- [x] **T-377 — Inventário em slots** (REQ-355).
- [x] **T-378 — Telas cheias e Mercado** (REQ-359).
- [x] **T-379 — Zona, Recuperar, Vasculhar e negociação** (REQ-351, REQ-352, REQ-353, REQ-356).

Contrato acordado (v1.173); seguem com MSW até a entrega do backend:

- [x] **T-380 — Só recuperar** (REQ-360, FEAT-51).
- [x] **T-381 — Reforço de ataque** (REQ-361, FEAT-52), com os valores no laboratório.
- [x] **T-382 — Técnica de classe e resumo do jogador** (REQ-362, FEAT-53), com os valores no laboratório.

Fechamento:

- [x] **T-383 — Design system** (REQ-363): documento, skill, vitrine e teste do catálogo.
- [x] **T-384 — Validação na API real** (FEAT-51 a FEAT-53) e revisão dos textos de ajuda. FEAT-52 validada (devlog 538); FEAT-51 validada (devlog 540); FEAT-53 validada (devlog 541); textos revisados (devlog 542).

Achado da validação da FEAT-53 (devlog 541):

- [x] **T-385 — Recusa por pagamento restringido** (REQ-195). O motivo `paymentRestricted` passa a ser reconhecido, e a tela mostra a mensagem do backend no lugar de "Servidor indisponível. Tente novamente.". Devlog 544.

### Revisão de voz — TODO para execução em lote

Os critérios abaixo orientam a execução posterior. Permanecem vigentes os requisitos atuais e o contrato validado. Registrar cada etapa no devlog durante a execução.

- [x] **T-386 — Técnicas de classe no combate e limite por classe** (FEAT-53, REQ-362 e REQ-340, coordenar com a T-408). Planejamento aprovado. O uso no mapa e no evento, com a barra e o resumo só informativo, passou para a T-408.

#### Critérios da T-386

- Dadas várias classes ativas, quando o jogador usa uma técnica, então só a classe usada fica bloqueada até a próxima vez do jogador. Duas classes com o mesmo atributo têm usos independentes. O limite é fixo de um uso por classe, sem ajuste no laboratório. Entrar ou sair de evento e mudar de rodada de combate preservam os usos já gastos.
- Dado o mapa ou um encontro aleatório, então o uso é pela barra da T-408, que passa a refletir o limite por classe.
- Dado o combate, quando é a vez do personagem e ele ainda não confirmou a ação, então somente o menu do próprio avatar na arena oferece as técnicas disponíveis. A barra da T-408 não aparece. Exibir “Usar Técnica de Força”, por exemplo, distinguindo nomes iguais pela classe. Nunca oferecer em aliados ou inimigos.
- Dado um uso válido, quando confirmado, então cobrar uma vez, buscar a básica do atributo e embaralhar o deck. Atualizar mão e Vigor imediatamente. Permitir usar a carta no ataque seguinte sem a técnica consumir ação de combate ou ponto de ação. Preservar custos configuráveis (por padrão, duas cartas e 10% do Pico em Vigor, arredondado para baixo, mínimo 1) e requisitos de classe, deck, pagamento e estado do jogador. Cancelamento ou recusa preserva recursos e uso.
- Dado qualquer contexto, quando o jogador abre o retrato superior esquerdo, então o modal mostra apenas informações, sem ações de jogo (entregue pela T-408).

#### Plano da T-386 e aviso ao backend para a execução

1. Atualizar `docs/README.md` §8.9, REQ-362, REQ-340 e `docs/ROADMAP.md`. Propor revisão de `docs/CONTRATO.md` §2.26 e FEAT-53, preservando o histórico da versão validada.
2. Acordar com o backend a disponibilidade por classe, a validação do participante ativo na arena, a operação antes da ação de combate sem consumi-la e a retirada da frequência configurável. Fixar um uso por classe por turno do jogador. Verificar persistência e planejar compatibilidade com saves cujo contador agregado não identifica a classe usada. Solicitar ao backend a conferência dos testes de técnica e combate e o retorno com proposta de contrato, recusas, exemplos de estado e resultados da validação. A implementação depende desse acordo.
3. Reaproveitar em `CombatArena` a escolha de cartas extraída pela T-408 e revisar o laboratório. Evitar reutilizar cartas descartadas em seleções pendentes. Manter a técnica distinta das habilidades comuns.
4. Cobrir os critérios com testes de domínio, interface e MSW, incluindo mesmo atributo em classes distintas, mapa seguido de combate, recusa por custo, atualização do ataque e renovação no turno seguinte. Validar na API real após alinhamento.

- [x] **T-387 — Novo jogo: arranjo e espaços da escolha de classe** (REQ-288, REQ-290, REQ-324, REQ-331 e REQ-362, revista pelo item 21 da revisão de voz, coordenar com a T-413). Planejamento aprovado.

A Técnica fica próxima demais das especializações, que têm pouco espaço, e o título "Novo jogo" fica grudado no quadro. Preservar o comportamento da seleção.

#### Critérios da T-387

- Dada a classe escolhida, então o lado esquerdo do quadro mostra, de cima para baixo: nome, texto, trava (T-413), **Atributos principais** e **Técnica de classe**.
- Dado o lado direito do quadro, então as **Especializações** o ocupam inteiro, com as quatro distribuídas no espaço livre. A lista de classes continua à direita do quadro.
- Dadas as três etapas do Novo jogo, então há mais espaço entre o título, os quadros e a navegação, com as mesmas medidas em todas. Nada fica encostado no quadro.
- Dadas as resoluções 1280×720, 1920×1080 e 2560×1440, então a etapa Classe continua sem rolagem (REQ-324) com as 12 classes reais.

- Dada a **Técnica de classe** embaixo de **Atributos principais**, então uma linha discreta, com espaço vertical folgado, separa as duas. Evitar sobreposição e mudança de tamanho do quadro ao trocar de classe.
- Dadas várias técnicas, quando o jogador alterna a seleção, então manter apenas opções da classe, atualizar a descrição e preservar a ajuda. Com uma técnica, mostrar o nome sem seletor. Em ambos os casos, usar no título **Técnica de classe** o mesmo `HelpBadge` dos títulos vizinhos.
- Quando a ajuda abrir por ponteiro ou teclado, conferir foco, legibilidade e ausência de cortes. O texto deve remeter ao custo exibido para respeitar configurações personalizadas.

Texto sugerido, sujeito à validação contra a regra entregue na T-386.

> Uma vez por turno, cada classe ativa permite descartar cartas e gastar Vigor para buscar no seu deck uma carta básica do atributo indicado. O custo aparece abaixo. A carta vai direto para a mão e você não gasta uma ação. Se houver opções, escolha o atributo que mais faz falta nas suas jogadas. A escolha vale até o fim da partida.

Na execução, revisar os três requisitos e incorporar os critérios. Em `NewGameClass.tsx`, a Técnica sai de `.new-game__class-paths` e vai para o bloco dos detalhes. Em `NewGame.css`, rever as colunas e os espaços de `.new-game`, do título e de `.new-game__form`, com `/visual`. Medir antes e depois em 1280×720, porque mais espaço disputa altura com o REQ-324. O MSW só tem duas classes: conferir também com o catálogo real. Testar uma e duas técnicas. Sem mudança de API: pode ser executada antes da T-413, com os textos atuais.

- [x] **T-388 — Alinhar equipamentos e mapa durante a exploração** (REQ-146, REQ-207, REQ-304 e REQ-336). Planejamento aprovado.

- Dada a exploração, quando a tela aparece, então o topo da coluna de equipamentos se alinha ao topo do mapa, e a faixa da Pasta TCG, aos controles da câmera. O mapa segue até o fim da tela (T-403).
- No mapa, manter sempre equipamentos à esquerda em painel um pouco mais estreito que o atual, fora do mapa, e inventário à direita, sobre o mapa (T-403), mais compacto que os equipamentos. Remover o botão Inventário do mapa. Acima dos equipamentos, manter somente **Pasta TCG**, com ícone de fichário, nome visível e abertura em um clique. Sem menu flutuante.
- Manter os controles de aproximar, afastar e centralizar no jogador operacionais, sobre o mapa, na posição definida na T-403. Os atalhos continuam acessíveis por teclado, sem repetição no rodapé nem cobertura da mão.
- Fora do mapa, em telas atuais e futuras, avaliar cada lateral independentemente. Mostrar equipamentos ou inventário somente quando pertinentes à interação. Devolver ao centro o espaço de cada painel ausente, sem deslocar o painel que permanecer visível.

#### Plano da T-388

1. Reproduzir o desnível na partida e medir as duas colunas. O código confirma a posição atual dos botões. A causa exata ainda exige verificação visual.
2. Revisar os quatro requisitos e incorporar os critérios.
3. Reposicionar Pasta TCG e integrar o inventário lateral em `PartySession.tsx`. Alinhar as faixas e dimensionar as três colunas em `src/index.css` conforme a proposta da T-392.
4. Testar abertura e fechamento dos painéis, controles do mapa e navegação por teclado. Comparar capturas antes e depois nas resoluções suportadas. Verificar cortes, rolagem adicional e regressões em eventos e combate.

- [x] **T-389 — Evitar avisos duplicados ou intermitentes na partida** (REQ-348, item 4 da revisão de voz). Investigação inicial no devlog 547. Causa achada no código e corrigida (devlog 584).

#### Critérios propostos para a T-389

- Dada uma interação, quando o mesmo aviso for reapresentado por atualização de estado, então manter uma única instância visível, sem piscar, repetir a entrada, reiniciar o prazo ou anunciar novamente. Preservar os avisos complementares da interação.
- Dadas interações distintas com texto idêntico, quando chegarem seus resultados, então cada um deve ser elegível para exibição conforme o REQ-348, inclusive após fechar o anterior. Não deduplicar por texto.
- Dado um aviso fechado, expirado ou descartado por limite, quando a pilha mudar ou remontar na mesma partida, então ele não deve ressurgir. Preservar a troca por ação nova e a limpeza ao entrar em evento ou combate.
- Preservar layout, formatação, destaques, ícones, acessibilidade, fechamento, limite de três e pausa por foco ou ponteiro. Preservar também as animações e os prazos vigentes: os do REQ-348 ou, se já executada, os da T-398. Manter a transição legítima de processamento para resultado.

#### Plano da T-389

1. Reproduzir em `PartySession.tsx` com MSW e registrar origem, interação, fase, chave, montagem, saída e expiração. Comparar ações rápidas, negociação, entrega e apresentação de ajudantes com e sem remontagem. Conferir agrupamento em `helperEvents.ts`.
2. Confirmar o gatilho antes de escolher a correção em `PartySession.tsx` ou `src/ui/toast/ToastStack.tsx`. Após aprovação dos critérios, escrever testes de regressão do REQ-348 e confirmar a falha. Cobrir chaves repetidas, textos iguais com identidades distintas, fila cheia, fechamento durante saída, relógio simulado e remontagem.
3. Validar no navegador com animações habilitadas, comparando quantidade e continuidade dos elementos, duração e aspecto visual com a versão anterior. Registrar evidências no devlog.

- [x] **T-390 — Manter o painel de equipamentos estável entre telas** (item 5 da revisão de voz, coordenar com T-388 e T-392). O autor relatou encolhimento em eventos. Causa a investigar. A nova referência é o painel ligeiramente mais estreito do mapa com três colunas.

#### Critérios da T-390

- Dada a exploração, quando o jogador entra ou sai de um evento aleatório, combate ou qualquer outra tela que exiba seus equipamentos, então, na mesma resolução, preservar a largura, a altura e a posição do painel e de cada slot, inclusive durante a transição. Manter o título e o estilo da exploração, sem saltos.
- Quando os equipamentos estiverem presentes e a Pasta TCG estiver oculta, reservar a altura da faixa superior sem controle focável. Quando os equipamentos estiverem ausentes, liberar toda a coluna para o centro.
- Dada uma mudança de resolução, quando o layout se adaptar, então usar a exploração nessa nova resolução como referência para as demais telas. Preservar a responsividade.

#### Investigação futura da T-390

1. Em `PartySession.tsx`, mapear os caminhos que exibem os equipamentos, os contêineres de cada tela e as condições de exibição dos atalhos da T-388.
2. Comparar em `src/index.css` e nos estilos dos componentes as regras de dimensionamento, espaçamento e alinhamento em cada resolução. Conferir os estilos calculados antes de atribuir uma causa.
3. Registrar medidas e capturas do painel, título, faixa e slots antes, durante e depois das transições nos dois sentidos. Repetir nas resoluções suportadas com cada combinação de laterais e com a Pasta TCG oculta.

- [x] **T-391 — Dissolver as cartas usadas na resolução de eventos** (item 6 da revisão de voz, REQ-354, T-374 e T-376). Planejamento aprovado. Em evento aleatório, o autor relatou que arrastar uma carta de atributo da mão para a área de resolução dispara um voo indevido até o descarte. Causa a investigar.

#### Critérios da T-391

- Dado qualquer evento que use a área de pagamento, quando o jogador soltar nela uma carta de atributo da mão, então a carta permanece visível e inteira nessa área, sem voo para o descarte. Preservar o carrossel do REQ-354.
- Dado que o evento ainda não foi resolvido, quando houver cartas na área, então elas permanecem ali sem iniciar a dissolução. Uma tentativa de resolução recusada não dispara a animação.
- Quando o evento for resolvido, então todas as cartas usadas se dissolvem simultaneamente no próprio lugar, de baixo para cima, como névoa. A borda se desfaz e a imagem desaparece em cerca de um terço de segundo, sem espalhar partículas nem voar até a pilha.
- Dada a resolução, quando o estado da partida for atualizado, então a contabilização das cartas e o contador de descarte refletem o descarte real uma única vez. A animação não altera a contagem. Preservar os voos normais de compra e de descartes alheios a esse pagamento.

#### Investigação futura da T-391

1. Retomar o devlog 533. Em `Playmat`, `handMoves` e `handFlights` (T-374), rastrear como os estados anterior e recebido são comparados ao soltar a carta e ao resolver o evento. Identificar em que momento o voo é solicitado e o contador muda.
2. Seguir a apresentação das cartas na área de pagamento e em `src/ui/Carousel` (T-376, REQ-354). Identificar o sinal de resolução efetiva e quando os elementos saem da tela. Verificar como preservar suas posições durante a dissolução.
3. Na execução, comparar uma carta, várias cartas e quantidade que exija o carrossel. Conferir a simultaneidade, a duração, a recusa de resolução e a contagem antes e depois. Incluir compra e descarte independente para verificar que seus voos continuam normais.

- [x] **T-392 — Padronizar o inventário do jogador em todas as telas** (item 7 da revisão de voz, REQ-210 como referência, coordenar com T-390). Planejamento aprovado para todos os locais que exibem o inventário do jogador, incluindo o modal, as telas atuais e eventos futuros como o desafio.

#### Critérios da T-392

- No mapa, manter o inventário sempre visível à direita, sobre o tapete da T-403. Nas demais telas, aplicar a visibilidade independente da T-388. Na mesma resolução e capacidade, conservar a posição da lateral direita, largura, altura e tamanho dos slots quando visível, mesmo se a esquerda desaparecer. Em modal pertinente, aplicar o mesmo padrão de dimensões dentro do espaço disponível.

- Dado o inventário do jogador, quando ele aparecer, então distribuir os slots em duas colunas. Usar a capacidade total, incluindo os slots vazios. Com sete slots, exibir quatro linhas, com apenas um slot na última, sem criar uma oitava vaga.
- Dada a mesma resolução de tela, quando o inventário aparecer em contextos diferentes, então usar a mesma largura e a mesma altura máxima de referência. Na tela de evento, posicionar o limite aproximadamente na borda inferior do painel que engloba a área de resolução. Nas demais telas com área de resolução, manter esse alinhamento. Sem essa área, inclusive no modal, usar as dimensões de referência da tela de evento, respeitando o espaço disponível.
- Quando as linhas couberem, então o painel cresce naturalmente com o conteúdo até o limite, sem rolagem nem altura fixa.
- Quando as linhas ultrapassarem esse limite, então permitir rolagem vertical somente dentro do inventário, mantendo o último slot acessível. O crescimento e a rolagem do painel preservam a posição da área de resolução e do restante da tela.
- Quando equipamentos, área de resolução e inventário aparecerem juntos, então manter os três painéis alinhados e com espaço suficiente para identificar e usar seus controles, sem sobreposições ou saltos nas transições. Preservar a estabilidade dos equipamentos prevista na T-390.

#### Proposta inicial para T-388, T-390 e T-392

Medidas para avaliar na execução, sem valores finais aprovados. Exemplos em pixels CSS com 1 rem equivalente a 16 px. A referência de posição é a borda externa de cada lateral. A altura útil acompanha a área visível do mapa ou o limite equivalente da resolução do evento.

| Elemento | Ponto de partida |
| --- | --- |
| Grade geral | Em 1280 px, experimentar 240 px à esquerda, 792 px no centro e 192 px à direita, com margens externas de 16 px e dois intervalos de 12 px. Na exploração, os 792 px são a área livre: o tapete da T-403 continua por baixo do inventário até a borda direita. A lateral de equipamentos fica 16 px (6,25%) abaixo do mínimo atual de 16rem (256 px com raiz de 16 px). |
| Equipamentos | Faixa de 40 px alinhada aos controles do mapa. Manter título e silhueta de 3 × 4. Na largura de 240 px cabem três slots de 66 × 80 px, dois intervalos de 8 px, 12 px de respiro por lado e duas bordas de 1 px. As medidas dos slots incluem suas bordas. Quatro linhas usam 344 px com intervalos, mais 24 px de respiro vertical, bordas do painel, título e faixa. |
| Inventário | Duas colunas com slots quadrados de 72 × 72 px, intervalo de 8 px e 12 px de respiro por lado. Reservar os 16 px restantes da largura para bordas e rolagem. Quatro linhas usam 312 px, mais 24 px de respiro, contador e controles pertinentes. Crescer até o limite comum, com rolagem interna apenas no excesso. |
| Arte e interação | Centralizar a arte inteira de cada equipamento ou item com ajuste proporcional (`contain`), deixando cerca de 4 px internos por lado. Usar a proporção intrínseca da imagem. Reservar espaço para rótulos, quantidades e ações sem cobrir a arte. |

Se faltar altura, dimensionar os slots de equipamento pela menor restrição entre as três colunas e as quatro linhas após descontar título, faixa e espaços. Com sobra, distribuir o espaço dentro do painel sem esticar a arte. Ajustar as medidas em conjunto nas demais resoluções, preservando leitura dos nomes, alvos de interação e espaço para operar o mapa ou a resolução. No mapa, manter ambas as laterais mesmo em janelas menores.

#### Investigação futura da T-392

1. Retomar a T-207 e o REQ-210. Partir de `PartySession.tsx` e localizar todas as apresentações do inventário do jogador, incluindo o modal. Identificar componentes e estilos compartilhados para aplicar a mesma grade a slots ocupados e vazios e orientar eventos futuros.
2. Examinar `src/index.css` e os estilos dos componentes. Medir a largura do inventário e a altura disponível até a borda inferior do painel de resolução do evento nas resoluções suportadas. Comparar com as telas sem área de resolução, incluindo o modal.
3. Na execução, comparar capacidades pares e ímpares, incluindo sete slots com vagas vazias. Conferir conteúdo abaixo do limite, encaixe exato e uma linha excedente. Verificar o acesso ao último slot e a estabilidade da tela durante a rolagem e ao redimensionar a janela.
4. Em conjunto com a T-390, comparar as transições entre telas na mesma resolução. Avaliar o espaçamento e o alinhamento dos três painéis durante a seleção e o uso de itens, verificando se os controles permanecem fáceis de localizar e alcançar.

- [x] **T-393 — Organizar e compactar o cabeçalho da partida** (itens 8 e 24 da revisão de voz, REQ-141 a REQ-144, REQ-206, REQ-215, D-100 e D-194). Planejamento aprovado. O cabeçalho dispersa informações, ocupa altura excessiva e tem pouca profundidade visual.

#### Critérios da T-393

- Dada uma troca de vez, quando outro participante assumir, então atualizar o avatar no canto superior esquerdo para representar quem joga. Manter essa posição em todas as telas da partida. Não centralizar o avatar nem fixar o retrato local.
- Quando o jogador acionar o avatar, então abrir o resumo próprio se o retrato for o seu ou a ficha da T-399 se for de um ajudante de IA. Preservar o caráter informativo previsto na T-408.
- Dada a exploração, então o centro do cabeçalho traz um **tambor** com três nomes: quem jogou antes, quem joga agora e quem joga depois, na ordem circular de `turnOrder`. O nome de quem joga fica maior, iluminado e em cor forte. Os vizinhos ficam menores, inclinados e com menos destaque. Só nomes, sem avatares.
- Quando a vez passar, então o tambor gira em profundidade, como o de um revólver, até o próximo nome parar no centro. As animações são marcantes, mas não atrasam a vez nem bloqueiam comandos. Com movimento reduzido, o nome troca sem giro.
- Dado um grupo com mais de três participantes, quando o jogador usar a roda do mouse sobre o tambor ou as setas do teclado com foco nele, então ele gira para mostrar os demais e volta sozinho a quem joga. O giro manual não altera a vez nem o destaque de quem joga.
- Dado o nome do grupo, então ele aparece como um título pequeno logo acima do tambor. O botão com o nome do grupo e a lista de membros (REQ-333) deixam de existir.
- Quando o jogador clicar no nome de um ajudante de IA, então abre a ficha da T-399. No próprio nome, abre a sua ficha completa atual, com missões e ativação de efeitos. O nome de outro jogador humano não abre nada até o autor decidir o que pode ser visto.
- Dado o combate, então o tambor não aparece, porque a arena já mostra a ordem de ataque. O autor aceitou não haver acesso à ficha de ajudantes durante o combate.
- Dada a vez de qualquer participante, quando o cabeçalho exibir recursos e modificadores, então mostrar sempre os do jogador local. Identificar explicitamente a quem pertencem e separar visualmente esse grupo do retrato e da identidade de quem joga. A troca de vez por si só não troca a origem desses dados.
- Ao entrar ou sair de combate, preservar as regras vigentes de visibilidade e disponibilidade dos indicadores e comandos, inclusive pontos de ação e encerramento da vez. Manter os painéis laterais e a área central utilizáveis, sem cortes, sobreposições ou saltos.

- Fora do combate, mostrar o saldo da vez em `party.turn.actionPoints`, inclusive zero, e a rodada em `party.turn.round`. Ao gastar pontos, atualizar o saldo sem avançar a rodada. Na troca de vez, acompanhar o participante ativo mesmo durante a consulta manual do tambor. Distinguir esses indicadores dos recursos locais. Em combate, manter ambos ocultos.
- Quando o jogador passar o ponteiro sobre o ícone ou o número de pontos, focar o conjunto pelo teclado ou tocar nele, então abrir a mesma ajuda. Usar um único alvo com foco visível e nome acessível que informe o saldo por extenso. Permitir dispensar com Escape ou toque fora, sem girar o tambor nem encerrar a vez. Anunciar a rodada com seu número.

#### Proposta visual da T-393 para avaliação

- Item 24. Flanquear o tambor com dois indicadores fixos ao centro do cabeçalho. À esquerda, um selo octogonal de metal escuro com aro segmentado decorativo, legenda pequena **Rodada** e numeral central em relevo. À direita, junto a **Encerrar a vez**, um visor horizontal rebaixado com o ícone de pontos de ação existente e apenas o saldo em algarismos digitais de alto contraste. Usar contornos pixelados do HUD e diferenciar por silhueta e hierarquia, inclusive sem cor. Manter o nome de quem joga como destaque principal.
- Reservar espaço para números com mais de um dígito sem deslocar o tambor. Em larguras menores, reduzir primeiro os espaços laterais e ornamentos. Preservar legibilidade, área de toque, nome do grupo e acesso aos comandos. O selo e o visor ficam fora da área que gira.
- Ajuda proposta conforme README §11.1 e §12. “Os pontos de ação pagam ações de zona, como Movimentar. O número mostra quantos ainda restam nesta vez. Cada participante começa sua vez com 3 pontos por padrão e pode ganhar pontos extras por efeitos. Mudar de zona não renova os pontos. Com zero, ainda é possível usar ações gratuitas disponíveis, como Preparar, antes de encerrar a vez.”

- À esquerda, manter o avatar no canto e agrupar os dados locais sob rótulos como **Seus recursos** e **Seus modificadores**. Ao centro, acima do mapa, destacar o tambor, no lugar do texto **Vez de**, com o nome do grupo acima e os pontos de ação e **Encerrar a vez** quando aplicáveis. O autor aprovou testar esse botão no cabeçalho, no lugar do canto inferior direito, e avalia o resultado na tela (T-403). Dar menor destaque à rodada. À direita, agrupar **Objetivos** e **Menu**.
- Experimentar uma redução de cerca de 8% na altura total em relação à medida atual na mesma resolução, ajustando primeiro margens e espaços verticais. Preservar legibilidade, áreas de interação e foco visível. Avaliar degradê discreto, borda com iluminação concentrada no centro e sombra curta, seguindo o estilo do jogo.

#### Plano da T-393

Para o item 24, revisar `.hud-clock__info`, `ResourceIcon` e `Term` em `PartySession.tsx`. Comparar a leitura de saldo e rodada com valores iguais e diferentes, saldo zero e bônus. Conferir a passagem do último participante ao primeiro, o giro manual, nomes longos, foco, toque, telas estreitas e entrada e saída de combate.

1. Retomar a T-204 no devlog 291. Em `PartySession.tsx` e nos componentes do cabeçalho, rastrear separadamente a seleção do participante da vez, os dados locais e os destinos do clique no retrato. Levantar as condições dos controles dentro e fora de combate.
2. Examinar a grade e os estilos do HUD em `src/index.css`. Coordenar com T-388, T-390 e T-392 o alinhamento do bloco da vez ao centro do mapa e a distribuição do espaço quando uma ou ambas as laterais estiverem ausentes.
3. Na execução, comparar medidas e capturas antes e depois nas resoluções suportadas. Alternar a vez entre jogador e ajudante com recursos e modificadores diferentes. Conferir nomes longos, vários modificadores, acesso às duas fichas, navegação por teclado, comandos à direita e transições de combate. Registrar a avaliação visual e a redução de altura obtida.
4. Para o tambor, partir da esteira do REQ-144, retirada na T-359 (REQ-333, D-183). O código anterior está no pai do commit `3c66af6`, em `TurnClock` de `PartySession.tsx` e nas regras `hud-clock__belt` de `src/index.css`. Ela só subia uma linha em 200 ms, então o giro em profundidade é novo. Usar `@react-spring/web` ou CSS, dentro do teto de 500 ms da D-21. Avaliar o tambor contra a meta de reduzir a altura do cabeçalho: se conflitarem, mostrar ao autor.
5. Ao remover `GroupMembers`, conferir que a ficha do host continua acessível pelo próprio nome no tambor. Hoje a lista do grupo é o único caminho até ela, e é onde ficam as missões e a ativação de efeitos fora do combate. O encontro de um evento pertence à exploração e mantém o tambor.
6. Cobrir grupos de um, dois, três e seis participantes, trocas rápidas de vez, giro manual interrompido pela troca de vez, nomes longos, teclado, leitor de tela com quem joga marcado por `aria-current`, e movimento reduzido.

- [x] **T-394 — Consultar a pilha de descarte do jogador em carrossel** (item 9 da revisão de voz, REQ-128, REQ-137 e REQ-349). Planejamento aprovado. A exibição das cartas depende da confirmação dos dados ordenados no backend e no contrato.

#### Critérios da T-394

- Dada a pilha de descarte do jogador no canto inferior esquerdo, quando receber o ponteiro ou foco de teclado, então elevá-la levemente com brilho suave. Ao sair, devolver a pilha à posição e aparência de repouso. Preservar o contador e o comportamento do deck.
- Quando o jogador clicar na pilha ou ativá-la pelo teclado, então abrir um modal centralizado com carrossel horizontal das cartas atualmente no descarte. Exibir as próprias cartas, sem tabela ou listagem textual. Ordenar da mais antiga à esquerda para a mais recente à direita, preservando cada ocorrência de cartas repetidas.
- Dada uma pilha não vazia, em **toda abertura**, inclusive após navegar, fechar e reabrir, centralizar e ampliar a última carta que entrou e ainda está na pilha. As anteriores ficam à esquerda. Reservar espaço à direita para centralizar a última carta mesmo no fim do carrossel. Com uma única carta, mantê-la centralizada e ampliada.
- Durante a navegação, mover e redimensionar as cartas suavemente, destacando a carta central e deixando parcialmente visíveis as vizinhas existentes. Com descarte vazio, indicar que a pilha está vazia, sem criar cartas.
- Ao abrir ou fechar qualquer modal grande centralizado, aplicar como padrão compartilhado um escurecimento leve e animado do fundo, com transição suave nos dois sentidos. Preservar o foco, o fechamento e a navegação do REQ-137, respeitando a preferência por movimento reduzido.

#### Plano e dependência da T-394

1. Retomar a T-374 (devlog 533). Em `src/features/party/Playmat.tsx`, o descarte recebe a contagem `player.attributeDiscardPileCount`. A contagem do estado do jogador no contrato não identifica cartas nem sua ordem. Confirmar com o backend a existência de uma fonte autorizada para o descarte atual do jogador, a ordem de entrada, as cópias repetidas e a atualização após retirada, embaralhamento e retomada do save.
2. Se faltar suporte, acordar a revisão do contrato antes da integração. Solicitar apenas os dados do descarte do jogador. Não expor conteúdo ou ordem do deck, inferir a sequência por diferenças da mão, animações ou histórico local, nem deduplicar pelo ID da carta. Manter o contrato vigente nesta etapa.
3. Na execução, avaliar o reaproveitamento de `src/ui/Carousel`, da apresentação de cartas e do modal compartilhado. Prever identificação por ocorrência, posicionamento inicial sem salto e transições de entrada, navegação e saída. Coordenar com a T-391 para preservar a contabilização e as animações do descarte.
4. Conferir pilhas vazia, unitária, longa e com cópias iguais consecutivas. Navegar até a mais antiga, fechar e reabrir com e sem novo descarte. Confirmar centralização da última ocorrência, ordem e contagem após recarregar. Verificar teclado, retorno de foco, movimento reduzido e fundo dos demais modais grandes. Validar os dados com a API real após alinhamento.

As três tarefas seguintes tratam da etapa Build do Novo jogo (item 10 da revisão de voz). Ordem sugerida: T-396, T-395 e T-397. O layout em linha define onde o quadro de informações e a pilha cabem. Só a liberação de "Criar grupo" sem a trava cumprida, na T-396, depende do backend.

- [x] **T-395 — Quadro de informações do atributo na Build** (item 10 da revisão de voz, REQ-03, REQ-291, REQ-293, REQ-321 e REQ-358). Planejamento aprovado. O autor aprova o comportamento do quadro, mas o considera seco, estático e com texto repetido.

#### Critérios da T-395

- Dado um atributo da Build, quando receber o ponteiro ou o foco, então o quadro continua abrindo como hoje, com aparência mais viva: entrada e saída animadas, sombra, profundidade e contraste melhores. Respeitar a preferência por movimento reduzido.
- Dado o quadro de qualquer atributo, então ele mostra o nome e a linha "Afinidade: {nível}". O parágrafo sobre somar com o botão esquerdo e tirar com o direito sai do quadro, porque já está em "Como montar". O nível não recebe destaque próprio.
- Dada a palavra "Afinidade", então ela aparece como termo do jogo, no destaque já usado no projeto, e o ponteiro ou o foco nela abre a explicação.
- Dado um atributo **essencial** da classe, então o quadro mostra também "Trava: mínimo {N}", com N vindo de `lockMinimums`, e a linha de química. Os demais atributos não mostram nenhuma das duas, mesmo que apareçam em especializações. Exemplo do autor: Resistência no Guerreiro.
- Dada a palavra "Trava", então ela também é um termo do jogo com explicação, que diz por que existe um mínimo.
- Dada a linha de química, então o texto é "Química com" seguido das especializações, sem negrito e sem frase corrida. Cada nome usa a fonte e a cor da sua especialização na etapa Classe (REQ-291).
- Dado o quadro aberto, quando o jogador levar o ponteiro até um termo dentro dele, então o quadro permanece aberto e a explicação aparece sem ser cortada. Os termos também são alcançáveis pelo teclado. Somar e tirar continuam funcionando no ícone.

#### Textos propostos para a T-395, para avaliação do autor

- **Afinidade:** "O quanto um atributo combina com a classe. Essencial: é a base da classe e faz parte da trava dela. Alta: combina muito bem. Média: ajuda em algumas jogadas. Baixa: combina pouco, mas você ainda pode usar as cartas dele."
- **Trava:** "Quantidade mínima de cartas de certos atributos que o deck precisa ter para ativar a classe. Você pode jogar sem cumprir a trava, mas fica sem os benefícios da classe: efeitos, modificadores base, Técnica de classe e habilidades restritas a ela. As outras cartas do deck são livres."

#### Plano da T-395

1. Em `NewGameBuild.tsx`, o quadro é o `Tooltip` com `nearPointer`: segue o ponteiro e fecha quando ele sai do ícone. Assim, um termo dentro dele nunca seria alcançado. Fixar a posição ao abrir e manter o quadro aberto enquanto o ponteiro estiver nele ou no caminho até ele, sem alterar os demais usos do `Tooltip`. Isso altera o REQ-358. Conteúdo interativo também pede papel acessível diferente de `tooltip`. Avaliar o `Popover` compartilhado antes de criar algo novo.
2. Acrescentar Afinidade e Trava a `src/ui/terms.ts`. O `TermText` destaca termos do catálogo em outros textos: conferir se a inclusão cria destaques indesejados no restante do jogo.
3. Usar `specializationStyle` de `src/ui/classTypography.ts` nos nomes. Hoje a lista inclui a própria classe. O autor pediu as especializações, então a classe sai da linha. O brilho dos ícones com química (REQ-293) não muda.
4. Atualizar os testes do REQ-293 que esperam "Tem química com…" e os do REQ-321 sobre a posição do quadro. Conferir contraste das cores das especializações sobre o novo fundo, atributos essenciais e não essenciais, e classes com um e com dois essenciais.

- [x] **T-396 — Build com os atributos em linha horizontal** (item 10 da revisão de voz, REQ-214, REQ-286, REQ-293, REQ-321 e REQ-358). Planejamento aprovado. O círculo sai: o autor prefere uma linha, mais intuitiva e mais integrada à tela.

#### Critérios da T-396

- Dada a etapa Build, então os atributos ficam numa única linha horizontal, centralizada no espaço entre "Como montar" e a navegação das etapas. Os ícones ficam maiores do que os atuais. Preservar clique, teclado, quantidade por atributo, brilho de química e anel da trava.
- Dado o total de cartas, então ele aparece em destaque, com número bem grande e o rótulo "Cartas no deck". O mínimo recebido do backend passa para o parágrafo de "Como montar" e deixa de ser um rótulo separado.
- Dado "Como montar", então o texto descreve a linha, sem citar círculo, grafo ou número no centro, e informa o mínimo de cartas.
- Quando o jogador somar ou tirar uma carta, então "+1 {atributo}" em verde ou "−1 {atributo}" em vermelho aparece perto do ícone, com a animação atual, sempre inteiro e visível. O quadro da T-395 abre de um lado do ícone e a mensagem aparece do lado oposto. Se faltar espaço, os lados se ajustam. Vale também para ações em sequência e pelo teclado.
- Dada uma build recusada, por exemplo com 59 cartas, então as mensagens de `issues` do backend aparecem em destaque junto ao total de cartas, e não mais sob as builds salvas. O motivo de "Criar grupo" estar desabilitado também fica visível junto ao botão. Ao corrigir a build, os avisos somem. O frontend não confere o mínimo.
- Dada uma build aceita que não cumpre a trava (`deckLockMet` falso), então "Criar grupo" fica habilitado e um aviso, distinto dos erros, informa: "A trava da classe não foi cumprida. Você pode criar o grupo, mas fica sem os benefícios da classe, como a Técnica de classe, até cumpri-la." O texto é proposta para avaliação do autor.
- Dadas as resoluções suportadas, a partir de 1280×720, então a etapa cabe sem rolagem, cortes ou sobreposição, inclusive com avisos visíveis.

#### Proposta de disposição da T-396, para avaliação

De cima para baixo: "Como montar", linha de atributos, total grande com os avisos e navegação das etapas. O quadro abre acima do ícone e a mensagem de soma aparece abaixo, sem cobrir o total nem os avisos. Colocar o total acima da linha foi preterido, porque o quadro o cobriria.

Texto proposto para "Como montar", com {N} vindo de `minDeckSize`:

> A build é o deck de cartas de atributo que você leva para a partida. Ela precisa de pelo menos {N} cartas para criar o grupo. Cada ícone da linha é um atributo: clique com o botão esquerdo para somar uma carta dele e com o botão direito para tirar uma. No teclado, Enter soma e Delete tira. Os atributos com anel formam a trava da classe: a quantidade mínima de cartas deles que ativa a classe. Você pode criar o grupo sem cumprir a trava, mas fica sem os benefícios da classe até cumpri-la. Os atributos em destaque têm química com a sua classe e as especializações dela. As outras cartas são livres. Comece pelo deck padrão da classe e salve as suas builds neste navegador.

#### Plano da T-396

1. Substituir em `NewGame.css` o posicionamento circular e seus tamanhos, inclusive a regra de telas a partir de 64rem, em que o ícone é limitado pela altura da janela. Pela leitura dos estilos, em 1280×720 cada ícone tem cerca de 54 px e a linha oferece cerca de 100 px por atributo. Confirmar medindo na tela.
2. Em `NewGameBuild.tsx`, levar a mensagem de soma para junto do ícone acionado e coordenar o lado com a posição do quadro. Hoje ela fica no contador central.
3. Mover os avisos e o erro do envio para junto do total. Um botão desabilitado não recebe foco, então o motivo precisa ser texto visível e associado ao botão, não apenas tooltip.
4. Atualizar os testes do REQ-293 e do REQ-321 que dependem do círculo e do contador. Cobrir os atributos das pontas da linha, ações em sequência com o quadro aberto e o aviso com 59 cartas. Comparar capturas em 1280×720 e 1920×1080.

#### Decisão do autor sobre a trava e dependência da T-396

O autor confirmou em 2026-12-29 o que diz o README 8.2: o jogador pode montar o deck e criar o grupo sem cumprir a trava. Ele só fica sem os benefícios da classe, como a Técnica de classe, até cumpri-la. O mesmo vale para benefícios que a classe ganhar no futuro.

Hoje a tela exige `deckLockMet` para habilitar "Criar grupo" (item 3 da D-105), e o contrato da FEAT-39 lista `deckLockNotMet` entre as recusas do `build-check` e do `POST /parties`. Na execução:

1. Acordar com o backend, no contrato, que a trava não cumprida deixa de ser recusa e continua informada por `deckLockMet`. Pedir a conferência de que o grupo criado assim começa com a classe inativa, sem a Técnica nem os outros benefícios, inclusive ao reabrir o save.
2. Só depois, retirar `deckLockMet` da condição de "Criar grupo". Sem o acordo, o botão habilitaria um envio que o contrato prevê recusar. As outras partes da T-396 não dependem disso.

- [x] **T-397 — Pilha visual do deck na Build** (item 10 da revisão de voz, depende da T-396). Planejamento aprovado como tarefa separada. O restante da tela não depende dela.

#### Critérios da T-397

- Dada a etapa Build, então uma pilha de cartas representa o deck em montagem, junto do total. Quando o jogador somar ou tirar uma carta, carregar uma build salva ou restaurar o padrão, então a pilha se atualiza na hora e mostra qual carta entrou ou saiu.
- Dadas cartas do mesmo atributo, então elas ficam sempre agrupadas num bloco, qualquer que seja a ordem em que entraram. Atributos sem cartas não formam bloco.
- Dado cada bloco, então a porcentagem que ele representa do **total atual** de cartas aparece de forma discreta na lateral da pilha. Ela se recalcula a cada mudança. Com o deck vazio, não há porcentagens.
- Dado o mínimo de cartas recebido do backend, então a pilha indica visualmente quanto falta para alcançá-lo.
- Dado um deck grande, então a pilha permanece dentro do seu espaço, sem rolagem da página. Respeitar a preferência por movimento reduzido. A informação da pilha também fica disponível para leitores de tela, sem anunciar todos os blocos a cada clique.

#### Plano da T-397

1. Prototipar em camadas simples com CSS e `@react-spring/web`, já autorizada. Impacto estimado como médio e sem dependência do backend: a pilha usa as cópias já mantidas na tela e o `minDeckSize` recebido. A porcentagem é só apresentação, não regra do jogo.
2. Propor ao autor a posição, a ordem dos blocos (sugestão: a mesma da linha) e a identificação de cada um por ícone, não só por cor. Avaliar porcentagens inteiras: com o arredondamento, a soma pode diferir de 100%.
3. Limitar a altura por escala ou sobreposição das cartas. Conferir deck vazio, um único atributo, blocos de uma carta, os nove atributos, 60 cartas e muito acima disso, e cliques rápidos em sequência.

- [x] **T-398 — Avisos da partida mais curtos e com flutuação suave** (item 11 da revisão de voz, REQ-348 e D-21, coordenar com a T-389). Planejamento aprovado. O autor considera que os avisos ficam tempo demais na tela e que a animação é brusca.

#### Critérios da T-398

- Dado qualquer aviso no topo da partida, do jogador, de um ajudante ou de erro, então valem os mesmos tempos e a mesma animação. Os avisos do laboratório (REQ-186) não mudam.
- Dado um aviso comum, então ele some sozinho em 3,5 segundos. Dado um aviso com detalhes ou de atenção, então ele some em 6 segundos. Os que hoje não somem sozinhos, como uma ação em andamento, continuam assim.
- Quando um aviso surgir, então ele aparece no próprio lugar, com fade e um leve crescimento, como um balão, sem descer do topo.
- Enquanto estiver visível, então ele flutua continuamente, subindo e descendo poucos pixels, com cerca de 3 segundos por ciclo e sem trancos entre a entrada, a flutuação e a saída.
- Quando o tempo acabar ou o jogador fechar o aviso, então ele some em fade no próprio lugar, sem deslizar.
- Preservar texto, cores, ícones, destaques, limite de três, anúncio na área de status, botão "Fechar aviso" e a pausa do tempo com o ponteiro ou o foco. Com vários avisos à vista, a flutuação não os sobrepõe.
- Dada a preferência por movimento reduzido, então não há flutuação nem crescimento.

#### Plano da T-398

1. Atualizar no REQ-348 os prazos de 5 e 9 segundos e a descrição da animação. Trocar os valores em `src/ui/toast/toastDuration.ts`.
2. Em `src/ui/toast/toast.css`, substituir `toast-in` e `toast-out`, que hoje deslizam em 250 ms, e rever a animação do ícone, que gira e encolhe ao entrar. Propor entrada e saída de até 500 ms, dentro do teto da D-21. A flutuação é um ciclo contínuo e passa desse teto: registrar a exceção.
3. `ToastStack.tsx` espera o fim das animações do elemento antes de remover o aviso. Uma flutuação infinita ainda ativa nesse momento impediria a remoção. Garantir que ela pare na saída e cobrir isso com teste.
4. Se a T-389 vier depois, usar os tempos novos nos testes dela. Conferir no navegador os três avisos juntos, a leitura do resumo de um ajudante em 6 segundos, o botão de fechar durante a flutuação e o movimento reduzido.

- [x] **T-399 — Ficha do ajudante de IA em modal grande** (item 12 da revisão de voz, REQ-137, REQ-145 e REQ-352, coordenar com T-393 e T-394). Planejamento aprovado. Hoje a ficha é uma sequência de textos e listas.

#### Critérios da T-399

- Dado um ajudante de IA, quando o jogador clicar no nome dele no tambor (T-393), no retrato dele no cabeçalho ou em "Ver ficha" no mapa, então abre o mesmo modal grande e centralizado, com a animação e o fundo escurecido compartilhados da T-394.
- Dado o modal, então as informações aparecem agrupadas e com títulos claros. No alto: retrato, nome, classe com a situação da trava, especialização, vida, Vigor, Pico e ouro com a capacidade da bolsa. Abaixo: equipamentos e inventário, com montaria; mão, build e pasta de TCG; modificadores, status e efeitos; localização, com zona atual e ponto de respawn.
- Dadas as cartas do ajudante, então elas aparecem como cartas ou ícones com a arte, e não como lista de texto, com o detalhe da carta acessível como no restante da partida.
- Preservar as demais informações que a ficha atual mostra, como itens de conclusão, último nocaute, perda da próxima vez e expansões. O cofre continua fora da ficha.
- Dado o modal, então ele é só para consulta, sem ações sobre o ajudante. "Negociar" continua no mapa.
- Dado outro jogador humano, então esta ficha não abre por nenhum caminho até o autor decidir quais informações podem ser vistas. A ficha do próprio jogador não muda nesta tarefa.
- Dadas as resoluções suportadas, a partir de 1280×720, então o modal cabe na janela e, se o conteúdo passar da altura, rola por dentro, com o resumo do alto sempre visível.

#### Plano da T-399

1. Em `PartySession.tsx`, a ficha usa `MemberState`, compartilhado com a do host. Separar a apresentação do ajudante sem alterar a do host. Os dados já chegam em `PartyMember.player`: sem mudança de contrato.
2. Reaproveitar as apresentações existentes de equipamentos, inventário, mão, pasta e modificadores. Coordenar a grade do inventário com a T-392 e o fundo do modal com a T-394.
3. Propor ao autor a disposição em colunas ou abas antes de finalizar. Manter vida, recursos e equipamentos visíveis sem rolar.
4. Conferir ajudante sem equipamentos, sem montaria, com mão vazia, inventário cheio, várias classes e efeitos longos. Verificar foco, Esc, teclado e movimento reduzido. Hoje só há um humano por grupo, então a restrição a outros humanos se testa com dados de exemplo.

**Pendência para o multiplayer online:** decidir o que um jogador pode ver de outro jogador humano. O autor não considera justo mostrar tudo. Hoje o estado de cada membro chega completo, então esconder só na tela não protegeria a informação: o backend precisaria deixar de enviá-la.

- [x] **T-400 — Abrir o meu resumo pela minha moeda no mapa** (item 13 da revisão de voz, REQ-208, REQ-294, REQ-295 e REQ-362, coordenar com a T-386). Planejamento aprovado. Hoje a moeda é só um desenho dentro do botão da zona, e clicar nela abre o quadro da zona.

#### Critérios da T-400

- Dada a minha moeda no mapa, quando eu clicar nela ou acioná-la pelo teclado, então abre o mesmo resumo do meu avatar no cabeçalho, inclusive na vez de outro participante. O quadro da zona não abre junto.
- Dado o resto da zona, quando eu clicar nele, então o quadro com as ações continua abrindo como hoje.
- Dada a minha moeda com o ponteiro ou o foco, então só ela se eleva e brilha, com a dica "Ver meu resumo". A zona não mostra o destaque dela ao mesmo tempo.
- Dadas várias moedas na mesma zona, então a minha fica na frente e inteira, sem ser coberta pelas outras.
- Dadas as moedas dos ajudantes, então elas não são clicáveis por si: o clique vale para a zona. A ficha deles abre pelo tambor (T-393) e pelo quadro da zona (T-399).
- Quando o arrasto do mapa começar sobre a minha moeda, então o mapa se move e o resumo não abre. O clique direito nela continua mostrando a carta da zona.

#### Plano da T-400

1. Em `PartyMap.tsx`, a moeda fica dentro do `button` da zona, e um botão não pode conter outro. Colocar a moeda do host como botão irmão, sobreposto à peça na mesma célula da grade, acompanhando a elevação da zona e a inclinação da mesa.
2. Preservar o nome acessível da zona, o limiar de arrasto de `MapCamera.tsx` e a ordem de foco do teclado.
3. Verificar a precisão do clique no navegador, com um a seis participantes na zona e zoom de 50%, 100% e 200%, em 1280×720 e 1920×1080. Pelos estilos, a moeda tem 4rem numa peça de 11rem, e com cinco ou mais as moedas vizinhas se sobrepõem em 1,9rem. Se as ações da zona ficarem difíceis de acertar, mostrar alternativas ao autor.
4. Conferir a zona atual com o selo e o destaque, a troca de zona e o movimento reduzido.

- [x] **T-401 — Indicar melhor onde estou e para onde posso ir no mapa** (item 14 da revisão de voz, REQ-294, REQ-295, REQ-296 e REQ-327, coordenar com a T-400). Planejamento aprovado. O autor achou os textos "Você está aqui" e "Destino disponível" pequenos e pouco visíveis, mesmo com as luzes em volta das zonas.

#### Critérios da T-401

- Dada a zona atual do jogador, então um estandarte com "Você está aqui", em letra maior, e uma seta para baixo flutuam suavemente acima dela. O texto fica sempre visível. O estandarte substitui o selo dentro da peça.
- Dada a zona atual, então ela aparece um pouco mais elevada, com um foco de luz dourado, e não usa o contorno dos destinos, mesmo quando há ações nela. O dourado significa "estou aqui". Continua claro que a zona pode ser clicada, e o nome acessível mantém ", tem ação".
- Dadas as zonas para onde o jogador pode ir, então elas mantêm a cor de interação, com brilho mais discreto que o da zona atual.
- Dado um destino, então a indicação que hoje é o texto "Destino disponível" fica legível de longe e fácil de reconhecer, com menos destaque que o estandarte da zona atual.
- Dado o mapa, então o estandarte não cobre as setas de direção, o título, a arte nem a zona vizinha, inclusive na primeira linha do mapa, e não recebe cliques.
- Quando a vez, a posição ou os destinos mudarem, então as indicações acompanham o estado recebido. O frontend não calcula destinos.
- Dada a preferência por movimento reduzido, então nada flutua nem pulsa, e as diferenças continuam visíveis. A distinção entre "estou aqui" e "posso ir" não depende só da cor.

#### Proposta para o destino na T-401, para avaliação do autor

Trocar o texto pequeno por uma etiqueta na cor de interação, com fundo escuro, ícone de caminhada e o texto curto "Pode ir", em letra maior, no espaço acima do título. Com o ponteiro ou o foco, a etiqueta se acende. O texto curto permite uma letra maior sem cobrir a arte, e o ícone distingue o destino do estandarte. O autor pediu a melhoria sem definir a forma: mostrar na tela antes de finalizar. O ícone definitivo é do autor (README II.5).

#### Plano da T-401

1. Em `PartyMap.tsx`, hoje as duas indicações usam `--text-sm` dentro da peça, junto das moedas. Em `src/index.css` e `interaction.css`, a zona atual com ações recebe também o contorno de `[data-interaction]`, o mesmo dos destinos. Separar os dois estilos e rever os REQ-295 e REQ-296.
2. O intervalo entre as peças é pequeno e já abriga as setas de direção. Experimentar a posição do estandarte com a inclinação da mesa e, se faltar espaço, avaliar com o autor aumentar o intervalo.
3. Conferir com um a seis participantes, zoom de 50%, 100% e 200%, zona no topo do mapa, vários destinos vizinhos e artes claras e escuras, em 1280×720 e 1920×1080. Comparar capturas antes e depois e atualizar os testes que citam os textos atuais.

Fora desta tarefa, por decisão do autor: uma seta na borda da tela quando a zona atual sai da vista. O botão "Centralizar em mim" já atende.

- [x] **T-402 — Painel de Objetivos com o visual do jogo** (item 15 da revisão de voz, REQ-301, REQ-326, REQ-343 e D-167, coordenar com a T-393). Planejamento aprovado. O autor achou o painel simples e com uma fonte diferente do resto do projeto.

#### Critérios da T-402

- Dado o painel "Objetivos", então títulos e nomes usam `--font-title`, e textos, contagens e dicas usam `--font-body`. Nenhum texto do painel usa fonte monoespaçada.
- Dado o painel aberto, então ele tem sombra em camadas, brilho na borda e cabeçalho destacado, no mesmo estilo do popover de informações da carta (REQ-257).
- Dado o conteúdo, então a ordem é: o objetivo atual, a contagem de cada membro e, por último, as dimensões concluídas. Uma parte sem dados não aparece. As mensagens da D-167 continuam.
- Dado um objetivo de contagem, como "Reunir os itens", então cada contagem de membro mostra o texto atual ("tem", "falta") e uma barra de progresso. Quando não falta nada, aparece um sinal de concluído, que não depende só da cor.
- Dado um objetivo que se cumpre de uma vez, como concluir na zona ou vencer o chefe, então não há barra: ele mantém a estrutura atual, com "Atual" ou "Concluído" em texto.
- Quando o jogador aciona "Objetivos", então o painel surge a partir do botão e as linhas entram em sequência rápida. Depois disso, nada se move. Ao fechar, a saída é suave. As animações não bloqueiam a leitura, o foco nem o fechamento e respeitam o teto da D-21.
- Dada a preferência por movimento reduzido, então o painel abre e fecha sem animação.
- Dados o teclado, as dicas dos requisitos e o sigilo da zona e do chefe, então tudo continua como nos REQ-301 e REQ-343: Escape fecha e devolve o foco, e a dica não muda a altura do painel.

#### Plano da T-402

1. Partir dos devlogs 458, 501 e 518. Em `src/index.css`, a regra `.overlay-popover.objectives-panel` força a fonte monoespaçada e os títulos a herdam. Trocar pelos tokens e reaproveitar o estilo de `.overlay-popover--card`, sem herdar a largura dele nem mudar os outros popovers.
2. Em `Objectives.tsx`, reordenar as partes. A barra usa `required` do item e `quantity` e `missing` do membro, como chegam em `Party.objectives`. O sinal de concluído vem de `missing` igual a zero. Escolher a barra pelo tipo do passo, para que um tipo futuro sem contagem não a receba.
3. Procurar uma barra já existente no design system antes de criar outra. Se for criada, registrá-la em `DESIGN-SYSTEM.md`.
4. Conferir um a seis membros, vários itens, nomes longos, quantidade acima do necessário, passo de concluir com e sem chefe, save sem objetivos, teclado e movimento reduzido, em 1280×720 e 1920×1080. Atualizar os testes que dependem da ordem atual. Mostrar a animação ao autor antes de finalizar.

Fora desta tarefa: tipos novos de objetivo (ex.: falar com um NPC), regras de conclusão e o botão no cabeçalho.

- [x] **T-403 — Mapa como tapete da mesa** (item 16 da revisão de voz, REQ-140, REQ-206, REQ-295, REQ-300, REQ-304, REQ-334 e REQ-349, coordenar com T-388, T-390, T-392, T-393, T-394, T-400 e T-401). Planejamento aprovado. O autor quer o mapa no maior tamanho possível, como um playmat de TCG, com a mão e os controles por cima.

#### Critérios da T-403

- Dada a exploração, então o mapa vai da coluna de equipamentos até a borda direita da janela e do cabeçalho até a borda inferior. A página não ganha rolagem.
- Dados os equipamentos, então eles ficam em coluna própria à esquerda, fora do mapa. O inventário da T-392 fica à direita, sobre o mapa.
- Dada a mão, então ela fica sobre a parte de baixo do mapa, sem faixa nem degradê que o esconda. O deck e o descarte ficam ao lado dela, também sobre o mapa, sem moldura própria e com sombra que os faz parecer apoiados na mesa. Contadores e rótulos continuam legíveis sobre artes claras e escuras.
- Dados "Aproximar", "Afastar" e "Centralizar em mim", então eles ficam sobre o mapa, no canto superior direito da área livre, sem cobrir o inventário nem ser cobertos por ele.
- Dada a "área livre", então ela é a parte do mapa não coberta por inventário, mão e pilhas. Ao abrir a tela, ao receber a vez e em "Centralizar em mim", a zona do jogador vai para o centro dela. Toda zona pode ser trazida para a área livre pelo arrasto.
- Dado "Encerrar a vez", então ele fica no cabeçalho, conforme a T-393, e sai do canto inferior direito. O autor avalia a posição na tela.
- Dado um clique num controle, numa carta, numa pilha ou no inventário, então só esse elemento responde, uma única vez. O mapa não abre zona, não arrasta nem muda o zoom. As áreas de clique dos controles não se sobrepõem.
- Dado um ponto sem carta, pilha ou controle, inclusive nos vazios em volta das cartas da mão, então o clique, o arrasto e a roda do mouse agem no mapa.
- Dado um arrasto que começa no mapa e passa por cima de um controle ou carta, então soltar o botão não aciona esse elemento.
- Dados os controles da câmera e "Encerrar a vez", quando recebem o ponteiro, o foco ou o clique, então mostram destaque, transição suave e resposta ao pressionar. A área de clique não muda de tamanho nem de lugar durante a animação. Com movimento reduzido, o destaque aparece sem movimento.
- Dados eventos aleatórios e combate, então o layout deles não muda por esta tarefa.

#### Plano da T-403

1. Partir dos devlogs 171, 293, 455, 473 e 516. Hoje `.hud-main` reserva uma linha para a mão, e `.hud-body` tem margens e colunas. Rever a grade em `src/index.css` só para a exploração e definir uma ordem única de camadas entre mapa, controles, mão, inventário, popovers e avisos.
2. Em `.table-hand`, todos os filhos diretos recebem o ponteiro, e o leque ocupa a largura livre. Limitar o ponteiro às vagas das cartas e às pilhas. Preservar a ampliação, os menus e o arrasto das cartas (REQ-300, REQ-308 e REQ-325).
3. Em `MapCamera.tsx`, manter os controles fora da área de arrasto. `centerOnHost` e o zoom pelos botões e pelo teclado passam a usar o centro da área livre. Rever o ajuste de altura do REQ-295 e o popover da zona junto das bordas.
4. Em `Playmat.tsx` e `Playmat.css`, tirar moldura e fundo só na exploração, porque o combate usa o mesmo componente. Preservar as referências usadas nos voos das cartas (T-374).
5. Executar junto da T-388 e da T-392 ou logo depois, porque as três mexem na mesma grade. A transição para eventos segue a T-390: a coluna de equipamentos não muda de tamanho. Se a T-393 ainda não estiver pronta, mover "Encerrar a vez" para o cabeçalho atual.
6. Cobrir com e2e o clique em cada controle com uma zona atrás, os vazios entre as cartas, o arrasto que termina sobre um controle e o clique rápido repetido. Conferir mão vazia e cheia, zoom de 50%, 100% e 200%, zonas nas bordas e um a seis participantes, em 1280×720, 1920×1080 e 2560×1440. Revisar os REQs citados e comparar capturas antes e depois.

Fora desta tarefa: o layout de eventos e combate e as regras do jogo.

- [x] **T-404 — Assistir à vez dos outros pelo mapa** (item 17 da revisão de voz, README 11.4 e B.35, REQ-107 a REQ-109, REQ-111, REQ-132, REQ-295, REQ-320 e REQ-348, coordenar com T-389, T-393, T-398, T-401 e T-403). Planejamento aprovado. Hoje a vez dos ajudantes troca a partida por uma página de texto. O autor quer que os outros jogadores sejam a plateia de quem joga.

#### Critérios da T-404

- Dada a vez de outro jogador, então a tela continua na partida, com o mapa no palco. A página "Vezes dos ajudantes" e o texto "Passo {i} de {n}" deixam de existir.
- Dada a vez de outro jogador, então a câmera fica travada nele e o acompanha. Quem assiste não arrasta o mapa, não muda o zoom e não centraliza em si. Na própria vez, a câmera volta ao jogador, como no REQ-295.
- Quando quem joga se move, então a moeda dele percorre as zonas do percurso recebido, uma a uma. As moedas dos demais ficam onde estavam naquele ponto da sequência, e não onde terminam.
- Quando quem joga entra num evento aleatório ou combate, então a tela de quem assiste continua no mapa e não mostra carta, arena nem fases.
- Dado um evento aleatório de outro jogador, então há dois avisos: que ele iniciou o evento e se conseguiu ou não resolvê-lo. Dado um combate, também dois: que ele iniciou o combate e se ganhou, perdeu ou saiu sem vencer. Nenhum aviso traz golpe, dano, penalidade, recompensa ou nocaute.
- Dada uma negociação entre outros jogadores, então os avisos dizem que ela foi aberta e se foi aceita, recusada ou cancelada. O movimento não gera aviso, porque a moeda já o mostra.
- Dado um aviso de interação, então só quem assiste o recebe. Quem está jogando não recebe aviso das próprias interações.
- Dada a vez de outro jogador, então quem assiste não inicia nenhuma ação, mas pode consultar: ampliar cartas com o botão direito e abrir objetivos, inventário, pasta e fichas, sem os comandos de ação.
- Dado um convite de quem joga para negociar ou entrar num combate, então quem assiste pode aceitar ou recusar. Se entrar no combate, joga nele com a tela completa e volta ao mapa no fim, se a vez do outro continuar.
- Dado um grupo com um só humano e ajudantes de IA, então há "Pular" e um controle de velocidade, normal ou o dobro. Com outro humano no grupo, nenhum dos dois existe.
- Quando o jogador pular, então o mapa mostra o estado confirmado, e um resumo curto por ajudante, no mesmo nível de detalhe dos avisos, substitui os que faltavam. Sem pular, não há resumo no fim.
- Dada a preferência por movimento reduzido, então a moeda e a câmera mudam de lugar sem deslizar, na mesma ordem.

#### Avisos na própria vez, decididos pelo autor na T-404

- **Recusas e erros continuam em toast**, porque explicam por que a ação não aconteceu.
- **A carta achada em Vasculhar aparece em outro lugar da tela**, e só então o aviso dela sai. Antes de retirar os demais avisos de sucesso, listar onde cada resultado aparece. Se outro ficar sem lugar, propor um ao autor.

#### Plano da T-404

1. Partir dos devlogs 143, 144, 164 e 487. Em `PartySession.tsx`, a apresentação hoje retorna antes do HUD. Mantê-lo montado e levar a sequência de `HelperPresentation` para o palco e para os avisos.
2. O backend resolve as vezes e devolve `domainEvents` em ordem, com o estado final. Reconstruir a posição das moedas só com `fromZoneId` e `traversedZoneIds` recebidos. É reprodução do que chegou, sem deduzir regra.
3. Conferir o que o cabeçalho, a mão e as zonas mostram durante a sequência, para o estado final não antecipar o desfecho. Tratar a mudança de dimensão no meio do lote.
4. Partir de um passo de cerca de 1,5 s, com a metade na velocidade dobrada. Agrupar ou pular passos sem nada visível, como cada transição de combate, para não haver espera vazia. Verificar o evento aleatório que se converte em combate, para não faltar nem sobrar aviso.
5. Preservar a retomada e o reenvio do REQ-109, a fala única do início da vez (REQ-320), o combate do próprio jogador antes das vezes dos ajudantes (REQ-341) e o limite de três avisos.
6. Rever o REQ-348 e os requisitos citados. Conferir um a cinco ajudantes, convites aceitos e recusados, pular em cada fase, recarga no meio da sequência, teclado, leitor de tela e movimento reduzido.

A regra vale também para outros humanos. A implementação com humanos pertence à FEAT-26, que continua bloqueada (ROADMAP §3): esta tarefa não prepara código para ela.

- [x] **T-405 — Avisos de mercado, ferreiro e recuperação dos outros jogadores** (item 17 da revisão de voz, README 11.4 e B.35, depende da T-404). Planejamento aprovado como segunda etapa. **Bloqueada** até o contrato e o backend informarem essas ações.

#### Critérios da T-405

- Dada a vez de outro jogador, quando ele usar o mercado, o ferreiro ou recuperar vida, então quem assiste recebe um único aviso: "{jogador} entrou no mercado", "{jogador} entrou no ferreiro" ou "{jogador} recuperou vida".
- Dado o aviso, então ele não diz o que foi comprado, vendido ou refinado, nem quantidades, preços ou resultados.
- Dada uma opção de Recuperar que não cura vida, então o texto não afirma que a vida foi recuperada. Definir o texto com o autor na execução.

#### Dependência da T-405

`domainEvents` não traz essas ações. Propor no contrato acontecimentos sem detalhes, só com o tipo da ação, e criar a feature no ROADMAP nesse momento. Um cliente que não conhece o tipo novo recusa a resposta inteira, então o frontend precisa estar pronto antes de o backend passar a enviá-lo.

- [x] **T-406 — Reorganizar a tela de evento aleatório** (itens 18 e 27 da revisão de voz, REQ-210, REQ-299, REQ-328, REQ-336, REQ-342, REQ-354, D-188 e D-197, coordenar com T-390, T-391 e T-392). Planejamento aprovado. O autor achou a tela confusa e o painel de fases feio e mal posicionado.

#### Critérios da T-406

- Dado um evento aleatório, então as fases ficam numa faixa larga no topo do quadro, no centro, sem cobrir borda nem conteúdo. Ela tem três etapas: "Antecipação", "Encontro" e "Desfecho". A atual aparece maior e acesa.
- Dado o desfecho recebido do backend, então a terceira etapa troca "Desfecho" por "Êxito", em verde, "Revés", em vermelho, ou "Fuga", em cor neutra. A faixa também aparece na fuga bem-sucedida, em que hoje some.
- Dada a faixa, então ela mantém o painel metálico com luzes, com acabamento melhor. Quando a fase muda, a luz corre de uma etapa para a outra.
- Dado o encontro, então a carta fica à esquerda, com o nome inteiro, e o título genérico "Evento aleatório" sai. À direita, cada requisito tem uma só linha com o que falta pagar, seguida da área de pagamento quando houver.
- Dado o encontro, então "Desistir" e "Fugir" ficam juntos no rodapé do quadro. O custo de Vigor e o limiar da fuga, ou "automática", aparecem dentro do botão "Fugir". As explicações e a confirmação do REQ-337 não mudam.
- Dada a área de pagamento vazia, então ela mostra o texto que ensina a pagar. Quando há ao menos uma carta, paga ou escolhida, então o texto some e as cartas ficam centralizadas. Se todas as escolhidas saírem e nenhuma estiver paga, o texto volta.
- Dada a área com cartas, então ela continua aceitando as que faltam e se destaca durante o arrasto. O carrossel do REQ-354 não muda.
- Dado qualquer pagamento, então a tela não mostra identificador de requisito nem de cópia, como "attrs" ou "h2". As cartas pagas aparecem só na área de pagamento, e os demais pagamentos, com nome e ícone.
- Dado o resultado, então a carta fica à esquerda, no lugar que ocupava no encontro, e os ganhos ou perdas ficam à direita e entram um por um. O desfecho não é cortado. "Voltar ao mapa" fica embaixo, no centro e à vista sem rolar. As escolhas obrigatórias continuam acessíveis.
- Dada uma fuga bem-sucedida do próprio jogador, em evento aleatório ou combate, então um aviso grande com "Fuga!" em movimento cobre a tela por cerca de 1,5 s e dá lugar ao resultado. Ele some antes com clique ou tecla. Fuga que falhou não mostra o aviso, e recarregar a página não o repete.
- Dada qualquer animação desta tela, então ela não atrasa o estado nem trava os comandos. Com movimento reduzido, tudo aparece sem deslocamento, inclusive o aviso de fuga.
- Dadas as resoluções 1280×720, 1920×1080 e 2560×1440, então o encontro e o resultado cabem no quadro sem rolar, com um requisito de cartas.

#### Complemento da T-406 — painel direito do resultado

- Dado o Êxito da Clareira do Musgo Fosforescente como referência, preservar esquerda e centro. No painel direito, aumentar as fontes e separar os ganhos e perdas dos indicadores. Destacar **Reposição** e **Variação de Pico** com rótulos, valores alinhados e espaçamento suficiente para distinguir os grupos. Preservar escolhas e acesso a Voltar ao mapa.
- Exibir Reposição como `replacement.drawn` de `replacement.requested`, nessa ordem, inclusive se a compra for parcial ou zero. Exemplo de ajuda para **2 de 2** conforme README §14.4. “Você comprou 2 das 2 cartas previstas. Ao fim do evento, você compra uma carta do deck de atributos por carta da mão usada nos requisitos, mesmo se desistir após pagar parte deles. Cartas gastas em efeitos não contam.” Adaptar números e concordância ao resultado.
- Exibir a variação recebida em `peakDelta` com ganho, perda ou zero distinguíveis sem depender de cor. Ajuda conforme README §7.2. “O Pico é sua energia máxima. Ele limita o Vigor e influencia todos os modificadores. Este valor mostra quanto o evento aumentou ou diminuiu seu Pico. Aumentar o limite não recarrega o Vigor por si só.”
- Cada indicador tem sua própria ajuda, acessível por ponteiro, foco de teclado e toque, dispensável com Escape ou toque fora. Se houver referência às regras, abrir a seção correspondente em modal ou nova aba, preservar a partida e o foco de retorno e nunca navegar para Markdown na aba da partida.
- No resultado, remover integralmente linhas, marcadores, títulos e agrupamentos das cartas usadas na resolução, inclusive da árvore de acessibilidade. Não listar requisito, atributo, nome ou cópia da carta paga, nem entradas como “hand 6” e “hand 4”. Em pagamentos mistos, preservar informações pertinentes dos outros recursos sem linha vazia. Manter a área de pagamento do encontro, o processamento, o descarte, a reposição e as cartas do desfecho.

#### Plano da T-406

1. Partir dos devlogs 294, 503, 517 e 533. Medidas atuais em 1280×720: quadro de 846 × 507 px e painel de fases de 306 × 40 px no canto inferior esquerdo, sobre a borda do painel interno.
2. Em `RandomEventPanel.tsx`, levar `PhaseTimeline` para o topo e trocar as quatro fases por três etapas. A fase e o desfecho vêm do backend; o cliente só escolhe rótulo e cor.
3. Reunir "Pagas", "Restantes", "Cópias restantes" e "Restam" numa linha por requisito e tirar as molduras repetidas, como o `fieldset` "Pagamento". Preservar o nome acessível do grupo e o anúncio do progresso.
4. O texto torto vem de `interaction.css`: `.event-drop:has(.carousel)` abre uma coluna para o texto e outra para as cartas. Deixar uma só coluna e mostrar o texto apenas sem cartas.
5. Em `RandomEventPanel.tsx`, separar os usos de `Receipts` no encontro e no resultado. Eliminar a listagem textual de cartas pagas sem criar uma lista substituta. Preservar os dados de pagamento e as informações de reposição, variação de Pico, rolagem, Vigor gasto, pontos de ação perdidos e dívida. Conferir pagamento só com cartas e misto, desistência parcial, compra incompleta, variação positiva, negativa e nula e ambas as ajudas.
6. Criar o aviso de fuga como componente compartilhado com `@react-spring/web`, usado pelo evento e pelo combate com `escapeSucceeded`. Anunciar o texto a leitores de tela e levar o foco ao resultado. Registrar no `docs/DESIGN-SYSTEM.md`.
7. Tratar como mudança visual o estilo e o movimento, com animações e transições ricas no estilo do jogo, a pedido do autor. Alinhar os REQs citados e os testes que esperam quatro fases, recibos com `h2` e a carta central no resultado.
8. Conferir vários requisitos, equipamentos, recursos, sorteio, lote, recusa por mínimo, recompensa pendente, as cinco causas de resultado, mouse, teclado e movimento reduzido.

Fora desta tarefa: painéis de equipamentos e inventário (T-390 e T-392), dissolução das cartas pagas (T-391), arranjo do resultado do combate (REQ-350) e regras do jogo.

- [x] **T-407 — Consultar as cartas listadas nos desfechos** (item 18 da revisão de voz, REQ-137, REQ-244, REQ-245, REQ-260, REQ-263 e REQ-306, depois da T-406). Planejamento aprovado. Na partida, a miniatura de um item ganho não responde ao mouse, e o jogador não tem como saber o que é a carta.

#### Critérios da T-407

- A consulta abrange as cartas apresentadas pelo desfecho e os materiais de refino. Os recibos de cartas consumidas no pagamento do evento ficam excluídos conforme D-197.

- Dada a partida, quando uma carta aparece em miniatura em "Coisa boa" ou "Coisa ruim", de evento aleatório ou de combate, ou nos materiais de refino, então ela pode ser consultada.
- Quando o ponteiro ou o foco do teclado está na miniatura, então ela se eleva com transição, borda dourada e sombra. Com movimento reduzido, a borda e a sombra aparecem sem deslocamento.
- Quando clico com o botão esquerdo, ou uso Enter ou Espaço, então abre o popover de informações da carta listada, como no Editor.
- Quando clico com o botão direito, ou uso a tecla de menu ou Shift+F10, então a carta listada abre no detalhe do REQ-306. Só ela abre. No resto da carta, o botão direito continua ampliando o evento, o combate ou o equipamento.
- Quando fecho o popover ou o detalhe, então o foco volta à miniatura. Se ela estava dentro de um detalhe aberto, ele continua aberto.
- Dada uma carta de atributo, então o popover segue o REQ-244 e o REQ-306: sem efeitos, só o detalhe abre.
- Dada uma compra do deck de recompensas, sem carta definida, então não há consulta. Dada uma carta ainda carregando ou não encontrada, então a miniatura não aceita clique.
- Dado um desfecho ainda não decidido pelo backend, então ele continua oculto.
- Dado o Editor, então o comportamento atual não muda.

#### Plano da T-407

1. Partir dos devlogs 339, 381 e 474. Em `RandomEventFace.tsx`, `RewardThumbnail` só usa `RewardInfo` com o contexto `EditorRewards`. Por isso a partida mostra a imagem sem ação.
2. Reaproveitar `CardInfoPopover` e `useCardDetail`. `DetailEventCard` e `DetailCard` recebem o mesmo botão direito: parar a propagação na miniatura, inclusive a dos portais do React, que sobe até a carta de origem.
3. `RewardCard` também serve aos materiais em `CardFrame.tsx`. Listar onde a carta aparece reduzida, compacta ou com `inert`, como na mão e na área de pagamento, e não criar ali controles focáveis.
4. Conferir miniatura dentro do detalhe já aberto, lista com rolagem horizontal, Esc fechando uma camada por vez, mouse, teclado e movimento reduzido, em 1280×720 e 1920×1080.

- [x] **T-408 — Barra da classe sempre visível no mapa e no evento** (item 19 da revisão de voz, FEAT-53, README 8.9, REQ-362 e D-189, coordenar com T-386, T-400, T-403, T-404 e T-406). Planejamento aprovado. Hoje a Técnica de classe só pode ser usada dentro do resumo aberto pelo avatar. O autor precisou dela num evento aleatório e achou o lugar escondido.

#### Critérios da T-408

- Dado o mapa ou o encontro de um evento aleatório, então uma barra com as Técnicas do jogador fica logo acima da mão, visível sem abrir nada. Ela ocupa a mesma posição na tela nos dois casos.
- Dada cada Técnica recebida em `classTechniques`, então a barra tem um botão com ícone, nome e custo em cartas e Vigor. Com duas Técnicas de mesmo nome, o botão mostra também a classe.
- Dada uma Técnica disponível, quando aciono o botão, então abre a escolha das cartas a descartar que hoje fica no resumo, com o texto da Técnica, a contagem e "Usar {Técnica}". O botão da barra sozinho não gasta nada.
- Dada uma Técnica indisponível, então o botão aparece apagado e não abre a escolha. Com o ponteiro ou o foco do teclado, mostra o motivo recebido do backend. O cliente não calcula a disponibilidade.
- Quando o uso é aceito, então a escolha fecha, a mão e o Vigor se atualizam e aparece o aviso "{Técnica} usada.". Numa recusa, a escolha continua aberta com as cartas marcadas e a mensagem recebida. Cancelar não gasta nada.
- Dado um evento com cartas escolhidas para pagar e ainda não pagas, quando a Técnica descarta uma delas, então ela sai da área de pagamento e as outras escolhas ficam.
- Dado o resumo do jogador, aberto pelo avatar ou pela moeda da T-400, então a Técnica aparece só como informação, com texto, custo e situação, sem escolha de cartas nem botão de uso.
- Dado o combate, então a barra não aparece. O uso em combate é da T-386.
- Dada a vez de outro jogador, então a barra continua visível, sem permitir uso.
- Dado um jogador sem Técnicas ou um backend que não as envia, então a barra não existe e não deixa espaço vazio.
- Dada a barra, então ela não cobre as cartas da mão, nem ampliadas, nem a área de pagamento ou os comandos do evento. Em 1280×720, 1920×1080 e 2560×1440 a tela não ganha rolagem.
- Dada a barra sobre o mapa, então só os botões recebem o ponteiro. Os vazios em volta deles continuam agindo no mapa, como na T-403.

#### Plano da T-408

1. Partir dos devlogs 536 e 562. Extrair de `HostSummary.tsx` a escolha de cartas e o envio (`Technique`) para um componente próprio, reaproveitando `CopyChoices`. Deixar no resumo só a parte informativa.
2. Criar a barra em `src/features/party/` e mostrá-la junto de `MemberHand`, em `PartySession.tsx`, no mapa e no evento. A lista de botões aceita novos itens lado a lado. Não criar ações futuras, dados nem espaço reservado para elas.
3. Em `RandomEventPanel.tsx`, conferir as escolhas de pagamento quando a mão muda durante o encontro.
4. Coordenar a posição com a mão sobre o mapa (T-403) e com o quadro do evento (T-406). Medir a altura ocupada em 1280×720, que é o risco principal. O autor avalia a posição na tela.
5. Tratar como mudança visual o estilo e o movimento, no padrão do jogo. Sem arte do autor para o ícone, seguir a convenção de imagens do projeto.
6. Rever o REQ-362 e os testes que usam a Técnica pelo resumo. Cobrir mapa, evento, uma e várias Técnicas, indisponível com motivo, recusa, cancelamento, carta já escolhida para pagar, mouse, teclado e movimento reduzido.

Sem dependência do backend: `classTechniques` e `useClassTechnique` já estão validados (FEAT-53). Pode ser executada antes da T-386.

Fora desta tarefa: uso em combate e limite por classe (T-386), regras da Técnica e novas ações de classe.

As quatro tarefas seguintes tratam do combate (item 20 da revisão de voz). Ordem sugerida: T-409, T-410, T-411 e T-412. A T-410 só faz sentido com o Reforço funcionando. A T-411 é independente. A T-412 depende do backend.

- [x] **T-409 — Corrigir a recusa do Reforço de ataque** (item 20 da revisão de voz, FEAT-52, README 19.3 e REQ-361). **Validada na API real** com ajudantes e três classes (devlog 578). A causa era do backend: em grupo com ajudante de IA, a prévia respondia `combatDecisionPending`. O autor escolheu uma carta oferecida pela tela e recebeu "Esta ação não é permitida agora.". Segundo ele, acontece com qualquer carta.

#### Critérios da T-409

- Dado um ataque básico possível e uma carta oferecida em `boostableCards`, quando a escolho, então a prévia do bônus aparece, e "Atacar com reforço" conclui o ataque. Vale para as 12 classes, para cartas principais e secundárias e para qualquer posição na ordem de ataque, inclusive a primeira.
- Dada uma recusa da prévia ou do ataque reforçado, então a tela mostra o motivo específico em pt-BR, no lugar da frase genérica. Motivo desconhecido mantém a mensagem do backend.
- Dada uma recusa, então nenhuma carta sai da mão, o ataque não é gasto e "Atacar sem reforço" continua possível.

#### Plano da T-409

1. Partir dos devlogs 535 e 538. Os oito cenários da FEAT-52 passaram na API real com grupos temporários e solo. Reproduzir a falha numa partida comum, com o backend real, e registrar o pedido, a resposta com `details.reason` e o estado do combate.
2. Comparar com os grupos validados: ajudantes de IA no combate, turno do primeiro ciclo, cartas da coleção `base`, classes diferentes do Guerreiro, efeito usado antes do ataque e versão do backend no ar. São hipóteses, não causas.
3. Conferir se `combatId`, `turnId` e as cópias enviadas são os do estado mais recente. Se o pedido estiver certo e o backend recusar uma carta que ele mesmo ofereceu, a correção é do backend: parar e mostrar o Aviso de backend com a evidência.
4. Em `AttackBoost.tsx`, a prévia recusada mostra só `error.message`, sem `details.reason`. Reaproveitar o texto por motivo que as outras recusas usam em `PartySession.tsx`. `boostCardNotInHand` e `boostCardNotEligible` não têm texto próprio identificado: conferir e propor.
5. Escrever o teste de regressão da causa encontrada antes da correção. Validar na API real com mais de uma classe e com ajudantes.

- [x] **T-410 — Escolher o Reforço com as cartas da mão** (item 20 da revisão de voz, FEAT-52, REQ-340, REQ-361 e D-190, depois da T-409, coordenar com a T-403). Implementada e validada na API real (devlog 580). Ele achou o quadro atual confuso, pouco intuitivo e com informação demais.

#### Critérios da T-410

- Dado o menu de um inimigo e cartas em `boostableCards`, então ele mostra "Atacar" primeiro e "Reforçar ataque" logo depois. "Atacar" ataca direto, sem reforço. Sem cartas válidas, "Reforçar ataque" não aparece.
- Quando aciono "Reforçar ataque", então o menu fecha, o inimigo continua marcado como alvo e as cartas válidas da minha mão acendem. As outras ficam apagadas e não podem ser escolhidas.
- Quando clico numa carta válida, ou uso Enter ou Espaço, então ela sobe e fica marcada. De novo, volta. O botão direito continua ampliando a carta.
- Dada a escolha aberta, então uma faixa curta perto da mão mostra o Ataque antes e depois, por exemplo "Ataque 12 → 19", com "Atacar" e "Cancelar". Os valores vêm da prévia do backend.
- Dada a faixa, então o bônus e as combinações ficam numa dica, por ponteiro ou foco, com a explicação do termo "Reforço". O papel da carta, principal ou secundária, aparece na dica da carta.
- Dada nenhuma carta escolhida ou a prévia a caminho, então "Atacar" da faixa fica desabilitado. Numa prévia recusada, a faixa mostra o motivo da T-409 e as cartas continuam escolhidas.
- Quando aciono "Cancelar" ou Esc, então as cartas voltam, nada é gasto e o foco volta ao inimigo.
- Quando o ataque é aceito, então as cartas usadas vão da mão ao descarte, e a apresentação "Reforço +n%" do REQ-361 continua.
- Quando o combate, o turno ou o alvo deixa de valer, então a escolha se desfaz sem enviar nada.
- Dadas mão cheia e as resoluções 1280×720, 1920×1080 e 2560×1440, então toda carta válida pode ser escolhida, e a faixa não cobre as cartas, o alvo nem os comandos. A página não ganha rolagem.

#### Plano da T-410

1. Partir dos devlogs 519, 535 e 538. Levar a escolha de `BoostPicker`, em `AttackBoost.tsx`, para um estado compartilhado entre `CombatArena` e `MemberHand`. Manter `useAttackBoostPreview` como está.
2. Preservar os outros usos da carta da mão: efeitos, pagamento e ampliação (REQ-297, REQ-306 e REQ-336).
3. Tratar como mudança visual o brilho das cartas, a subida e a faixa. Com movimento reduzido, a marcação aparece sem deslocamento.
4. `CopyChoices` continua em uso pela Técnica (T-386 e T-408).
5. Rever o REQ-340 e o REQ-361 e os testes do quadro atual. Cobrir mouse, teclado, uma e muitas cartas, recusa e troca de turno. Mostrar ao autor antes de fechar.

- [x] **T-411 — Brilho suave em quem está na vez no combate** (item 20 da revisão de voz, REQ-339 e D-190). Planejamento aprovado. O autor não gostou do amarelo sólido na linha do tempo.

#### Critérios da T-411

- Dada a minha vez no combate, então o meu número na linha do tempo e o meu avatar na arena têm o mesmo brilho, que pulsa de leve e no mesmo ritmo. O fundo amarelo sólido e o contorno fixo atuais saem.
- Dada a vez de um inimigo ou de outro participante, então nada pulsa nem brilha. Na linha do tempo, quem age tem só um contorno discreto e parado. Na arena, não há marca.
- Quando a minha vez começa ou termina, então o brilho entra ou sai com transição.
- Dada a preferência por movimento reduzido, então o brilho fica parado.
- Dada a linha do tempo, então `aria-current` continua em quem age, e a leitura não depende só da cor.

#### Plano da T-411

1. Em `CombatArena.css`, as regras são `.combat-order li[aria-current]` e `.fighter[aria-current] .fighter__orb`. Em `CombatArena.tsx`, distinguir a vez do host da vez dos demais.
2. Tratar como mudança visual. O pulso deve ser lento e de baixo contraste, sem piscadas rápidas, e não pode mudar o tamanho nem a posição dos elementos.
3. Conferir durante a apresentação dos golpes, em que quem age muda a cada quadro, com muitos participantes e com a linha do tempo rolada.

- [x] **T-412 — Inimigos que impedem o Reforço** (item 20 da revisão de voz, README 13.3, 17.5, 18.1 e 19.3, REQ-340, REQ-361 e D-190, depois da T-409 e coordenar com a T-410). Planejamento aprovado. Validada na API real (devlogs 590 e 595).

#### Critérios da T-412

- Dado um inimigo com este efeito, enquanto ele estiver vivo, então o jogador não pode descartar cartas da mão para reforçar o ataque contra ele. O ataque básico comum continua possível.
- Dado um combate com outros inimigos, então o efeito vale só contra quem o tem. Os demais aceitam Reforço normalmente.
- Dado o menu desse inimigo, então "Reforçar ataque" não aparece, e "Atacar" ataca direto. Nenhum aviso, dica ou opção desabilitada explica a falta. Descobrir a restrição é parte do desafio.
- Dadas as informações do inimigo reveladas (REQ-344), então o efeito aparece junto das habilidades dele, como qualquer outro. Antes disso, segue a regra atual das informações ocultas.
- Dada uma tentativa de reforçar o ataque contra ele por outro caminho, então o backend recusa sem gastar cartas nem o ataque.
- Dado o Editor, então o efeito pode ser posto numa habilidade de inimigo, e nunca em equipamento ou carta de jogador.
- Dado o conteúdo do jogo, então poucos inimigos têm o efeito: chefes e alguns de categoria Elite. Nenhum inimigo Comum o tem.

#### Plano e dependência da T-412

1. **Regra.** Propor nova revisão do Apêndice B: efeito de "Interação de regra" (13.3), em habilidade passiva da pool só de inimigos (17.5), com a exceção citada em 19.3. Propor o nome ao autor. Aprovar antes de seguir.
2. **Contrato.** Criar a FEAT no `docs/ROADMAP.md` e propor a seção no contrato. Pontos a acordar: a entrada do efeito em `activation[]`, no modelo de `forbidTrade`; como o estado diz quais inimigos aceitam Reforço, porque `boostableCards` hoje vale para todos os alvos; o alvo na prévia, que hoje não o recebe; e o motivo da recusa. O cliente usa o que vier pronto e não lê o efeito da carta para decidir.
3. **Conteúdo.** Propor ao backend uma lista curta de inimigos, com a razão de cada um, para aprovação do autor. Conferir com a calibragem da FEAT-54, para não somar dificuldade demais.
4. **Aviso de backend.** Na execução, levar a regra, o contrato, a lista e os cenários: inimigo com o efeito sozinho, junto de outro sem ele, derrotado no meio do combate, tentativa recusada e efeito revelado.
5. **Frontend.** Depois do acordo: cliente, MSW, menu do inimigo e Editor, com testes. Validar na API real.

- [x] **T-413 — Textos diretos e travas na etapa Classe** (item 21 da revisão de voz, REQ-288, REQ-289, REQ-290 e D-191, README 8.2 e 8.6 a 8.8, coordenar com a T-387). Planejamento aprovado. **Depende do backend**, que guarda os textos e os valores da trava. O autor achou os textos ruins: pediu informação útil, rápida e direta, sem exemplos nem texto de ambientação.

#### Critérios da T-413

- Dada qualquer uma das 12 classes, então o texto dela diz em uma ou duas frases curtas no que ela é melhor e no que é pior. Sem "Ex.:", sem ambientação e sem números de regra.
- Dada qualquer uma das 48 especializações, então o texto dela diz em uma frase curta o que ela faz.
- Dado um texto, então ele cita só o que já funciona na partida. Especialização sem efeito em funcionamento mostra só o nome, a trava e os ícones, sem frase vazia nem aviso.
- Dada a classe, então uma linha própria mostra a trava, por exemplo "Trava: 10 Força e 10 Resistência". Dada cada especialização, então uma linha igual mostra a trava completa dela, com a da classe já somada, por exemplo "Trava: 14 Força, 14 Resistência e 6 Espírito".
- Dada a trava, então os números vêm prontos do backend e acompanham os valores do laboratório. O cliente não soma nem guarda valores. Sem o dado, a linha não aparece.
- Dada a trava, então uma ajuda explica que o deck pode não cumpri-la, mas sem ela os benefícios ficam desligados.
- Dado um texto que o autor editou no Editor, então a troca do conteúdo de fábrica não o apaga.

#### Exemplos para avaliação do autor

- **Guerreiro:** "Tem a maior Defesa e um dos maiores Ataques, mas é a classe mais lenta."
- **Bárbaro:** "Quanto menos vida, maior o Ataque.", só se o efeito já funcionar.

#### Plano e dependência da T-413

1. **Levantar com o backend** quais efeitos de classe e de especialização funcionam hoje. O contrato registra `effects: []` para as 48 especializações de fábrica (v1.125), o que pode ter mudado depois. Entregar ao autor a lista do que falta, para ele decidir se vira trabalho novo.
2. **Contrato**, a propor: os mínimos da trava da classe e de cada especialização no catálogo de classes. Hoje `BuildCheck.lockMinimums` traz só a trava da classe, e só na etapa Build.
3. **Textos.** Reescrever `docs/CONTEUDO-CLASSES.md` em nova versão, com as 60 descrições, e pedir a aprovação do autor antes de levar ao backend. Os da classe partem dos modificadores base e do conceito do README 8.7. Os da especialização partem do README 8.8, filtrados pelo passo 1.
4. **Banco existente.** O backend hoje só preenche descrição vazia. Acordar como trocar os textos de fábrica antigos sem tocar nos editados.
5. **Aviso de backend** com o contrato, os textos e os cenários. Depois do acordo: cliente, MSW, tela e testes, com validação na API real nas 12 classes.
6. Rever o REQ-289, que hoje pede um exemplo em cada parágrafo.

Fora desta tarefa: criar os efeitos que faltam.

### Item 22 da revisão de voz — Mão do jogador (D-192)

- [x] **T-414 — Adaptar o leque ao tamanho da mão e ao espaço disponível** (REQ-128 e REQ-325).

#### Critérios da T-414

- Dada uma carta, quando a mão entrar em repouso, então centralizá-la sem inclinação. Com várias, variar gradualmente altura, sobreposição e inclinação do centro às pontas. Evitar mudanças bruscas ao acrescentar uma carta ou redimensionar a janela.
- Dada uma mão cheia, quando o jogador percorrer o leque, então cada carta, inclusive nas duas bordas, terá uma faixa acessível ao ponteiro e ao foco. Manter arte e sinais de identificação visíveis, sem cortes nas extremidades ou bloqueio dos controles da mesa.

- [x] **T-415 — Estabilizar o foco e a leitura das cartas** (REQ-325).

#### Critérios da T-415

- Quando o ponteiro entrar na faixa de uma carta ou ela receber foco pelo teclado, então iniciar imediatamente elevação, alinhamento vertical e ampliação suaves. Enquanto o ponteiro ficar parado, a carta permanece legível e estável, inclusive nas pontas. A ampliação não deve transferir o foco para uma vizinha.
- Ao cruzar cartas lentamente, rapidamente ou em sentido inverso, transferir o destaque uma vez por mudança de alvo, sem piscar ou alternar involuntariamente. Ao sair, retornar suavemente à posição atual no leque. Preservar o acesso ao detalhe e a distinção entre foco e seleção.

- [x] **T-416 — Manter o arrasto contínuo até soltar ou cancelar** (D-192).

#### Critérios da T-416

- Dada uma carta pressionada, quando o gesto passar de clique para arrasto, então manter o ponto de pega sob o ponteiro, sem salto de posição ou escala. Ao atravessar vizinhas ou inverter a direção, somente a carta capturada acompanha o gesto. As demais não interceptam o arrasto nem disputam o foco.
- Ao entrar ou sair de um destino, atualizar o destaque conforme sua validade. Soltar em destino permitido aciona a interação existente uma única vez. Fora de destino válido, ao pressionar Escape ou perder a captura sem conclusão, cancelar, limpar os destaques e devolver a carta sem custo, jogada ou seleção residual.
- Preservar cliques, seleção múltipla, atalhos e restrições da ação corrente. Coordenar a soltura na área de pagamento com T-391 e a seleção de Reforço com T-410.

- [x] **T-417 — Recompor o leque em entradas e saídas** (REQ-349 e D-192).

#### Critérios da T-417

- Dada uma compra, uso, descarte ou devolução, quando mudar a composição da mão, então mover as cartas remanescentes de onde estão até seus novos lugares, sem teleporte, cópia visual ou troca de identidade. Ao sair uma carta, fechar gradualmente a lacuna. Ao entrar, abrir espaço em sincronia com sua chegada.
- Quando outra atualização chegar durante o movimento, continuar a partir das posições visíveis. Preservar foco e seleção das ocorrências que continuam na mão. Coordenar com os voos do tapete e a resolução de eventos para evitar duas animações da mesma saída.

- [x] **T-418 — Reordenar livremente a própria mão** (funcionalidade solicitada pelo autor, D-192).

#### Critérios da T-418

- Proposta para avaliação. Ao arrastar lateralmente dentro da mão, abrir uma prévia de espaço na posição de inserção, inclusive antes da primeira e depois da última carta. Ao soltar ali, inserir a carta e preservar a ordem relativa das demais. Repetir para obter qualquer ordem, sem gastar recursos ou enviar uma jogada.
- Ao sair da faixa de ordenação em direção a um alvo de jogo, remover a prévia e aplicar as regras da T-416. Uma soltura produz no máximo um resultado. Cancelar restaura a ordem anterior das cartas ainda presentes. Soltar na posição original mantém a mão intacta.
- Dadas duas cópias iguais, quando uma for movida, selecionada ou usada, então acompanhar a ocorrência correta. Em atualizações da mesma mão, manter a ordem local das remanescentes, retirar somente as que saíram e integrar novas cartas sem reordenar as anteriores. Resolver ações pela identidade ou índice vigente no estado da partida, independentemente da posição visual. Não alterar deck, descarte, custos ou regras de compra.

#### Plano de execução das T-414 a T-418

1. Mapear em `MemberHand`, `PartySession`, `Playmat`, `handMoves` e `handFlights` as posições, áreas de ponteiro, captura, seleção e identidade das cartas. Reproduzir a sensação de colisão antes de atribuir causa. Comparar trajetórias com o registro 566.
2. Antes da T-418, conferir no contrato e no estado local como distinguir ocorrências e reconciliar atualizações, inclusive se uma cópia sair durante o gesto. Se houver ambiguidade, registrar a limitação antes de definir a estratégia. Avaliar uma alternativa de reordenação pelo teclado.
3. Na execução, cobrir mãos vazia, unitária, pequena e cheia, duplicatas, bordas, cancelamento, atualizações rápidas e transição entre reordenar e jogar. Conferir pagamento, Reforço, detalhe, compras e descartes nas resoluções suportadas.
4. Comparar gravações e tempos de quadro antes e depois nos mesmos cenários de mão cheia. Verificar resposta contínua ao ponteiro, ausência de travamentos e de animações acumuladas após gestos sucessivos. Com movimento reduzido, manter foco, prévia, destino e resultado identificáveis.

### Item 23 da revisão de voz — Aviso de troca de vez (D-193)

- [x] **T-419 — Dar clareza e fluidez ao aviso de troca de vez** (REQ-320, D-193). Implementada (devlog 585). Escopo visual do `TurnOverlay` da T-342.

#### Critérios da T-419

- Dado um início de vez previsto no REQ-320, quando o aviso entrar, então o avatar e a identificação de quem recebe a vez devem ser reconhecíveis juntos. Manter “Sua vez” ou “Vez de {personagem}” conforme o participante e a rodada legível em segundo plano.
- Durante a entrada, a leitura e a saída, coordenar o movimento do avatar e da mensagem, sem aparição brusca, piscada, salto ou corte perceptível. Em fundos claros e escuros, distinguir retrato e texto do cenário sem depender apenas de cor. Avaliar sombra, contraste e efeitos discretos sem encobrir a identificação.
- Quando outra vez começar durante o aviso, substituir o conjunto sem misturar o retrato anterior com o novo texto. Preservar os gatilhos, a duração máxima vigente, o tempo da apresentação dos ajudantes, a opção de pular, o anúncio único e a passagem de cliques e teclado. Com movimento reduzido, manter a mesma clareza.

#### Plano da T-419

1. Retomar o devlog 487. Observar `TurnOverlay.tsx` e `TurnOverlay.css` nos fluxos de `PartySession` e `HelperPresentation`. Comparar a entrada do retrato, a leitura conjunta e a saída antes de atribuir causa à sensação de rapidez.
2. Comparar alternativas de transição e contraste em gravações antes e depois, com nomes longos, cenários claros e escuros, vez própria, ajudantes consecutivos e apresentação pulada. Submeter a leitura visual ao autor sem fixar novos tempos ou efeitos nesta etapa.
3. Integrar ao fluxo previsto na T-404 sem criar outro aviso. Manter separados os escopos de toasts (T-389), cabeçalho (T-393) e destaque persistente na arena (T-411).

### Item 25 da revisão de voz — Entrada do jogo e tabelas (D-195)

- [x] **T-420 — Menu inicial com identidade do jogo** (REQ-15, REQ-281 a REQ-283).

#### Critérios da T-420

- Ao abrir `/` sem consulta, apresentar fundo ilustrado, título central com contraste e menu logo abaixo. Dar destaque a Jogar. Disponibilizar Carregar jogo, Configurações, Regras e os acessos de desenvolvimento já permitidos, incluindo Laboratório quando habilitado. Manter o estado de conexão visível sem competir com o título.
- Ao carregar, revelar a lista de saves sob demanda, preservando consulta na URL, filtros, ordenação, paginação, ações, mensagens e retorno. Ao voltar de uma partida ou abrir um link com consulta de saves, recuperar a lista e o contexto esperado. Verificar teclado, tela estreita e falha da ilustração. Partir de `Home` em `src/App.tsx` e reutilizar `SavedGames`.

- [x] **T-421 — Melhorar a leitura do modo de jogo** (REQ-314, REQ-315 e REQ-322).

#### Critérios da T-421

- Ao entrar em Jogar, preservar o fundo, o zoom suave, a estrutura de escolha e os modos indisponíveis. Propor cabeçalho compacto com acessos identificáveis a Configurações e Regras e retorno ao modo. Reduzir margens laterais, espaçar controles e agrupar a explicação em parágrafos curtos com largura de leitura confortável.
- Ao apresentar a campanha, centralizar a sequência de dimensões em uma faixa própria separada dos botões. Se exceder a largura, garantir acesso às extremidades. Alinhar os topos e bases das capas, reservar o mesmo espaço para ausência ou falha da imagem e deixar os rótulos quebrarem sem deslocar a arte.
- Comparar Reino em Obras e Costa Velha, com e sem imagem, alternando “Oficial Montado pra Valer” e “Coleção Base”. Em `GameMode.tsx` e `play.css`, avaliar linhas comuns para arte, títulos e coleções, inclusive durante o carregamento.

- [x] **T-422 — Organizar as configurações do fundo do mapa**.

#### Critérios da T-422

- Em `Settings.tsx` e `Settings.css`, propor cabeçalho com Voltar, prévia do fundo selecionado e galeria de miniaturas uniformes. Identificar a opção ativa por marca e texto, inclusive o padrão vinculado à capa da coleção mais recente. Empilhar prévia e galeria em larguras menores.
- Manter seleção por rádio e teclado, aplicação atual da preferência e retorno à origem. Juntar Enviar imagem às orientações de formato e limite existentes. Exibir carregamento, operação em curso, falha e confirmação junto ao controle correspondente. Conferir imagem indisponível, galeria vazia e envio recusado sem indicar sucesso indevido.

- [x] **T-423 — Tornar a página de regras legível e responsiva**.

#### Critérios da T-423

- Em `RulesPage.tsx`, `RulesBody.tsx` e `rules.css`, avaliar fundo do jogo com painel de leitura contrastante, sumário lateral e artigo centralizado no espaço restante. Em tela estreita, recolher o sumário acima do artigo. Preservar âncoras, links, foco, conteúdo e retorno.
- Ao navegar por títulos longos e tabelas, impedir rolagem horizontal da página. Permitir quebra de palavras e limitar eventual rolagem local à tabela que realmente exceder o painel. Conferir a maior tabela, zoom, navegação por teclado e ausência de regressão nos modais que usam o mesmo conteúdo.

- [x] **T-433 — Mostrar os diagramas das regras como diagramas** (REQ-226, D-209).

#### Critérios da T-433

- Dados os diagramas da Parte I do README, então nenhum aparece como código, em `/regras` e no modal das regras.
- Dada uma bifurcação, então cada saída mostra o rótulo e o destino. Dada uma volta, então ela diz para onde volta.
- Dadas as larguras de 360, 1280 e 2560 px, então a página não rola na horizontal.

- [x] **T-434 — Aceitar os formatos da FEAT-60** (REQ-369, D-210).

#### Critérios da T-434

- Em `src/api`, aceitar os quatro gatilhos, as duas ativações, `limit`, a origem `specialization` (opções, opções indisponíveis e escolha de efeitos), `sourceCardId: null` e `sourceSpecialization`. Valores fora do contrato continuam recusados.
- Em `EffectsPanel`, `CombatArena` e `PartySession`, tratar a origem sem carta, sem buscar carta com id nulo.
- No Editor, abrir e salvar carta e classe com cada formato novo devolve o mesmo efeito. Tipos novos com rótulo em pt-BR.
- Fixtures do MSW com as quatro especializações do Guerreiro, um status do Gladiador e a compra do Espadachim, com os valores da seção.
- Ao terminar, avisar o backend de que o cliente aceita os formatos.

- [x] **T-435 — Mostrar o texto da especialização** (REQ-370, depende da T-434).

#### Critérios da T-435

- Mostrar `description` em `QuestPanel` (provação), `HostSummary`, `MemberState` e `HelperSheet`. Com `null`, sem espaço vazio.
- Conferir em 1280 × 720 o texto mais longo (Espadachim), sem corte nem botão escondido.

- [x] **T-436 — Validar a FEAT-60 (lotes 0 e 1) com o backend real** (REQ-369 e REQ-370, depende das anteriores e do backend).

#### Critérios da T-436

- Os oito cenários da seção passam contra a API real, com o MSW desligado.

- [x] **T-437 — Aceitar os gatilhos do lote 2 da FEAT-60** (REQ-369, D-210).

#### Critérios da T-437

- Em `src/api`, aceitar `whileTargetEnemyType` e `onElementAbilityDamage`. Valores fora do contrato continuam recusados.
- No Editor, abrir e salvar carta e classe com cada gatilho novo, e com `fleeTargetModifier` e `elementalAdvantageOverride` como passivos, devolve o mesmo efeito. Gatilhos novos com rótulo em pt-BR e editados pelo JSON.
- Fixtures do MSW com as cinco especializações, com os textos e efeitos da seção.
- Os cinco textos cabem na etapa Classe do Novo jogo em 1280 × 720, sem rolar (REQ-324).
- Ao terminar, avisar o backend de que o cliente aceita os gatilhos.

- [x] **T-438 — Validar o lote 2 da FEAT-60 com o backend real** (REQ-369 e REQ-370, depende da T-437 e do backend).

#### Critérios da T-438

- Os nove cenários do aditivo passam contra a API real, com o MSW desligado.

- [x] **T-439 — Aceitar os formatos do lote 3 da FEAT-60** (REQ-361 e REQ-369, D-210).

#### Critérios da T-439

- Em `src/api`, aceitar `whileTargetHealthPercent`, `whileFirstStrike`, `whileSlotEmpty`, `onLifeCostPaid` e `enemyAuraFlat`. Valores fora do contrato continuam recusados.
- No Editor, abrir e salvar carta e classe com cada formato novo, e com `whileHandCount`, `whileInventoryResourceCount` e `extraAttack` como passivos, devolve o mesmo efeito. Tipos novos com rótulo em pt-BR e editados pelo JSON.
- `enemyAuraFlat` mostra os ícones dos modificadores, como `combatAuraFlat` (REQ-247).
- Fixtures do MSW com as sete especializações, com os textos e efeitos da seção, e um turno do Mestre Marcial que começa com `attacksRemaining: 2`.
- Dado o primeiro de dois ataques feito, então "Atacar" e "Reforçar ataque" continuam disponíveis, a escolha de cartas do primeiro não passa para o segundo, e encerrar o turno sem o segundo ataque é possível.
- Os sete textos cabem na etapa Classe do Novo jogo em 1280 × 720, sem rolar (REQ-324).
- Ao terminar, avisar o backend de que o cliente aceita os formatos.

- [x] **T-440 — Validar o lote 3 da FEAT-60 com o backend real** (REQ-361, REQ-369 e REQ-370, depende da T-439 e do backend).

#### Critérios da T-440

- Os dez cenários do aditivo passam contra a API real, com o MSW desligado.

- [x] **T-442 — Aceitar os formatos dos lotes 4 a 9 da FEAT-60** (REQ-369 e REQ-372, D-212).

#### Critérios da T-442

- Em `src/api`, aceitar os gatilhos, ativações, durações, limite por vez, campos, ações, motivos de recusa e a transição dos lotes 4 a 9. Campo novo ausente (resposta anterior) tem valor neutro.
- No Editor, abrir e salvar carta e classe com cada formato novo devolve o mesmo efeito, com nome em pt-BR e edição pelo JSON. `breakOnScavenge` tem uma caixa própria.
- Os 48 textos cabem na etapa Classe do Novo jogo em 1280 × 720, sem rolar (REQ-324).

- [x] **T-443 — Janela de escolha e ações das especializações** (REQ-371 e REQ-372, depende da T-442).

#### Critérios da T-443

- Os critérios dos REQ-371 e REQ-372, com fixtures para cada tipo de opção.

- [x] **T-444 — Validar os lotes 4 a 9 da FEAT-60 com o backend real** (REQ-369 a REQ-372, depende das anteriores).

#### Critérios da T-444

- Os cenários dos seis aditivos passam contra a API real, com o MSW desligado. O resultado é dado por lote.
- Em 2026-12-30, os lotes 4, 5, 6, 8 e 9 passaram na API 1.218 (devlog 611). O lote 7 passou após a conferência visual do veneno na API 1.219 (devlog 612).

- [x] **T-441 — Criar o ambiente de teste descartável** (D-211).

Em 2026-12-30, o autor validou a T-441 por aceite explícito. O ciclo real de ligar e desligar o ambiente e reiniciar o PC não foi executado.

#### Critérios da T-441

- Dado o pedido de ligar, então as builds saem do último commit dos dois projetos, o jogo abre em `http://127.0.0.1:8090` com o laboratório e o editor, sem saves, com a coleção do autor e as imagens dela.
- Dada a porta 8090 ocupada, então nada sobe e a mensagem diz quem a usa. O banco, o backend e as imagens locais continuam no ar.
- Dado o pedido de desligar, então não sobra contêiner, imagem, rede, volume nem cache do ambiente.
- Dado o PC reiniciado, então o ambiente não volta, e a limpeza remove a sobra sem tocar num ambiente ligado.
- Dada a build de release, então ela continua sem o laboratório (REQ-05).

- [x] **T-424 — Priorizar a criação de grupo na campanha** (REQ-316, REQ-317 e REQ-323).

#### Critérios da T-424

- Em `/jogar/campanha`, colocar Novo jogo em primeiro plano com acesso a `/novo`. Manter Voltar e oferecer Continuar jogo como ação separada. Exibir os grupos salvos somente ao solicitar a continuação ou recuperar uma consulta ou retorno de partida. Preservar as etapas de criação já previstas nas T-387 e T-413.
- Avaliar modal grande centralizado conforme T-394, com foco inicial, fechamento e devolução do foco. Em `Campaign.tsx` e `SavedGames.tsx`, preservar as dez colunas, filtros, URL, ordenação global, paginação por altura, retomada, abandono e mensagens. Conferir lista vazia, retorno e abandono do último item da página. Coordenar a medição do espaço útil com T-425.

- [x] **T-425 — Investigar e estabilizar a apresentação das tabelas** (transversal, REQ-281 a REQ-283, REQ-317 e REQ-323 nos saves).

#### Critérios da T-425

- Dada uma consulta estável, ao abrir ou reabrir uma tabela, apresentar um estado de espera coerente até haver dados e espaço definidos. Evitar a sucessão visível de capacidades provisórias, páginas ou conjuntos de linhas. Não alterar filtros, ordenação ou página sem ação ou motivo previsto. Manter a correção legítima de página fora do intervalo.
- Ao redimensionar, respeitar a capacidade responsiva da campanha e a escolha explícita de tamanho onde houver. Preservar dados e navegação durante atualização ou resposta atrasada, sem exibir linhas de outra consulta como atuais. Diferenciar falta de resultados, carregamento e erro.
- Antes de corrigir, registrar por consumidor a sequência de renderizações, dimensões, parâmetros da URL, chave de consulta, requisições, respostas, IDs visíveis e estado provisório. Comparar abertura fria e com cache, retorno, filtros, ordenação, exclusão, textos longos e redimensionamento. Verificar tabelas locais e remotas da partida e laboratório, com e sem paginação. Usar o diagnóstico do devlog 569 para separar causas compartilhadas e específicas.

Na execução, revisar os critérios vigentes com o autor antes de mudar comportamento. Comparar as telas em 1280 × 720 e 2560 × 1440 e em janela estreita. Registrar evidências por tarefa.

### Item 26 da revisão de voz — Detalhe de materiais (D-196)

- [x] **T-426 — Girar o fundo da carta de material no detalhe em partida** (REQ-138 e REQ-306).

#### Critérios da T-426

- Dado o material Pedra Musgo recebido em evento aleatório, com movimento permitido, quando o jogador abrir o detalhe pelo botão direito, então o fundo atrás do ícone gira continuamente como no editor, uma volta a cada 60 segundos em velocidade constante. Aplicar a mesma regra aos demais materiais inspecionados em partida, independentemente da origem.
- Durante a rotação, manter a cobertura da área de arte em todos os ângulos, sem expor cantos, deslocar a moldura ou animar o ícone. Preservar os controles de ampliação e fechamento, o foco e a consulta de informações.
- Com movimento reduzido, manter o fundo estático. Preservar miniaturas, demais categorias de item, montarias e prévias do editor. Não estender ao jogo o zoom cíclico do ícone.

#### Plano da T-426

1. Retomar o devlog 570. Identificar o material pelos dados da carta no detalhe de `CardStage`. Avaliar o compartilhamento apenas da geometria e animação de fundo com o editor, sem depender dos estilos do laboratório na partida.
2. Na execução, comparar Pedra Musgo e outro material no editor e na partida, com movimento permitido e reduzido. Conferir a cobertura em ângulo diagonal, a estabilidade do ícone e o fechamento e reabertura. Usar um consumível e uma montaria como controles de escopo.

### Item 28 da revisão de voz — Modelos 3D pontuais (FEAT-55, D-198)

Tarefas para o futuro. Não iniciar sem autorização expressa do autor.

- [ ] **T-427 — Retomar os detalhes e fechar o contrato** (REQ-364 a REQ-368). Primeira tarefa, sem código.

#### Critérios da T-427

- Conversar com o autor, uma pergunta por vez, sobre: identidade e versões do modelo, metadados em arquivo ou PostgreSQL, valores exatos do visual PSX, luzes e controles da prévia, backup e limites. Não reabrir a D-198.
- No contrato, propor a seção da FEAT-55 com importação, lista, detalhe, exclusão, versões, miniatura e códigos de erro. O GLB sai por URL pronta do backend, com cache por conteúdo e CORS liberado no servidor de arquivos. Prever a troca futura por armazenamento de objetos sem mudar o catálogo. Emitir o Aviso de backend.

- [ ] **T-428 — Cliente de modelos 3D** (REQ-364 e REQ-365, depende da T-427 e do contrato acordado).

#### Critérios da T-428

- Tipos, validação, consultas e envio em `src/api/`. O download do GLB também passa por ali e entrega os bytes prontos, sem rede no carregador 3D. Fixtures do MSW com catálogo vazio, metadados e recusas, sem modelo de demonstração.

- [ ] **T-429 — Página "Modelos 3D" do editor** (REQ-364 e REQ-365, depende da T-425 e da T-428).

#### Critérios da T-429

- Importação, lista paginada, detalhe, exclusão, versões e mensagens de recusa. A tabela segue o comportamento estável definido na T-425. A página fica fora do build de release, conferida pelo `npm run test:build`.

- [ ] **T-430 — Biblioteca 3D e visualizador PSX** (REQ-367 e REQ-368, depende da T-428).

#### Critérios da T-430

- Conferir versões e instalar Three.js e React Three Fiber, sem pacotes auxiliares desnecessários. Validar o local proposto, `src/ui/three/`, sem regra do jogo nele. Registrar no devlog o tamanho do pacote separado.
- Carregamento tardio, redesenho sob demanda, isolamento por instância e liberação de memória. Testes com carregamento simulado.

- [ ] **T-431 — Prévia com ajustes temporários** (REQ-366, depende da T-429 e da T-430).

#### Critérios da T-431

- Controles, "Restaurar", "Copiar ajustes", "Gerar miniatura", aviso sem suporte a 3D e movimento reduzido. Operável por teclado, em 1280 × 720 e 2560 × 1440.

- [ ] **T-432 — Validar com o backend real e um modelo do autor** (REQ-364 a REQ-368, depende das anteriores e do backend).

#### Critérios da T-432

- Com um GLB fornecido pelo autor, importar, recusar um arquivo fora das regras, abrir a prévia e trocar de versão. Medir carregamento a frio e com cache, memória, tempo por quadro e aberturas repetidas em PC com vídeo integrado. Rever os limites com o autor. Não usar o `Carta-PSX.glb` do backend sem autorização.

## 8. Histórico

| Versão | Data | Mudança |
|---|---|---|
| 0.1 | 2026-11-13 | Versão inicial (FEAT-00): visão, arquitetura, decisões D-01 a D-10, pendências P-01 e P-02, tarefas T-01 a T-03. |
| 0.2 | 2026-11-13 | T-01 concluída: D-11 (TypeScript 6.0) e D-12 (libs de teste de componentes e estilo do Prettier); tabela 3.2 atualizada. |
| 0.3 | 2026-11-13 | D-13: correção do `npm audit` (ESLint ^10.15 e override do `minimatch`). |
| 0.4 | 2026-11-13 | T-02 concluída: D-08 detalhada (ponto de entrada de dev = `src/main.tsx` até a T-03; testes importam mocks, não lab; imports livres entre mocks/ e lab/). |
| 0.5 | 2026-11-13 | T-03 concluída: D-10 confirmada (`.env.development` com mocks ligados), D-14 (Zod resolve a P-01), D-15 (MSW pelo plugin `msw/vite`, fora do build); tabela 3.2 atualizada; área de e2e `app` criada (3.5). |
| 0.6 | 2026-11-14 | Fecho da FEAT-01 planejado: REQ-01 (estado da ponte na rota inicial), T-04, `useHealth` em 3.4, `HealthResponse` em 3.3 (CONTRATO v0.4 `acordado`). |
| 0.7 | 2026-11-14 | T-04 concluída: D-16 (health sem retry); REQ-01 explicita que erro HTTP sem envelope §1.4 válido cai em "Servidor indisponível. Tente novamente.". |
| 0.8 | 2026-11-14 | FEAT-02 planejada: REQ-02 a REQ-04, D-17 (só tema escuro), D-18 (tipografia), D-19 (1280×720 a 2560×1440), D-20 (textos dos tooltips no frontend), tarefas T-05 a T-07. |
| 0.9 | 2026-11-14 | T-05 concluída: D-18 revisada (Lora no lugar da Press Start 2P, pedido do autor), D-21 (valores da base visual em `src/ui/tokens.css`); REQ-02 ajustado à fonte de títulos. |
| 0.10 | 2026-11-14 | T-06 concluída: componente `Term` e catálogo `src/ui/terms.ts` com os 9 atributos (textos aprovados pelo autor); tooltip abaixo do termo, conferido pela regra de CSS (jsdom não mede layout). |
| 0.11 | 2026-11-14 | T-07 concluída: D-22 (originais em `assets-src/`, exportação manual para `src/assets/`, catálogo de produção vazio e ids de teste só nos testes); componente `CardCategory`. FE da FEAT-02 pronto. |
| 0.12 | 2026-11-14 | FEAT-03 planejada: REQ-05 (laboratório só no dev), REQ-06 (configuração ajustável), REQ-07 (vitrine de componentes, autor), D-23 (aprovada), hooks do laboratório em 3.4, área `lab` em 3.5, tarefas T-08 a T-10. |
| 0.13 | 2026-11-14 | T-08 concluída: cliente do laboratório (`useLabConfig`, `useUpdateLabConfig`, `useResetLabConfig`), `requestJson` e `LabConfigInvalidError` registrados em 3.4. |
| 0.14 | 2026-11-14 | T-09 concluída: rota `/lab` só no dev, D-24 (rotas de dev entregues por `src/main.tsx`; teste de build `npm run test:build`). |
| 0.15 | 2026-11-14 | T-10 concluída: tela de configuração e vitrine do laboratório; D-25; D-08 e D-22 ajustadas (testes em `src/lab/`, ids de teste usados pela vitrine). FE da FEAT-03 pronto com MSW. |
| 0.16 | 2026-11-14 | D-10 corrigida: a sobrescrita local no dev é `.env.development.local` (o `.env.development` vence o `.env.local` no Vite). Só texto, sem mudança de comportamento. |
| 0.17 | 2026-11-14 | FEAT-04 planejada: REQ-08 a REQ-13 (catálogo e os 5 tipos de carta), D-26 (catálogo só no laboratório), D-27 (efeitos como texto pronto), D-28 (categorias reais com arte pendente), hooks do catálogo em 3.4, tarefas T-11 a T-15. |
| 0.18 | 2026-11-14 | FEAT-04 alinhada ao CONTRATO v0.11 `acordado`: `type` com 6 variantes (filtro com "Evento aleatório" e "Evento de combate" e contagens), lista já traz a carta completa (sai `useCard`), zona mostra o número de setas e sem ofertas de serviço (fora da FEAT), regras comuns de campos ausentes, T-11 e T-12 ajustadas. |
| 0.19 | 2026-11-14 | T-11 concluída: cliente do catálogo (`useCollections`, `useCards`, schemas Zod das 6 variantes de `Card`); D-29 (handler por tabela de cenários, limites da validação, fixtures provisórias). |
| 0.20 | 2026-11-14 | T-12 concluída: catálogo de produção com os 8 `slot` e as 8 `itemCategory` em arte pendente (D-28); `src/ui/labels.ts` com os rótulos pt-BR de tipo de carta, raridade e §2.7, completos por tipo (`satisfies Record`). |
| 0.21 | 2026-11-14 | T-13 concluída: cartas de atributo, equipamento e item em `src/ui/cards/`; D-30 (modificadores no catálogo de termos, formatação pt-BR dos números). |
| 0.22 | 2026-11-14 | T-14 concluída: cartas de zona, evento aleatório e evento de combate em `src/ui/cards/`; D-31 (rótulos das ações de zona, polaridade com texto, bloco por inimigo). |
| 0.23 | 2026-11-14 | FEAT-05 planejada (CONTRATO v0.14 `acordado`): REQ-14 (menu e saves), REQ-15 (novo jogo), REQ-16 (grupo em sessão), REQ-17 (abandonar), D-32, área `party` e hooks da campanha em 3.4, tarefas T-16 a T-19. |
| 0.24 | 2026-11-14 | T-15 concluída: seção "Catálogo" no laboratório (`src/lab/CatalogSection.tsx`); D-33 (controles do catálogo). FEAT-04 com o lado FE pronto (MSW). |
| 0.25 | 2026-11-15 | T-16 concluída: cliente da campanha (`useParties`, `useCreateParty`, `useStartSession`, `useEndSession`, `useAbandonParty`, `PartyInvalidError`); `requestJson` com `DELETE`/`204`; D-34 (handlers por cenário, datas UTC). |
| 0.26 | 2026-11-15 | T-17 concluída: menu inicial com "Novo jogo" e "Seus jogos" e o abandono com diálogo (`src/features/home/SavedGames.tsx`); D-35. |
| 0.27 | 2026-11-15 | T-18 concluída: tela "Novo jogo" em `/novo` com erros por campo (`src/features/party/NewGame.tsx`); D-36. |
| 0.28 | 2026-11-15 | T-19 concluída: tela do grupo em sessão em `/grupo/:partyId` (`src/features/party/PartySession.tsx`); D-37. FEAT-05 com o lado FE pronto (MSW). |
| 0.29 | 2026-11-15 | FEAT-31 planejada (editor de conteúdo, só dev): REQ-18 a REQ-26, D-38 (erros por campo com texto do backend), D-39 (decisões do autor e da spec), área `editor` e cliente do editor em 3.4, tarefas T-20 a T-27. Depende do CONTRATO §3 FEAT-31. |
| 0.30 | 2026-11-15 | T-20 concluída: cliente do editor (`src/api/editor.ts`, `ContentInvalidError`, `PUT` no `requestJson`), fixtures e handlers do MSW por tabela de cenários; D-40, hooks listados em 3.4. |
| 0.31 | 2026-11-16 | T-21 concluída: rota `/lab/editor` e seção "Coleções"; D-41 (roteador de dados, guarda de alterações não salvas); REQ-19 e REQ-24 detalhados; `useEditorCollection` aceita `null`. |
| 0.32 | 2026-11-16 | T-22 concluída: seção "Cartas" do editor (filtros, busca, "Nova carta" com escolha de tipo); D-42. |
| 0.33 | 2026-11-16 | T-23 concluída: formulário de carta (base, zona, atributo) e pré-visualização; D-43 (formato no formulário, caminhos de erro, guarda única do editor). |
| 0.34 | 2026-11-16 | T-24 concluída: formulários de equipamento e item no editor, com sugestão de etiquetas da coleção; D-44. |
| 0.35 | 2026-11-16 | T-25 concluída: formulários de evento aleatório e de combate (lista de inimigos); todos os tipos têm formulário; D-45. |
| 0.36 | 2026-11-16 | T-26 concluída: publicar, duplicar e excluir carta no editor; D-46. |
| 0.37 | 2026-11-16 | T-27 concluída: validar como dimensão, exportar e importar coleção no editor; D-47. Lado FE da FEAT-31 pronto (falta validar contra o backend real). |
| 0.38 | 2026-11-16 | FEAT-06 planejada (CONTRATO v0.21 `acordado`): REQ-27 a REQ-33 (laboratório, catálogo, escolha de classe, partida preparada, editor com Carta de Dimensão e classes), D-48 (escolhas do autor), REQ-16 aponta para o REQ-30, área `party`/`editor` e hooks novos em 3.4, tarefas T-28 a T-34. |
| 0.39 | 2026-11-16 | T-28 concluída: cliente alinhado ao contrato da FEAT-06; D-49 (estado intermediário até T-29, T-30, T-32 e T-33); textos das T-29, T-30, T-32 e T-33 ajustados. |
| 0.40 | 2026-11-16 | T-29 concluída: `DimensionCard` no catálogo e no `FullCard`, forma das setas na carta de zona, testes dos 11 campos (REQ-27) e do filtro "Dimensão" (REQ-28). |
| 0.41 | 2026-11-16 | T-30 concluída: escolha de classe no "Novo jogo" (REQ-29), cenário `required` no handler padrão do MSW, D-50. |
| 0.42 | 2026-11-16 | T-31 concluída: partida preparada na tela do grupo (REQ-30), hook `useCatalogCards`, D-51. |
| 0.43 | 2026-11-16 | T-32 concluída: cliente do editor com classes e Carta de Dimensão, cenários das classes no MSW, `validate-dimension` da `fixture` válida; D-52. |
| 0.44 | 2026-11-16 | T-33 concluída: Carta de Dimensão e forma das setas no editor (REQ-31); D-53. |
| 0.45 | 2026-11-16 | T-34 concluída: classes no editor (REQ-32) e importação com classes (REQ-33); D-54. Lado FE da FEAT-06 pronto com MSW. |
| 0.46 | 2026-11-17 | FEAT-07 planejada (CONTRATO v0.28 `acordado`): REQ-34 (mapa em grade com escolha de zona), REQ-35 (Movimentar), D-55 (escolhas do autor), `usePartyAction` em 3.4, área `party` em 3.5, tarefas T-35 a T-37. |
| 0.47 | 2026-11-17 | T-35 concluída: `PlayerState.moveTargets`, `PartyAction`/`MoveAction` e `usePartyAction` em `src/api/parties.ts`; fixtures `moveTargets` e Party movidos e handler de ações por tabela de cenários no MSW (D-55 item 5: `stone-bend`/`whispering-grove`/`gray-harbor` → `200`; `old-mine` → `409 ACTION_NOT_ALLOWED`; zona desconhecida e `type` desconhecido → `400 ACTION_INVALID`). |
| 0.48 | 2026-11-17 | T-36 concluída: região "Mapa" na tela do grupo (`PartyMap`, REQ-34): grade pelas posições, zonas como botões com setas e "{characterName} está aqui", ligações só de `crossings` entre vizinhas, "Zona escolhida" com a carta e "Travessias com". Posição também em `data-col`/`data-row` (jsdom descarta as propriedades de grade). |
| 0.49 | 2026-11-17 | T-37 concluída: botão "Movimentar para {title}" na "Zona escolhida" só para zonas de `moveTargets` do host; a tela passa a mostrar o `Party` do `200` (sem novo `GET`, D-55 item 4) e "Você está em {title}." com o título da `zoneId` devolvida; erros na área de status sem mudar a tela. Lado FE da FEAT-07 pronto com MSW. |
| 0.50 | 2026-11-17 | FEAT-08 planejada (CONTRATO v0.33 `implementado (BE)`): REQ-36 (a vez na tela), REQ-37 (ações disponíveis, alinha o REQ-35), REQ-38 (Encerrar a vez), D-56, área `party` em 3.5, tarefas T-38 a T-40. |
| 0.51 | 2026-11-17 | T-38 concluída: `Party.turn` e `PlayerState.availableActions` no schema, `EndTurnAction` em `PartyAction`, `usePartyAction` aceita `endTurn`; fixtures com `turn`/`availableActions` (1 movimento = 2 pontos); cenário "0 pontos" por `id` de grupo (`party-sem-pontos`) no handler (D-56 item 3). |
| 0.52 | 2026-11-17 | T-39 concluída: região "A vez" antes do "Mapa" (rodada, vez, "{n} pontos de ação" com termo e singular), botão "Encerrar a vez" só com `endTurn` em `availableActions`, envio sem confirmação com os botões de ação desabilitados durante o pedido, "Rodada {round}: vez de {characterName}." no `200`; D-56 item 6 (termo `actionPoints`, rótulo opcional no `Term`). |
| 0.53 | 2026-11-17 | T-40 concluída: "Movimentar para {title}" só com `move` em `availableActions`; "Sem pontos de ação para Movimentar." na "Zona escolhida" quando a zona está em `moveTargets` e `turn.actionPoints` é 0; D-56 item 7 (sessão do MSW abre o grupo `party-sem-pontos` com 0 pontos). Fecha o lado FE da FEAT-08 com MSW. |
| 0.54 | 2026-11-17 | FEAT-09 planejada (CONTRATO v0.37 `implementado (BE)`): REQ-39 (valores no laboratório, alinha o REQ-06), REQ-40 (build e pasta, alinha o REQ-30), REQ-41 (Recuperar), REQ-42 (Ajustar deck), D-57, áreas `lab` e `party`, tarefas T-41 a T-44. |
| 0.55 | 2026-11-17 | T-41 concluída: 5 chaves da FEAT-09 em `GameConfigValues`; `build`, `buildSize`, `tcgFolder`, `tcgFolderCapacity` em `PlayerState`; `RecoverAction`, `AdjustDeckAction`; `ActionNotAllowedError` (`reason`, `cardId`); fixtures e tabela do MSW (D-57 item 6 detalhado); rótulos do REQ-39 no `LabPage`. |
| 0.56 | 2026-11-17 | T-42 concluída: listas "Build" e "Pasta de TCG" na seção do membro (REQ-40); o REQ-39 já estava no `LabPage` desde a T-41. |
| 0.57 | 2026-11-17 | T-43 concluída: grupo "Recuperar" (3 botões) na região "A vez" e status "Recuperou: vida …, Vigor …." (REQ-41); sem decisão nova. |
| 0.58 | 2026-11-17 | T-44 concluída: botão "Ajustar deck" e seção com uma linha por carta da build ∪ pasta, "Salvar build"/"Cancelar", validação inteiro ≥ 0, status "Build salva: {buildSize} cartas." e recusas por motivo na seção (REQ-42); D-57 item 9. Fecha o lado FE da FEAT-09 com MSW. |
| 0.59 | 2026-11-17 | FEAT-10 planejada (CONTRATO v0.41 `implementado (BE)`): REQ-43 (valores no laboratório, alinha o REQ-06), REQ-44 (inventário, equipamentos e bolsa, alinha os REQ-30 e REQ-40), REQ-45 (Preparar), REQ-46 (doação do laboratório), D-58, `useParty` e `useLabGrant` em 3.4, áreas `lab` e `party`, tarefas T-45 a T-48. |
| 0.60 | 2026-11-17 | T-45 concluída: `inventoryCapacity` e `purseCapacity` em `GameConfigValues`; `inventory`, `inventoryCapacity`, `equipment`, `purseCapacity`, `effectiveModifiers` em `PlayerState`; `prepare` em `PartyAction` e `availableActions`; 7 motivos novos em `ActionNotAllowedDetails`; `useParty` e `useLabGrant` (`LabGrantInvalidError`, `LabGrantNoSpaceError`); fixtures, 5 cartas novas e cenários do MSW; D-58 item 6. |
| 0.61 | 2026-11-17 | T-46 concluída: REQ-43 (rótulos já entraram na T-45, só testes) e REQ-44 na seção do membro (ouro com a bolsa, "Modificadores" efetivos e "Modificadores da classe", "Equipamentos", "Inventário"); D-58 item 7. |
| 0.62 | 2026-11-17 | T-47 concluída: REQ-45 ("Equipar"/"Guardar" no item da lista, envio, mensagens e recusas por motivo); a tela mantém o último `Party` devolvido quando um pedido seguinte falha; D-58 item 8. Cabeçalho corrigido (ficara em 0.60 na T-46). |
| 0.63 | 2026-11-18 | T-48 concluída: REQ-46 (seção "Doação" em `/lab`); `useCards` aceita `null`; `useLabGrant` invalida `partiesKey`; D-58 item 9. Lado FE da FEAT-10 pronto com MSW. |
| 0.64 | 2026-11-18 | FEAT-32 planejada (CONTRATO v0.46 `acordado`, com `lastScavenge`): REQ-47 (valores do cofre no laboratório), REQ-48 (ferramentas e decks de recompensas no catálogo), REQ-49 (no editor), REQ-50 (cofre na tela do grupo), REQ-51 (Vasculhar), REQ-52 (Usar cofre em lote), D-59, 3.4, áreas `lab`, `editor` e `party`, tarefas T-49 a T-53. |
| 0.65 | 2026-11-18 | T-49 concluída: cliente da FEAT-32 (`GameConfigValues`, campos novos das cartas, `Vault` e campos do `PlayerState`, `UseVaultAction`/`ScavengeAction`, motivos e `operationIndex` em `ActionNotAllowedDetails`); MSW da D-59 item 6; D-59 item 8. |
| 0.66 | 2026-11-18 | T-50 concluída: REQ-47 (e2e) e REQ-48 no catálogo (ferramenta, "Vasculha em", "Coletada com", "Decks de recompensas"); D-59 item 9. |
| 0.67 | 2026-11-18 | T-51 concluída: REQ-49 no editor ("Tipo de ferramenta", "Vasculha em", "Coletada com" no item; "Coletada com" no equipamento; "Decks de recompensas" na Carta de Dimensão); D-59 item 10. |
| 0.68 | 2026-11-18 | T-52 concluída: REQ-50 (cofre na seção do membro) e REQ-51 (Vasculhar na região "A vez", resultado por `lastScavenge`, `inventoryFull` com texto próprio); grupo `party-com-vara` no MSW; D-59 item 11. |
| 0.69 | 2026-11-18 | T-53 concluída: REQ-52 (seção "Usar cofre" com os formulários, a lista "Operações", o envio do lote e a recusa marcada por `operationIndex`); D-59 item 12. Lado FE da FEAT-32 pronto com MSW. |
| 0.70 | 2026-11-19 | FEAT-11 planejada dentro do retorno autorizado: REQ-53 a REQ-55, D-60, T-54 a T-57. Editor com campos JSON por parte escolhido pelo autor; contrato v0.52 recebido sem divergências entre cópias. |
| 0.71 | 2026-11-20 | T-56 concluída com MSW: status, ativação e pagamento por cópia na partida (REQ-54, D-60). |
| 0.72 | 2026-11-20 | T-57 concluída: FEAT-11 validada por HTTP e nas telas contra o backend real, sem MSW. |
| 0.73 | 2026-11-20 | T-54 concluída após aprovação de `typecheck` e `test:build`. |
| 0.74 | 2026-11-20 | FEAT-12 com CONTRATO v0.56 acordado. Critérios REQ-56 a REQ-59, D-61 e tarefas T-58 a T-62 aprovados pelo autor. |
| 0.75 | 2026-11-20 | T-62 concluída. FEAT-12 validada contra a API real com MSW desligado. |
| 0.76 | 2026-11-20 | Autor aprovou REQ-60 a REQ-62 e T-63 a T-67 da FEAT-13, conforme CONTRATO v0.64. T-63 concluída com cliente e fixtures MSW. |
| 0.77 | 2026-11-20 | T-64 concluída com MSW: catálogo, editor e laboratório de combate (REQ-60). |
| 0.78 | 2026-11-20 | T-65 concluída com MSW: tela, ações, pagamentos e desfechos de combate solo (REQ-61). |
| 0.79 | 2026-11-20 | T-66 concluída com MSW nos quatro cenários de escolha de efeitos disparados (REQ-62). T-67 aguarda integração com a API real. |
| 0.80 | 2026-11-21 | Proposta da FEAT-14 para aprovação: REQ-63 a REQ-65, T-68 e lacunas do contrato. Base: ROADMAP v0.64 e CONTRATO v0.66, que registra a validação da FEAT-13 após a T-67. |
| 0.81 | 2026-11-21 | Autor aprovou os REQ-63 a REQ-65 e a T-68 da FEAT-14. A T-68 aguarda o acordo do contrato. |
| 0.82 | 2026-11-22 | Autor aprovou os REQ-66 a REQ-70 e a T-69 da FEAT-15. A T-69 aguarda acordo do CONTRATO v0.70. |
| 0.83 | 2026-11-22 | T-69 concluída com MSW conforme CONTRATO v0.73. Interfaces e validação integrada seguem em etapas posteriores. |
| 0.84 | 2026-11-23 | Proposta da FEAT-16 para aprovação: REQ-71 a REQ-76, D-62, T-70 a T-74. Base: CONTRATO v0.81 (`implementado (BE)`) e ROADMAP v0.72. |
| 0.85 | 2026-11-23 | Autor aprovou os REQ-71 a REQ-76, a D-62 e as T-70 a T-74 da FEAT-16, com os textos propostos e o "Total previsto". Contrato sem mudança (v0.81). |
| 0.86 | 2026-11-23 | T-70 concluída com MSW conforme CONTRATO v0.81 (D-62 item 8). Telas e validação integrada seguem nas T-71 a T-74. |
| 0.87 | 2026-11-23 | T-71 concluída: laboratório, catálogo e editor com os campos do mercado (D-62 item 9). |
| 0.88 | 2026-11-24 | T-72 concluída: Ir ao Mercado na tela do grupo (REQ-73, REQ-74) e linha de expansões (REQ-76), com MSW (D-62 item 10). Abrir booster e validação integrada seguem nas T-73 e T-74. |
| 0.89 | 2026-11-24 | T-73 concluída: Abrir booster no Preparar e no Usar cofre, lista "Cartas do booster" e origem da entrega pendente (REQ-75, D-62 item 11), com MSW. Falta a T-74 (validação integrada). |
| 0.90 | 2026-11-24 | T-74 concluída: FEAT-16 validada contra o backend real (CONTRATO v0.82). |
| 0.91 | 2026-11-24 | Proposta da FEAT-17 para aprovação: REQ-77 a REQ-81, D-63, T-75 a T-79. Base: CONTRATO v0.85 (`acordado`) e ROADMAP v0.77. |
| 0.92 | 2026-11-24 | Autor aprovou a v0.91 com a fixture de dev do Artífice. T-75 concluída com MSW conforme CONTRATO v0.85 (D-63 item 8). |
| 0.93 | 2026-11-24 | T-76 concluída: laboratório, catálogo e editor do ferreiro (REQ-77, REQ-78, D-63 item 9). REQ-10 e REQ-21 alinhados ao REQ-78 (blocos "Refino" e "Encantamento"; "Slots"); rótulo "Identificador do encantamento {n}". |
| 0.94 | 2026-11-24 | T-77 concluída: estado do equipamento na tela do grupo e venda por cópia no Mercado (REQ-79), com MSW; formato do sufixo, descrição da venda e total por cópia fixados no REQ-79. |
| 0.95 | 2026-11-24 | T-78 concluída: seção do ferreiro e da Oficina com lote, confirmação, resultado e textos dos motivos (REQ-80, REQ-81), com MSW; formatação fixada na D-63 item 10. |
| 0.96 | 2026-11-24 | T-79 concluída: FEAT-17 validada contra o backend real (CONTRATO v0.87). O cenário "Lote com falha e quebra" tem 5 operações e nenhuma `skipped`; o MSW e o teste da T-75 (6 operações, D-63 item 8) ficam a alinhar. |
| 0.97 | 2026-11-24 | Proposta da FEAT-18 para aprovação: REQ-82 a REQ-89, D-64, T-80 a T-87. Base: CONTRATO v0.90 (`acordado`) e ROADMAP v0.83. |
| 0.98 | 2026-11-25 | Autor aprovou a v0.97. T-80 concluída com MSW conforme CONTRATO v0.90 (D-64 item 8). |
| 0.99 | 2026-11-25 | T-81 concluída com MSW: laboratório, catálogo e editor da montaria (D-64 item 9). |
| 1.00 | 2026-11-25 | T-82 concluída com MSW: montaria na tela do grupo e Transferir (REQ-84, REQ-85; D-64 item 10). |
| 1.01 | 2026-11-25 | T-83 concluída com MSW: Movimentar com montaria (REQ-86). |
| 1.02 | 2026-11-25 | T-84 concluída com MSW: Estábulo no Ir ao Mercado (REQ-87). |
| 1.03 | 2026-11-25 | T-85 concluída com MSW: destinos prontos, resultado do mercado por espaço e descarte por carta e espaço (REQ-88). |
| 1.04 | 2026-11-25 | T-86 concluída com MSW: origem "Montaria" nos efeitos ativáveis e texto do `noMount` no Preparar (REQ-89). |
| 1.05 | 2026-11-25 | CONTRATO v0.92 (aceite da v0.91): nova T-88 de alinhamento antes da T-87; D-64 item 4 atualizado. |
| 1.06 | 2026-11-25 | T-88 concluída com MSW: `craft` com `destination` (REQ-81, REQ-88) e `rewardDoesNotFit` para cópias acima do espaço no MSW. |
| 1.07 | 2026-11-25 | T-87 concluída: FEAT-18 validada contra o backend real (CONTRATO v0.94); D-64 item 8 com o 400 de `useAbility` do backend, alinhado no MSW. |
| 1.08 | 2026-11-25 | Proposta da FEAT-19 para aprovação: REQ-90 a REQ-96, D-65, T-89 a T-95. Base: ROADMAP v0.85; contrato da FEAT-19 a propor. Coleções estendidas e reprint fora (FEAT própria, decisão do autor). |
| 1.09 | 2026-11-26 | Autor aprovou a FEAT-33 (REQ-97 a REQ-101, D-66 e T-96 a T-99). T-96 aguarda o acordo do CONTRATO v1.01. |
| 1.10 | 2026-11-26 | FEAT-20 aprovada no FE (REQ-102 a REQ-106 e T-100 a T-104). T-100 aguarda o acordo do CONTRATO v1.05. |
| 1.11 | 2026-11-27 | FEAT-21 aprovada no FE. D-67, REQ-107 a REQ-109 e T-105 a T-108. T-105 aguarda o acordo do CONTRATO v1.11. |
| 1.12 | 2026-11-27 | FEAT-22 aprovada no FE. D-68, REQ-110 a REQ-114 e T-109 a T-112. T-109 aguarda o acordo do CONTRATO v1.16. |
| 1.13 | 2026-11-27 | Planejamento da FEAT-30 aprovado no FE. REQ-115 a REQ-119 e T-113 a T-116, com roteiro de validação solo pela API real. |
| 1.14 | 2026-11-29 | Planejamento da FEAT-23 aprovado no FE. REQ-120 a REQ-124, T-117 a T-120 e matriz de validação com MSW e API real, com base no CONTRATO v1.24 e no ROADMAP v1.14. |
| 1.15 | 2026-11-29 | Planejamento da FEAT-24 (proposto). REQ-125 a REQ-127 e T-121 a T-123, com base no CONTRATO v1.29 e no ROADMAP v1.19. |
| 1.16 | 2026-11-30 | T-121 concluída com MSW: `useRunAiSimulation`, quatro chaves novas de `LabConfig` e fixtures da FEAT-24 (D-69). |
| 1.17 | 2026-11-30 | T-122 concluída com MSW: chaves da simulação na configuração e seção "Métricas da IA" no `/lab` (D-70). |
| 1.18 | 2026-11-30 | T-123 concluída: FEAT-24 validada contra a API real (CONTRATO v1.33). |
| 1.19 | 2026-11-30 | Revisão visual com ajudantes de IA planejada (REQ-128 a REQ-136, T-124 a T-128), com a entrega da pausa obrigatória no navegador (T-128). D-71 (preferências locais) e D-72 (Tauri adiado, decisão do autor). Contrato sem mudança (v1.33). |
| 1.20 | 2026-11-30 | T-124 concluída: mesa, mão em leque, contadores, detalhe da carta e inventário recolhido com "Configurações" (REQ-128 a REQ-130). D-73 (composição confirmada com o autor). Contrato sem mudança (v1.33). |
| 1.21 | 2026-11-30 | T-125 concluída: limites de ajudantes na criação, membro da vez em destaque e passos numerados nas vezes da IA (REQ-131, REQ-132). D-74. Contrato sem mudança (v1.33). |
| 1.22 | 2026-11-30 | T-126 concluída: inimigos e combatente da vez em destaque, moldura do convite, lados da oferta lado a lado com detalhe por carta e marcadores de aceite, recusa e cancelamento (REQ-133, REQ-134). D-75. Contrato sem mudança (v1.33). |
| 1.23 | 2026-11-30 | T-127 concluída: métricas da IA no laboratório com tabela rolando no próprio bloco, metas com ícone e status e erros sem deslocar o relatório (REQ-135). D-76. Contrato sem mudança (v1.33). |
| 1.24 | 2026-11-30 | T-128 concluída: campanha com IA validada no Chrome contra a API real (backend `8329cab`, contrato v1.33), desfechos congelado e sucessora e descongelamento. T-104 e T-105 fechadas com as evidências já registradas (devlogs 136, 142 e 145). Pausa obrigatória (ROADMAP §3). Contrato sem mudança (v1.33). |
| 1.25 | 2026-11-30 | HUD da partida planejado a partir do teste do autor na pausa e aprovado pelo autor: REQ-137 a REQ-152, D-77 e T-129 a T-143 (sem log, inventário em modal, ações no popover da zona). REQ-151 e REQ-152 dependem do contrato (T-141). Cabeçalho da versão corrigido (estava em 1.23). |
| 1.26 | 2026-11-30 | T-129 concluída: `Modal`, `Popover` e `Tooltip` em `src/ui/overlays/`, com exemplos na vitrine do laboratório (REQ-137). Contrato sem mudança (v1.33). |
| 1.27 | 2026-11-30 | T-130 concluída: o detalhe da carta (`useCardDetail`) usa o `Modal` do REQ-137, no `body` sobre a tela inteira, título "Detalhe: {nome}" (REQ-138). CSS do modal antigo removido. Contrato sem mudança (v1.33). |
| 1.28 | 2026-11-30 | T-131 concluída: a zona clicada abre o `Popover` do REQ-137 com a carta, "Travessias com", as ações do host (na zona dele) ou "Movimentar para" (nas outras); "Recuperar" vira um botão que pede a opção; "Zona escolhida" sai (REQ-139). D-77 item 12. `Popover` (REQ-137): reposiciona ao crescer, limita a altura sem cobrir a âncora, foco visível nos controles internos, devolução do foco sem rolar a página. Contrato sem mudança (v1.33). |
| 1.29 | 2026-12-01 | T-132 concluída: câmera do mapa (REQ-140) com roda em torno do ponteiro, arrasto que não vira clique acima de 5 px, "Aproximar", "Afastar", "Centralizar em mim" e teclado; zoom de 50% a 200%. D-77 item 13. Contrato sem mudança (v1.33). |
| 1.30 | 2026-12-01 | T-133 concluída: HUD (REQ-141) com cabeçalho colado (nome do grupo e "Dimensão: {nome}"), faixa de status do host (REQ-142: Ouro, Vida, Pico, Vigor com tooltip e nome "{nome}: {valor}"), palco e mão com deck fixos na borda inferior; página sem rolagem em 1280×720 e 2560×1440. D-77 item 14 (gaveta provisória). Contrato sem mudança (v1.33). |
| 1.31 | 2026-12-01 | T-134 concluída: botões "Objetivo" e "Menu" no cabeçalho abrem modais do REQ-137 (REQ-143). "Menu": dimensão, cidade inicial, situação, "Salvo em", "Configurações" e "Encerrar sessão"; "Objetivo": conclusão da dimensão. Saem da gaveta provisória. D-77 item 15. Contrato sem mudança (v1.33). |
| 1.32 | 2026-12-01 | T-135 concluída: relógio da vez no cabeçalho (REQ-144) com "Rodada", "Vez de", pontos de ação, "Encerrar a vez" e a esteira circular anterior/atual/próximo, que sobe uma linha por troca (sem animação com movimento reduzido). A lista completa "Ordem dos jogadores" sai da gaveta. D-77 item 16 (clique no nome fica para a T-136). Contrato sem mudança (v1.33). |
| 1.33 | 2026-12-01 | T-136 concluída: ficha do jogador (REQ-145). O avatar "Ficha de {nome}" no canto superior esquerdo e os nomes da esteira (REQ-144) abrem o modal "{nome}" com a seção do membro; as seções saem da gaveta e o painel lateral do inventário (REQ-130) sai. D-77 item 17. Contrato sem mudança (v1.33). |
| 1.34 | 2026-12-01 | Visual do editor de conteúdo do laboratório planejado a pedido do autor (prints do estado atual): REQ-153 e T-144, sem mudar comportamento nem contrato (v1.33). Encaixe: durante a espera do backend na T-141, ou depois da T-143. |
| 1.35 | 2026-12-01 | Arte das cartas pelo id (opção 1 do autor): REQ-154, D-78 e T-145. Sem mudança de contrato (v1.33). |
| 1.39 | 2026-12-01 | T-139 concluída: o conteúdo do cofre sai da ficha e, com a seção "Usar cofre", vai para o modal "Cofre" (REQ-149). D-77 item 20. Contrato sem mudança (v1.33). |
| 1.40 | 2026-12-01 | T-140 concluída: tooltip com a descrição do catálogo nas ações do popover da zona e em "Encerrar a vez" (REQ-150); Esc com tooltip aberto fecha só ele. D-77 item 21. Contrato sem mudança (v1.33). |
| 1.41 | 2026-12-01 | T-141 concluída: FEAT-34 proposta no contrato (v1.34, `proposto (FE)`): `modifierBreakdown` com parcelas rótulo + `add`/`multiply` + número (REQ-151) e `GET /catalog/avatars` + `avatarId` (REQ-152), escolhas do autor. ROADMAP v1.25. T-142 aguarda "acordado". |
| 1.42 | 2026-12-01 | T-142 concluída com MSW: popover dos modificadores com as parcelas recebidas (REQ-151) e galeria "Avatar" em "Novo jogo", imagem no cabeçalho e na ficha (REQ-152). REQ-152 ganha o texto de `unknownAvatar` e as bordas (sem escolha, galeria vazia). Imagens em `src/assets/avatars/{id}.webp` (do autor); sem arquivo, glifo da classe. FEAT-34 FE aguardando o backend. |
| 1.43 | 2026-12-01 | T-143 concluída: cenários da FEAT-34 por HTTP e percurso do HUD (exploração, evento, combate, mercado, cofre) conferido pelo autor contra a API real, MSW desligado. FEAT-34 `validado` (CONTRATO v1.38, ROADMAP v1.29). |
| 1.44 | 2026-12-01 | T-144 concluída: visual do editor de conteúdo (REQ-153) em `src/lab/editor/EditorPage.css`: regiões com lista à esquerda e detalhe à direita, barras de ação com "Excluir…" separado, filtros em barra, formulários em grade, contagens em etiquetas, status com altura reservada e diálogo centralizado. "Excluir coleção" passa a ser o último botão do painel (ordem do teclado = ordem visual). Sem mudança de texto, papel ou contrato. |
| 1.45 | 2026-12-01 | T-67 marcada `[x]`: a validação integrada da FEAT-13 já tinha sido feita em 2026-11-21 (CONTRATO v0.66, ROADMAP v0.64); faltava só o registro. Contrato sem mudança. |
| 1.46 | 2026-12-01 | FEAT-35 planejada (contrato `acordado`, v1.41): REQ-155 a REQ-159, D-79 (imagens pela `imageUrl`, substitui a resolução local da D-78) e T-146 a T-152. |
| 1.47 | 2026-12-01 | T-146 concluída: cliente e MSW das imagens (REQ-155 a REQ-159): `artAssetId`/`imageUrl` em todas as cartas e `assetId`/`imageUrl` no avatar (`null` no conteúdo legado), `CardInput` sem `imageUrl`, export v1/v2 com `assets`, upload multipart, hooks de imagens e avatares do editor e cenários no MSW. Contrato sem mudança (v1.41). |
| 1.48 | 2026-12-01 | T-147 concluída: carta e avatar pela `imageUrl` recebida (REQ-155, D-79), com substituto em `null` ou falha ao carregar (`src/ui/RemoteImage.tsx`); o avatar do membro vem da galeria `GET /catalog/avatars`. Saem `cardArt.ts` e `avatarArt.ts`; skill `/assets` atualizada. Contrato sem mudança (v1.41). |
| 1.49 | 2026-12-01 | T-148 concluída: seção "Imagens" no editor (REQ-156, `src/lab/editor/AssetsSection.tsx`), global, abaixo das coleções. Contrato sem mudança (v1.41). |
| 1.50 | 2026-12-01 | T-149 concluída: campo "Arte" no formulário de carta (REQ-157), logo abaixo de "Situação", com a miniatura `alt="Miniatura de {id}"`; a pré-visualização mostra "Sem arte" acima da moldura pendente. Contrato sem mudança (v1.41). |
| 1.51 | 2026-12-01 | T-150 concluída: seção "Avatares" no editor (REQ-158), com a galeria e o formulário na mesma região; "Sem imagem" fica fora do botão (o nome acessível é "{name} · {id}"); erros de campo (`CONTENT_INVALID`/`CONTENT_ID_TAKEN`) aparecem só nos campos. Contrato sem mudança (v1.41). |
| 1.52 | 2026-12-02 | T-151 concluída: exportar e importar com imagens (REQ-159) coberto por testes de componente e e2e; o comportamento já vinha da T-146 (schema mantém `formatVersion`/`assets`, import invalida todo o editor, erros pela área de status e "Problemas"). O `413` `IMPORT_TOO_LARGE` fica só no teste de componente: o MSW do navegador não tem cenário acima de 50 MB. Contrato sem mudança (v1.41). |
| 1.53 | 2026-12-02 | REQ-155 e D-79: carta sem `imageUrl` ou com imagem que não carrega mostra a arte padrão "?" (`src/ui/cards/default-card-art.webp`) no lugar da moldura neutra. Avatar sem mudança. Contrato sem mudança (v1.44). |
| 1.38 | 2026-12-01 | T-138 concluída: modificadores à esquerda e equipamentos à direita do HUD, com popover de hover/foco e detalhe por clique direito (REQ-147, REQ-148). D-77 item 19. Tooltip aceita conteúdo. Contrato sem mudança (v1.33). |
| 1.37 | 2026-12-01 | T-137 concluída: botões "Inventário" e "Pasta TCG" abaixo do cabeçalho abrem modais (REQ-146); os blocos saem da ficha do host; a pasta extra da montaria passa para depois da pasta de TCG (REQ-84). "Configurações" sai do menu inicial e do "Menu" (REQ-143, D-71 revogada). D-77 item 18. Contrato sem mudança (v1.33). |
| 1.36 | 2026-12-01 | T-145 concluída (antes da T-137, a pedido do autor): arte da carta pelo id no `CardFrame`, moldura pendente sem arquivo (REQ-154). D-78 completada. Contrato sem mudança (v1.33). |
| 1.54 | 2026-12-02 | Laboratório reorganizado: atalho na tela inicial só no dev (REQ-160), abas com `?aba=` (REQ-161), valores em grupos com busca e ajuda "?" (REQ-162), barra fixa de Salvar/Restaurar (REQ-163); D-80; T-153 a T-155. Contrato sem mudança (v1.44). |
| 1.55 | 2026-12-02 | T-153 concluída: atalho "Laboratório" na tela inicial só no dev (REQ-160), entregue por `src/main.tsx` como `devNav`; o `App` continua sem importar `src/lab/` (D-24). Contrato sem mudança (v1.44). |
| 1.56 | 2026-12-02 | T-154 concluída: abas do laboratório com `?aba=` e barra fixa (REQ-161, REQ-163). D-80 detalhada: o único `<form>` fica na barra e os campos dos painéis se ligam a ele pelo atributo `form` (a aba "IA" tem a seção "Métricas da IA", que tem formulário próprio e não pode ficar aninhada); só os painéis de configuração ficam montados, os de "Catálogo", "Doação" e "Componentes" montam ao abrir. Contrato sem mudança (v1.44). |
| 1.57 | 2026-12-02 | T-155 implementada (fecha após a revisão dos textos pelo autor): grupos, busca "Buscar valor" e botões "?" com tooltip nos valores (REQ-162). Tabela em `src/lab/configHelp.ts` (`Record<NumericKey, string>` de ajuda e lista de grupos conferida no tipo). Os textos de ajuda seguem **para revisão do autor**; o prazo de teste do `LabPage.test.tsx` sobe de 15 s para 40 s (os "?" dobram os nós da página, só o prazo muda). Contrato sem mudança (v1.44). |
| 1.58 | 2026-12-02 | Mesa de coleções no editor (FEAT-36, decisão do autor): abas e páginas de edição (REQ-164), barra e divisão (REQ-165), mesa de cartas (REQ-166), visualizador (REQ-167), ampliar a carta (REQ-168), filtros customizáveis (REQ-169); D-81; T-156 a T-164; tela `editor` em 3.5. Contrato a mudar (`/contrato FEAT-36`: lista com carta completa e filtros novos). |
| 1.60 | 2026-12-02 | T-157 concluída: barra "Ações da coleção" com o combobox "Coleção", divisão mesa/visualizador e divisor com a largura em `localStorage` (REQ-165, D-81); detalhes fixados no próprio REQ. Contrato sem mudança. |
| 1.59 | 2026-12-02 | T-156 concluída: editor em abas (`?aba=`) e páginas de edição em `/lab/editor/colecoes/…` (REQ-164), com os detalhes fixados no próprio REQ (rota única para carta nova e salva, "Cancelar" volta à aba, avisos pelo estado da navegação). Testes do REQ-19 a REQ-26, REQ-31 a REQ-33, REQ-153 e REQ-156 a REQ-158 alinhados ao layout. Contrato sem mudança. |
| 1.61 | 2026-12-02 | T-158 concluída: `useEditorCards` devolve `EditorCard[]` e envia os 8 filtros novos da FEAT-36 na ordem do contrato (`hasArt` como `true`/`false`, vazios não vão); `EditorCardSummary` sai do código. MSW: a lista da `fixture` traz `EditorCard[]` de todos os tipos fixos, com a `blade-of-dusk` na arte `<red>` (só na lista; `GET` da carta segue sem arte, para não mudar os cenários da FEAT-35), `zoneQuest` só quando criada no editor; `?rarity=mythic` responde o `400` de filtro desconhecido. Contrato sem mudança. |
| 1.63 | 2026-12-02 | T-160 concluída: visualizador (REQ-167) com a coleção, a carta sob o ponteiro ou com foco, a carta fixada por clique (`aria-pressed`), "Editar coleção" e "Editar carta"; detalhes fixados no próprio REQ. Contrato sem mudança. |
| 1.64 | 2026-12-03 | T-161 concluída: ampliar a carta (REQ-168) por botão direito, Shift+F10 ou tecla de menu; detalhes fixados no próprio REQ. Contrato sem mudança. |
| 1.65 | 2026-12-03 | T-162 concluída: filtros customizáveis (REQ-169) num painel não modal ancorado em "Filtros", com subtipo por tipo, contagem de ativos e "Limpar filtros"; os filtros do REQ-20 saíram de cima da mesa (testes do REQ-20 e e2e alinhados; o e2e visual do REQ-153 sobre a barra de filtros saiu). Detalhes fixados no próprio REQ. Contrato sem mudança. |
| 1.66 | 2026-12-03 | T-163 concluída: visual da mesa (REQ-165 a REQ-169), só CSS: moldura sobreposta da carta (hover, fixada em `--color-accent`, arrasto), foco em `--color-focus`, divisor destacado ao apontar/focar, painel de zoom, faixa do painel de filtros, ampliação pixelada; transições desligadas em reduced motion. Sem decisão durável nova. |
| 1.67 | 2026-12-03 | Mesa compacta e ações rápidas (decisão do autor): cabeçalho e barra compacta (REQ-170), ajudas em popover (REQ-171), organizar a mesa (REQ-172), menu de ações rápidas e ampliar no visualizador (REQ-173, altera REQ-167 e REQ-168); D-82; T-165 a T-169. Contrato sem mudança. |
| 1.68 | 2026-12-03 | Primeira etapa da revisão do laboratório aprovada após a T-169. Cabeçalho compartilhado, edição compacta de coleção e ajudas das ações (REQ-174, T-170). |
| 1.69 | 2026-12-03 | Revisão do laboratório e do editor (FEAT-37), REQ-175 a REQ-181 e T-171 a T-178. Retomada após T-170. Contrato novo a acordar para apelidos, busca por vínculos e importação em lote. |
| 1.70 | 2026-12-03 | T-176 concluída com CONTRATO v1.51 e ROADMAP v1.43. T-177 liberada com MSW. Validação da T-178 com API real aguarda a entrega do backend. |
| 1.71 | 2026-12-03 | T-178 concluída com CONTRATO v1.52, ROADMAP v1.44 e validação real da FEAT-37 registrada no devlog 223. |
| 1.72 | 2026-12-03 | FEAT-38 planejada com REQ-182 a REQ-184 e T-179 a T-182. |
| 1.73 | 2026-12-03 | Proposta de revisão do guia de geração e dos formulários de cartas, REQ-185 a REQ-190 e T-183 a T-188. |
| 1.74 | 2026-12-04 | Revisão aprovada pelo autor. T-183 concluída com referência autossuficiente e exemplos JSON verificados localmente. |
| 1.75 | 2026-12-04 | T-184 concluída com REQ-186 e REQ-187. Registro no devlog 232. |
| 1.76 | 2026-12-04 | Planejamento dos ajustes do Laboratório e Editor após revisão do autor. REQ-191 a REQ-195, T-189 a T-194 e devlog 237. |
| 1.77 | 2026-12-06 | T-192: o autor decidiu que `untilAttackMissed` e `untilDamageTaken` terminam com o combate (README B.24). O modal só as oferece depois de o backend validar; sem mudança de contrato. Devlog 265. |
| 1.78 | 2026-12-07 | T-192: o autor decidiu que renascer em outra zona conta como sair da zona (README B.25), e `untilLeaveZone` termina nesse caso. O modal só oferece `untilLeaveZone` depois de o backend validar; sem mudança de contrato. Devlog 271. |
| 1.79 | 2026-12-07 | T-192 encerrada por decisão do autor. Pendências do REQ-194, sem evidência de execução e por isso fora do modal: outros modificadores condicionais em passivas, edição geral de durações embutidas fora do modificador temporário, custos manuais e demais famílias de gatilhos. Cada uma vira T-xx só quando o backend trouxer evidência. Devlog 277. |
| 1.80 | 2026-12-07 | T-185 concluída: auditoria do REQ-188 contra o código de 2026-12-04 (devlog 233) e o CONTRATO (FEAT-15, FEAT-16, FEAT-18); acrescentados testes das ações obrigatórias de Urbana e Habitada, da reordenação do deck de missões e da ajuda de ordem. Sem código de produção. Devlog 278. |
| 1.81 | 2026-12-07 | T-186 concluída: auditoria do REQ-189 contra o código de 2026-12-04 (devlog 234). Teste novo dos seletores condicionais do efeito revelou seletor de valor (fixo, fórmula, sem valor) sem ajuda; corrigido. Devlog 279. |
| 1.82 | 2026-12-07 | T-187 concluída: auditoria do REQ-190 contra o código de 2026-12-04 (devlog 235). Teste novo dos seletores das regras executáveis revelou estatística, duração e tipo sem ajuda; corrigido. Devlog 280. |
| 1.83 | 2026-12-07 | Revisão do autor de 2026-12-07 (pasta FIXES): REQ-196 a REQ-217, D-84 a D-90, T-195 a T-212. Libs aprovadas: `@react-spring/web` e `@dnd-kit/*`. FEAT-39 e FEAT-40 propostas no CONTRATO v1.76. |
| 1.84 | 2026-12-07 | T-195 concluída: dependências `@react-spring/web` e `@dnd-kit/*`, imagens da D-89 em `src/assets/` e `assets-src/avatars/`, `HelpBadge`, `EditableList`, `StepperModal`, `OptionExplanation`, `GlassPanel`, `ModifierIcon` com testes. D-91. |
| 1.85 | 2026-12-07 | T-196 concluída: `CardFrame`, `cardFace`, `FramedCard` e `framed` em `FullCard`/`DetailCard`, aplicados no visualizador do Editor (com "Dados completos") e na mão. D-92. |
| 1.86 | 2026-12-07 | T-197 concluída: ampliação só com a arte para todos os tipos, "Visualizar arte" no menu da mesa, tipo da carta de atributo abaixo da arte e carta da mão ampliada inteira (título voltou a aparecer). D-93. |
| 1.87 | 2026-12-07 | T-198 concluída: etiquetas e modificadores do equipamento como listas editáveis (REQ-199, REQ-200). D-94. |
| 1.89 | 2026-12-07 | T-200 concluída: modal de efeito em duas colunas com resumo e explicação da opção escolhida (REQ-202); "Como importar" com modal de ajuda (REQ-203). D-96. |
| 1.90 | 2026-12-07 | T-201 concluída: "?" e frases de abertura no encantamento e nos efeitos do equipamento; ajuda de Ajuste de preço e Coletada com (REQ-204). D-97. |
| 1.91 | 2026-12-07 | T-202 concluída: listas de texto no padrão do REQ-199, explicação da opção em raridade, categoria, slot e inimigo, e seção "Regras executáveis" no evento aleatório (REQ-205). D-98. |
| 1.92 | 2026-12-07 | T-203 concluída: padrões do `QueryClient` sem refetch ao focar ou remontar, catálogo invalidado pelo Editor, doação grava o cache (REQ-216); "Voltar ao início" na barra do laboratório (REQ-211). D-99. |
| 1.93 | 2026-12-08 | T-204 concluída: cabeçalho com painel digital de pontos de ação e rodada, membros em acordeão, modificadores com o ícone próprio em coluna centralizada, Inventário e Pasta TCG à direita, "Encerrar a vez" flutuante (REQ-206, REQ-215). D-100. |
| 1.94 | 2026-12-08 | T-205 concluída: visualizador de equipamentos em uso na gaveta, com os 8 espaços, arte, popover de resumo e detalhe no frame PSX (REQ-207); substitui a coluna do REQ-148. D-101. |
| 1.95 | 2026-12-08 | T-206 concluída: zonas como peças de tabuleiro em madeira com a arte de pé e fichas redondas com avatar ou inicial; mesa mais inclinada e zonas mais afastadas (REQ-208). D-102. |
| 1.96 | 2026-12-08 | T-207 concluída: evento em sobreposição no palco, com equipamentos à esquerda, carta oculta clicável ao centro, inventário à direita e linha do tempo das fases em painel metálico (REQ-210). D-103. |
| 1.98 | 2026-12-08 | T-209 concluída: Novo jogo em três etapas (Identidade, Classe, Build) com avatar em modal e envio de imagem, classe com afinidades e especializações, build em círculo com `build-check` do backend e builds salvas no navegador (REQ-212 a REQ-214, REQ-29, REQ-102, REQ-152). D-105. |
| 1.99 | 2026-12-08 | T-210 concluída: tela `/configuracoes` (fundo do mapa: padrão, capas e imagens enviadas) acessível pela tela inicial e pelo Menu da partida; fundo desfocado com paralaxe suave atrás das peças do mapa (REQ-209). D-106. |
| 2.00 | 2026-12-08 | T-211 concluída: Editor com descrição, ambientação, afinidades e arte da classe, textos das especializações e capa da coleção; o `PUT` da classe leva os campos novos (REQ-218). D-107. |
| 2.01 | 2026-12-08 | T-212 concluída: FEAT-39 (CONTRATO v1.80) e FEAT-40 (v1.82) validadas contra a API real (devlog 299 e 300); revisão do autor de 2026-12-07 encerrada e pasta `FIXES/` apagada. |
| 2.02 | 2026-12-09 | Revisão do autor de 2026-12-09 (pasta FIXES): REQ-219 a REQ-227, D-108, T-213 a T-221. Lib aprovada: `marked`. |
| 2.04 | 2026-12-09 | T-214 concluída: D-109 (habilidades como blocos em `CardFaceData.abilities`, fora do `effectText`; carrossel da direita para a esquerda em todo texto que não cabe, inclusive modificadores; pico em medalhão; raridade só em losangos com tooltip). |
| 2.05 | 2026-12-09 | T-215 concluída: D-110 (carta de atributo só com arte, bordas e ícones dos atributos; visualizador sem "Dados completos", id e situação abaixo do frame; e2e da face detalhada no Editor apagados). |
| 2.06 | 2026-12-09 | T-216 concluída: D-111 (frame compacto na mesa, menu de contexto em coluna, MSW da coleção `fixture` filtrando por tipo). |
| 2.07 | 2026-12-09 | T-217 concluída: termos do catálogo em destaque com tooltip no texto das habilidades e dos efeitos do frame (REQ-223). D-112. |
| 2.08 | 2026-12-09 | T-218 concluída: formulário da carta em coluna com a arte dentro dele, prévia ao vivo e fixa à direita, campos gerais do equipamento antes das listas e Encantamento por último, "?" com README e exemplo em Pico mínimo, Restrição de classe, Bloqueia escudo, rascunho e publicação (REQ-224). D-113. |
| 2.09 | 2026-12-09 | T-219 concluída: tabela de listas (`ListTable`) em Habilidades e Efeitos, com Ver/Editar/Remover (com confirmação), alça de reordenação e "?" de como importar (REQ-225). D-114. |
| 2.10 | 2026-12-09 | T-220 concluída: Materiais do refino e Slots do encantamento em tabela (`TableField`), com Ver/Editar/Remover e modais de Adicionar/Editar; frase de abertura do Refino e "?" em Nível máximo e Materiais (REQ-225). D-115. |
| 2.14 | 2026-12-09 | T-223 concluída: nomes em pt-BR dos campos no detalhe do toast e só a mensagem no campo do formulário (REQ-229). D-119. |
| 2.15 | 2026-12-09 | T-224 concluída: tela de criação dividida ao meio em todos os tipos de carta, com a prévia sempre visível e textos provisórios no que falta (REQ-230). D-120. |
| 2.20 | 2026-12-09 | T-228 concluída no frontend: `arrowSides` no schema, nas fixtures, na prévia e no editor (D-124); validação real após `implementado (BE)`. |
| 2.21 | 2026-12-10 | Revisão do autor aprovada, REQ-235 a REQ-242 e T-229 a T-237. T-229 concluída no frame compartilhado. |
| 2.22 | 2026-12-10 | T-235 concluída com MSW desligado e API real (health 1.89), incluindo recriação de imagem com origem nula. CONTRATO v1.90 e devlog 329. |
| 2.24 | 2026-12-10 | T-237 concluída com revisão visual em duas resoluções, arquivo das referências e roteiro da campanha com IA para a pausa do Momento 2 (devlog 331). |
| 2.25 | 2026-12-11 | Revisão complementar do Momento 2 aprovada: T-238 e REQ-243 para cartas, Editor e retorno ao topo. Contrato sem mudança. |
| 2.26 | 2026-12-11 | T-239 e REQ-244 aprovados pelo autor e concluídos. Popover, tooltips, vidro fosco e menu verificados com MSW. |
| 2.27 | 2026-12-14 | Planejada T-240: REQ-245 (layout e visões da carta de evento aleatório), REQ-246 (ícone de símbolos quaisquer), D-125. Contrato sem mudança. |
| 2.28 | 2026-12-14 | T-240 aprovada pelo autor e concluída. Carta do resultado com coluna lateral mais larga. |
| 2.29 | 2026-12-14 | REQ-245 aprovado pelo autor. Miniaturas de recompensas abrem as informações da carta no Editor. |
| 2.30 | 2026-12-15 | Proposta para aprovação: ícones de recurso nos efeitos dos desfechos e pela interface (REQ-247 a REQ-249, D-126, T-241 a T-244). |
| 2.31 | 2026-12-15 | Autor aprovou a v2.30. T-241 concluída: catálogo e `ResourceIcon` (REQ-249). D-127. |
| 2.32 | 2026-12-15 | T-242 concluída: ícones nos efeitos dos desfechos (REQ-247). D-128. |
| 2.33 | 2026-12-15 | T-243 concluída: ícones de recurso pela interface (REQ-248). D-129. |
| 2.34 | 2026-12-15 | T-244 concluída: textos dos tooltips de recurso aprovados pelo autor (REQ-249). D-130. |
| 2.35 | 2026-12-15 | Rodada e Limiar de fuga com destaque e tooltip (REQ-250, D-131, T-245), aprovados pelo autor. |
| 2.36 | 2026-12-15 | T-245 concluída: formas alternativas no catálogo de termos, `round` e `escapeThreshold`, e o limiar destacado na carta de evento (REQ-250, devlog 350). |
| 2.37 | 2026-12-15 | Proposta para aprovação: regras executáveis dos eventos em tabela com etapas (REQ-251, D-132, T-246). Contrato sem mudança. |
| 2.38 | 2026-12-15 | T-246 concluída: as cinco listas de regras dos eventos no `GuidedList`, com modal em etapas, resumo e importação (REQ-251, devlog 352). |
| 2.39 | 2026-12-15 | Proposta para aprovação: layout da carta de evento de combate (REQ-252, D-133, T-247, T-248). Contrato sem mudança. |
| 2.40 | 2026-12-15 | T-247 concluída: corpo da carta de combate no layout do evento, com bloco por inimigo, grade de modificadores em duas colunas e desfechos do evento aleatório (REQ-252, devlog 354). |
| 2.41 | 2026-12-15 | T-248 concluída: ícones de tipo, vida, comportamento e elemento no cabeçalho da carta de combate, com bases e tooltips; vida como "Vida 58" (REQ-252, devlog 355). |
| 2.42 | 2026-12-16 | Proposta para aprovação: carta de combate no painel e no relatório de combate (REQ-253, D-134, T-249). Contrato sem mudança. |
| 2.43 | 2026-12-16 | T-249 concluída: carta de combate no painel (sem desfechos) e no relatório (desfecho decidido) (REQ-253, devlog 357). |
| 2.44 | 2026-12-16 | Proposta para aprovação: carrossel de inimigos e ícone de Vigor na carta de combate (REQ-254, D-135, T-250); ícones de descarte e de seleção de atributo (REQ-247, D-136, T-251). Contrato sem mudança. |
| 2.45 | 2026-12-16 | T-250 concluída: carrossel de inimigos na carta de combate e ícone de Vigor alinhado na grade (REQ-254, devlog 359). |
| 2.46 | 2026-12-16 | T-251 concluída: ícones de descarte e de seleção de atributo nos efeitos dos desfechos (REQ-247, D-136, devlog 360). |
| 2.47 | 2026-12-16 | README B.26: todo nocaute encerra os buffs temporários e os desfechos do combate ficam opcionais (REQ-255, D-137, T-252); ícones compostos com selo sobreposto no canto da carta de combate (REQ-256, D-138, T-253). Contrato 1.92 (aditivo FEAT-13 / FEAT-20, proposto). |
| 2.48 | 2026-12-16 | T-253 concluída (REQ-256, D-138): glifo dos ícones de inimigo separado em principal e selo; encaixe quadrado, largura mínima do título e quebra da fileira. A diferença entre grade e prévia não é defeito: a grade usa o modo compacto, sem ícones (REQ-252). |
| 2.49 | 2026-12-16 | T-252 concluída: desfechos opcionais na carta de combate (REQ-255, D-137, devlog 363); relatório de combate passa a pedir a carta do `lastCombatResult` ao catálogo. |
| 2.50 | 2026-12-16 | REQ-257, D-139, T-254: ícones do inimigo na linha do nome (vida primeiro), margem inferior do corpo com rolagem, termos do glossário e ficha de habilidade no popover, e visual do popover. |
| 2.51 | 2026-12-16 | REQ-258, REQ-259, D-140, T-255, T-256: "vezes suas"/"vez sua" com destaque e tooltip; popover de informações com até 60rem e duas colunas (evento | inimigo, equipamento | habilidades). |
| 2.52 | 2026-12-16 | REQ-260, REQ-261, D-141, T-257, T-258: mais espaço e texto centralizado nos desfechos, "N do deck de recompensas" com termo, seta na perda de montaria, compra pelo ícone do baralho de atributos, Vigor maior nos efeitos, modificadores clareados e subtítulo do combate sem tooltip. |
| 2.53 | 2026-12-16 | T-259: estabilizar o e2e do carrossel de inimigos (REQ-254), instável antes da T-258 (devlog 371). |
| 2.54 | 2026-12-16 | REQ-262, D-142, T-260: Comportamento depois de Elemento no popover, destaque de "recompensas da zona" e "deck de atributos", borda do último desfecho, rótulos "Propriedade: valor", índice "#n" dos inimigos, efeito em texto centralizado e espaço de 1em. |
| 2.55 | 2026-12-16 | D-143: ícone do autor para o deck de recompensas e efeito em texto centralizado só quando está sozinho no bloco. |
| 2.56 | 2026-12-17 | REQ-263, D-144, T-261 a T-263: frase de classes, efeitos sem [Buff]/[Debuff] com números coloridos, descrição da habilidade de volta, materiais em miniatura, ícones de modificador sem quadro e tabelas do editor na largura toda. Refino segue só no principal. |
| 2.57 | 2026-12-17 | T-261 concluída. REQ-263 corrigido: "[Buff]/[Debuff]" é o `mark` do efeito (polaridade de zona não muda); só "classe/classes" tem destaque, os nomes das classes não são termos; atualiza também o REQ-243. |
| 2.58 | 2026-12-17 | T-262 concluída: materiais do refino com a miniatura das recompensas (`RewardCard`); o popover segue o das recompensas (no Editor). |
| 2.68 | 2026-12-17 | Correções de leitura da carta de equipamento: REQ-268, D-147, T-270 (prints do autor). Vulnerabilidade a elemento com regra (README AB3). Contrato sem mudança. |
| 2.69 | 2026-12-17 | Planejamento da FEAT-42 (Amplificar e efeitos que olham a mão, README B.28): REQ-269 a REQ-271, D-148, T-271 a T-276. CONTRATO v1.101 (`proposto`). |
| 2.70 | 2026-12-17 | FEAT-42: P-03 a P-06 aprovadas (D-148, T-271). CONTRATO v1.102 (`proposto`). |
| 2.71 | 2026-12-17 | T-271 concluída (devlog 393). Contrato e MSW da FEAT-42 conforme CONTRATO v1.105: `amplify` na habilidade, na opção e no pedido, `amplifiedUnits`, 3 motivos novos, `fixture.rune-axe` e o cenário `party-combat-amplify`. |
| 2.72 | 2026-12-17 | T-272 concluída (devlog 394). Amplificar na face e no popover (REQ-269); termo `amplify` (texto do tooltip proposto, a confirmar pelo autor, D-20). |
| 2.73 | 2026-12-17 | T-273 concluída (devlog 395). Uso de Amplificar em combate e no Preparar, registro e recusas (REQ-270). |
| 2.74 | 2026-12-17 | T-274 concluída (devlog 396). Amplificar na etapa "Números e custo" do editor, conforme ajuste aprovado do REQ-271 ao fluxo do REQ-231. |
| 2.75 | 2026-12-17 | T-275 concluída (devlog 397). FEAT-42 validada contra a API real. |
| 2.76 | 2026-12-17 | T-276 concluída (devlog 398). Revisão das faces em rascunho após aprovação da T-203. |
| 2.77 | 2026-12-17 | T-277, REQ-272 e D-149. Revisão da apresentação das cartas. |
| 2.78 | 2026-12-18 | REQ-272 e REQ-263: [Efeitos] em destaque sem tooltip, "[Refino] Até +{N}" numa linha e "Materiais por tentativa" como nota no canto inferior direito. T-278. |
| 2.79 | 2026-12-18 | D-150: REQ-269 e REQ-272 com o Amplificar no mesmo parágrafo do texto da habilidade e o termo "amplificar" em minúscula. T-279. |
| 2.80 | 2026-12-18 | T-279 concluída (devlog 403). Amplificar no parágrafo da habilidade, na face e no popover. |
| 2.81 | 2026-12-18 | T-278 concluída (devlog 404). Teste do refino sem materiais e e2e na prévia da carta. |
| 2.82 | 2026-12-19 | D-151, REQ-268 e T-280 concluída (devlog 406): "desvantagem elemental" com destaque e tooltip. Contrato sem mudança. |
| 2.83 | 2026-12-19 | FEAT-43 planejada (README B.29): REQ-273 a REQ-278, D-152, T-281 a T-287. Contrato v1.107 `proposto (FE)`. |
| 2.84 | 2026-12-19 | FEAT-43 com contrato v1.109 `acordado`: REQ-275 estendido a montaria, etapa de missão e chefe final, e cartas afetadas na importação com substituição; T-288 nova; T-285 e T-287 ajustadas. |
| 2.85 | 2026-12-19 | T-285 concluída (devlog 412). Equipamento, inimigo de evento de combate e encantamento do ferreiro escolhem habilidades por referência. Os e2e de criação de habilidade passam a usar a página (REQ-274). Lacuna: `whileAbilityActive` sem carta de origem numa habilidade global. Contrato sem mudança. |
| 2.86 | 2026-12-20 | Fecha a lacuna da v2.85: REQ-279, D-153 (`whileAbilityActive` com `cardId: null` = a carta que usou a habilidade) e T-289. Contrato precisa de um aditivo na FEAT-43. |
| 2.87 | 2026-12-21 | D-154 e T-290 concluída (devlog 422): montaria com fundo próprio sob a arte e a mesma animação do item; REQ-242 e REQ-167 estendidos. Sem mudança de contrato. |
| 2.88 | 2026-12-21 | REQ-280, D-155 e T-291 concluída (devlog 424): no popover do evento de combate, tipo com rótulo, Vigor logo após a Vida e comportamento com destaque e tooltip. Sem mudança de contrato. |
| 2.89 | 2026-12-21 | "Seus jogos" em tabela paginada, ordenável e com filtros na URL: REQ-281 a REQ-283, D-156, T-292 a T-296; REQ-14 e REQ-46 alterados; 3.4 e 3.5. Aditivo FEAT-05 proposto no CONTRATO v1.117. |
| 2.90 | 2026-12-21 | T-292 concluída (devlog 426). CONTRATO v1.118 `acordado`; `GET /parties` do MSW devolve `PartyPage` por consulta exata (`""` e `?pageSize=50`; outra consulta → 400 `PARTY_QUERY_INVALID`, a ampliar nas T-293 a T-295). |
| 2.91 | 2026-12-21 | T-293 concluída (devlog 427): tabela "Seus jogos" com ordenação, paginação e "Por página"; ordem e página na URL (REQ-281, REQ-283); detalhes em D-156. Sem mudança de contrato. O MSW ganha as consultas `?sort`, `?order`, `?pageSize=25` e `?page=2`/`?page=3`. |
| 2.92 | 2026-12-21 | T-294 concluída (devlog 428): filtros "Grupo", "Personagem", "Situação", "Salvo de" e "Salvo até" e "Limpar filtros", com a URL (REQ-282, REQ-283); "Nenhum jogo encontrado." com filtro ativo; detalhes em D-156. Sem mudança de contrato. |
| 2.93 | 2026-12-21 | T-295 concluída (devlog 429): o "Continuar" da tabela guarda a query no `state` da navegação; "Encerrar sessão", "Voltar ao início" e o "Continuar" do save congelado voltam a `/` com ela (REQ-283); detalhes em D-156. Sem mudança de contrato. |
| 2.94 | 2026-12-21 | T-296 concluída (devlog 430): aditivo FEAT-05 de saves paginados validado contra a API real (CONTRATO v1.120). |
| 2.95 | 2026-12-21 | Correções do Novo jogo: REQ-284 a REQ-286, D-157, T-297 a T-302. Aditivo FEAT-39 (`strengths`, `weaknesses`) a propor no contrato. |
| 2.96 | 2026-12-21 | T-298 concluída (devlog 432): `strengths` e `weaknesses` no esquema da classe (padrão `[]`, sem conferir os limites, que são do backend), opcionais no `ClassInput` e nas fixtures do MSW (CONTRATO v1.122). |
| 2.97 | 2026-12-21 | T-297 concluída (devlog 433): zoom do fundo em CSS (30 s, parado com movimento reduzido), entrada da etapa com `useSpring` (220 ms, sentido da navegação) e modal do avatar em duas seções (REQ-284). Prints movidos para `docs/visual-references/correcoes-2026-12-21/`. |
| 2.98 | 2026-12-21 | T-299 concluída (devlog 434). Apresentação da classe e arte dos atributos (REQ-285). |
| 2.99 | 2026-12-21 | T-300 concluída (devlog 435). Pontos fortes e fracos no Editor de classes (REQ-285). |
| 2.105 | 2026-12-21 | Nome embaixo dos ícones da especialização e conteúdo padrão das 12 classes e 48 especializações vindo do backend (REQ-289, D-160, T-307, T-308; CONTRATO v1.125, CONTEUDO-CLASSES v1.0). |
| 2.106 | 2026-12-21 | T-307 concluída: nome do atributo embaixo dos ícones "Reforça" e "Adiciona" (REQ-289, 1º critério). |
| 2.107 | 2026-12-21 | T-308 concluída: conteúdo padrão das 12 classes validado contra o backend real (REQ-289, 2º e 3º critérios; CONTRATO v1.128). |
| 2.108 | 2026-12-21 | Especializações só com ícones, sem "Reforça:"/"Adiciona:", e "?" de ajuda no título "Especializações" (REQ-290, D-161, T-309). |
| 2.109 | 2026-12-21 | T-309 concluída: uma linha só de ícones por especialização e "?" em "Especializações" (REQ-290). |
| 2.110 | 2026-12-21 | Classes em ordem alfabética, divisores e proporção dos ícones (REQ-291); tipografia por classe e cabeçalho na Build (REQ-292); grafo maior, química, anel da trava, "Como montar" e Esquiva (REQ-293). D-162, T-310 a T-312. |
| 2.111 | 2026-12-21 | T-310 concluída (devlog 444): classes em ordem alfabética, divisor entre especializações e ícones de atributo sem esticar (REQ-291). |
| 2.112 | 2026-12-21 | T-311 concluída (devlog 445): fonte por classe e variação por especialização, cabeçalho da classe na Build (REQ-292). |
| 2.113 | 2026-12-21 | T-312 concluída (devlog 446): grafo maior com builds salvas à esquerda, química, anel da trava, "Como montar" e Esquiva centrada (REQ-293). |
| 2.114 | 2026-12-21 | Mapa legível e destaque de interação (D-163): peças fixas maiores com a arte inteira e o título sem corte (REQ-294), "onde estou" com moldura, selo e câmera centrada (REQ-295), destaque e mini menu nas cartas com ação (REQ-296) e, a acordar no contrato, nas cartas da mão (REQ-297). T-313 a T-315. |
| 2.115 | 2026-12-21 | T-313 concluída (devlog 447): peças fixas de 9rem com a arte inteira e título em faixa (REQ-294); moldura pulsante, selo "Você está aqui", ficha maior e câmera centrada ao abrir e quando a vez chega ao host (REQ-295). |
| 2.116 | 2026-12-22 | T-314 concluída (devlog 448): contorno ", tem ação" e mini menu nas zonas, no equipamento em uso, no inventário e no título da montaria (REQ-296, critério de onde fica a carta). |
| 2.121 | 2026-12-22 | T-318 concluída (devlog 454): o desfecho do evento fica no palco até “Voltar ao mapa” e sai da lateral do mapa. REQ-299 ganha os critérios do registro antigo, que não reabre ao recarregar, e do botão sempre à vista. |
| 2.122 | 2026-12-22 | T-319 concluída (devlog 455): o mapa ocupa o palco sem painel aberto e o arrasto não seleciona texto nem imagens (REQ-298). Na exploração o HUD ocupa a largura da janela, para o palco não mudar de largura ao abrir um painel; a grade de zonas tem a largura do próprio conteúdo, para a perspectiva não variar com a do mapa. |
| 2.123 | 2026-12-22 | T-320 concluída (devlog 456): mão com título e arte visíveis em repouso e ampliação contínua (REQ-300, D-165). O painel do encontro e o do desfecho passam a descontar a própria margem, que ficava cortada atrás da mão. |
| 2.120 | 2026-12-22 | T-317 concluída sem mudança de código (devlog 453): o jogo usa a coleção `base`, que só tinha arte em 1 de 22 zonas. As outras 21 receberam arte pelo editor, por decisão do autor (REQ-294). |
| 2.119 | 2026-12-22 | T-316 concluída sem mudança de código (devlog 452): o saldo de 1 PA veio da configuração do laboratório, gravada por um preparador de testes do backend. O HUD mostra o valor recebido (REQ-36). |
| 2.118 | 2026-12-22 | Revisão da partida aprovada pelo autor (D-164, devlog 451). T-316 a T-321, REQ-298 a REQ-301 e alinhamento dos REQ-141, REQ-143 e REQ-210. |
| 2.117 | 2026-12-22 | T-315 concluída (devlog 449): `ActivatableEffect.source` aceita `hand` (CONTRATO v1.130); a carta da mão com efeito ativável tem o contorno ", tem ação" e o mini menu "Ativar efeito {n}" (REQ-297, critério de onde fica a carta). |
| 2.104 | 2026-12-21 | T-306 validada com backend real (devlog 439): modal e classe sem textos conferidos; corrigido o "?" de "Atributos principais", que `.campaign button` escondia. |
| 2.103 | 2026-12-21 | T-306 concluída (devlog 439). Classe enxuta no Novo jogo e modal do avatar com 4 colunas (REQ-288). |
| 2.102 | 2026-12-21 | Classe enxuta no Novo jogo e modal do avatar mais largo (REQ-288, D-159, T-306). |
| 2.101 | 2026-12-21 | T-303 e T-304 concluídas com as evidências das T-214 e T-215 do backend e da T-305 (REQ-287, devlog 438). |
| 2.100 | 2026-12-21 | Planejamento da galeria padrão e investigação do upload em /novo (REQ-287, D-158, T-303 a T-305, devlog 438). |
| 2.67 | 2026-12-17 | T-269 concluída (devlog 390). Termos `elementResistance` e `elementImmunity` com tooltips aprovados pelo autor: "O dano desse elemento recebido é reduzido pela metade." e "Nenhum dano desse elemento é recebido.". |
| 2.66 | 2026-12-17 | Termos de resistência e imunidade a elemento: REQ-267, D-146, T-269. Formas com "a", "ao" e "à" (aprovadas pelo autor). Vulnerabilidade a elemento adiada até haver regra no README. Contrato sem mudança. |
| 2.65 | 2026-12-17 | T-268 concluída. FEAT-41 validada contra a API real (CONTRATO v1.100, devlog 388). MSW alinhado ao contrato: `modifierIndex` ausente → `required`. |
| 2.64 | 2026-12-17 | T-267 concluída. Resultado e recusas de Realinhar (REQ-266, devlog 387). "Ignorada" no `skipped` de Realinhar vale como texto "{descrição}: Ignorada (a operação anterior falhou), 0 de ouro.". |
| 2.63 | 2026-12-17 | T-266 concluída. Escolha e lote do ferreiro (REQ-265, devlog 386). |
| 2.62 | 2026-12-17 | T-265 concluída. Laboratório e principal por cópia (REQ-264, devlog 385). |
| 2.61 | 2026-12-17 | T-264 concluída após aprovação da v2.60. Contrato e MSW de Realinhar (D-145, devlog 384). |
| 2.60 | 2026-12-17 | Planejamento da FEAT-41 conforme CONTRATO v1.97 e README B.27. REQ-264 a REQ-266, D-145 e T-264 a T-268. |
| 2.59 | 2026-12-17 | T-263 concluída: na coluna lateral do equipamento o ícone de modificador perde quadro e véu e o glifo vai de 50% a 75% da caixa (1,5×), com o filtro do REQ-260; "Materiais" e "Slots" na largura toda (o REQ-263 substitui, para essas duas tabelas, o "sem esticar" do REQ-232). |
| 2.23 | 2026-12-10 | T-236 concluída com fundos por categoria e ajuda dos campos de mercado no Editor (REQ-242, devlog 330). |
| 2.19 | 2026-12-09 | T-228: lado do contrato feito (CONTRATO v1.83, `ZoneCard.arrowSides`, `proposto (FE)`); tarefa segue aberta até o retorno do backend. |
| 2.18 | 2026-12-09 | T-227 concluída: id da coleção em `<code>` no seletor, no painel e no cabeçalho, com "Copiar id" (REQ-234). D-123. |
| 2.17 | 2026-12-09 | T-226 concluída: etapas e recompensas da Missão de Zona em tabela com modal, "?" e textos do tipo e dos campos; modal dentro de `<dialog>` nativo; auditoria dos "?" registrada (REQ-233). D-122. |
| 2.16 | 2026-12-09 | T-225 concluída: modal de habilidade em quatro etapas com custo da habilidade e textos das opções, tabelas compactas e "Ver" de leitura (REQ-231, REQ-232). D-121. |
| 2.13 | 2026-12-09 | T-222 concluída: "?" com a imagem em todo o Editor, letreiro com fonte única, texto da carta do topo com rolagem, mesa sem título e arte padrão do atributo sem arte (REQ-228). D-118. |
| 2.12 | 2026-12-09 | Segunda revisão do autor de 2026-12-09 (pasta FIXES): REQ-228 a REQ-234, D-117, T-222 a T-228. |
| 2.11 | 2026-12-09 | T-221 concluída: rota `/regras` com a Parte I do README, sumário e âncoras; "Regras" na tela inicial e no Menu; citações do README nos "?" viram popover com links que abrem o modal na seção (REQ-226). Lib `marked` instalada. Pasta `FIXES/` apagada. D-116. |
| 1.97 | 2026-12-08 | T-208 concluída: arte remota (`RemoteImage`) com `loading="lazy"` e `decoding="async"`; moldura da carta com `content-visibility: auto` e proporção fixa, então carta fora da tela não é renderizada (REQ-217, parte sem contrato). D-104. |
| 1.88 | 2026-12-07 | T-199 concluída: habilidade e efeito no `StepperModal` (REQ-201), "?" nos campos, descrição de 12rem sem alça. D-95. |
| 1.62 | 2026-12-02 | T-159 concluída: mesa de cartas (REQ-166, D-81) com as cartas do catálogo em miniatura, grade inicial, arrasto, pan, zoom (Ctrl + roda e botões), teclado e arranjo por coleção em `localStorage`; detalhes fixados no próprio REQ. Abrir a carta passa a ser duplo clique ou Enter (testes do REQ-20 a REQ-32 alinhados). Contrato sem mudança. |
| 2.124 | 2026-12-22 | T-321: auditoria dos dados e decisões das etapas (D-166, REQ-301). Aditivo FEAT-19 proposto no CONTRATO v1.133; tarefa aguarda o backend. |
| 2.125 | 2026-12-22 | Aditivo FEAT-19 "Objetivos da coleção" `acordado` pelo backend (CONTRATO v1.134, ROADMAP v1.97). T-321 liberada com MSW. O histórico de saves antigos pode ter lacunas (REQ-301). |
| 2.126 | 2026-12-22 | T-321 implementada com MSW (D-167): popover "Objetivos" no lugar do modal "Objetivo" e da seção "Conclusão da dimensão" (REQ-92, REQ-143 e REQ-301 alinhados). Falta validar contra o backend real. |
| 2.127 | 2026-12-22 | T-321 (REQ-301) validada contra o backend real, com persistência: 8 dos 9 cenários do contrato v1.135. Falta "Com chefe", que exige dimensão com `finalBoss`. Nenhum REQ mudou. |
| 2.128 | 2026-12-22 | T-321 (REQ-301): "Com chefe" validado contra o backend real; 9 de 9 cenários. Aditivo FEAT-19 `validado` (CONTRATO v1.136, ROADMAP v1.101). Nenhum REQ mudou. |
| 2.129 | 2026-12-22 | REQ-139: o popover da zona fecha e a marcação some quando a partida muda de dimensão. T-322 criada para o alinhamento. Contrato sem mudança (v1.136). |
| 2.130 | 2026-12-22 | T-322 implementada (REQ-139), só no frontend, com MSW. Nenhum REQ mudou. |
| 2.131 | 2026-12-23 | T-323 criada: alinhar o e2e do teclado (REQ-115, REQ-116) à ordem alfabética das classes (REQ-291). Nenhum REQ mudou. |
| 2.132 | 2026-12-23 | T-323 implementada: só o e2e do teclado mudou. Nenhum REQ mudou. |
| 2.133 | 2026-12-23 | FEAT-45: REQ-106 ganha o campo da tolerância, REQ-161 cita o campo, D-168, T-324 e T-325 criadas (CONTRATO v1.139). |
| 2.134 | 2026-12-23 | T-324 implementada com MSW (REQ-106, D-168). Falta a T-325, contra a API real. |
| 2.135 | 2026-12-23 | T-325 (REQ-106): quatro cenários da FEAT-45 validados contra o backend real, sem divergência (CONTRATO v1.140, ROADMAP v1.105). Nenhum REQ mudou. |
| 2.136 | 2026-12-23 | FEAT-46: REQ-60 ganha as listas de alvo e os critérios `area` e `finisher`; REQ-161 e REQ-162 citam o quadro novo; D-169, T-326 e T-327 criadas (CONTRATO v1.143). |
| 2.137 | 2026-12-23 | T-326 implementada com MSW (REQ-60, D-169). Falta a T-327, contra a API real. |
| 2.138 | 2026-12-23 | T-327 (REQ-60): oito cenários da FEAT-46 validados contra o backend real, sem divergência (CONTRATO v1.144, ROADMAP v1.110). Nenhum REQ mudou. |
| 2.139 | 2026-12-23 | FEAT-47: REQ-302 e REQ-303, D-170, T-328 e T-329 criadas (CONTRATO v1.147). |
| 2.140 | 2026-12-23 | T-328 implementada com MSW (REQ-302 e REQ-303). Validação real pendente na T-329. |
| 2.141 | 2026-12-23 | T-329 concluída. FEAT-47 validada sem MSW nos oito cenários (devlog 471). |
| 2.142 | 2026-12-23 | Revisão da partida pela pasta FIXES: REQ-304 a REQ-312, D-171 e T-330 a T-339 criadas (devlog 472). Conclusão da Costa Velha e arte da dimensão no fundo ficam fora, por decisão do autor. Contrato sem mudança até a T-337. |
| 2.143 | 2026-12-23 | T-330 concluída (REQ-304 e REQ-305): lateral só com equipamentos e apoio, decisões obrigatórias e resultado do combate no palco, cabeçalho maior. Critérios acrescentados sobre transições, recarga com chefe vencido e combate de ajudante na mesma resposta (devlog 473). |
| 2.144 | 2026-12-23 | T-331 concluída (REQ-306): detalhe só com a carta na moldura, na maior escala da janela, com "Fechar" e informações fora dela; ícone do atributo básico uma vez só na partida. Critérios acrescentados sobre a carta do encontro, a ordem de fechamento e os efeitos de atributo (devlog 474). |
| 2.145 | 2026-12-24 | T-332 concluída (REQ-307, D-172): popover horizontal com a arte da zona, "?" em cada ação e setas do autor nas bordas das peças. Alinha REQ-34, REQ-139 e REQ-150. Critérios acrescentados sobre a ajuda, a arte que abre o detalhe e o selo que não esconde setas (devlog 475). |
| 2.146 | 2026-12-24 | T-333 concluída (REQ-308): cartas da mão mais espaçadas, ampliação e retorno graduais, leque inteiro na janela em mãos grandes. Critério acrescentado sobre passar de uma carta à vizinha e sobre a carta com foco (devlog 476). |
| 2.147 | 2026-12-24 | T-334 concluída (REQ-309): inventário do host em grade, sem a lista de equipamentos; "Guardar {nome}" no menu do equipamento em uso; modais em três larguras. Alinha REQ-45. Critérios acrescentados sobre o menu sem destaque e o estado no tooltip (devlog 477). |
| 2.148 | 2026-12-24 | T-335 concluída (REQ-310, D-173): "Pasta TCG" do host como pasta aberta, um bolso por cópia, divisórias com paginação, canto que dobra e Levar/Trazer na carta escolhida. Alinha REQ-40 e REQ-84. Contrato sem mudança (devlog 478). |
| 2.149 | 2026-12-24 | T-336 concluída (REQ-311, D-174): carta revelada no palco com convite, elenco ou desempate ao lado; no combate, carta à esquerda e, à direita, turno, ordem, aliados e inimigos com barra de vida e ações. Alinha REQ-253. Usa o `card` do aditivo T-336 da FEAT-22 (devlog 480). |
| 2.150 | 2026-12-24 | T-337 concluída (REQ-312, D-175): README B.31 e aditivo "Um inimigo por bloco" no contrato (v1.153, `proposto (FE)`). A T-338 espera o aceite do backend (devlog 481). |
| 2.151 | 2026-12-24 | Aditivo "Um inimigo por bloco" acordado com o backend (CONTRATO v1.155, README B.31 AE2). T-338 liberada, com o cuidado sobre respostas antigas e o save do cenário 6 (devlog 482). |
| 2.152 | 2026-12-24 | T-338, lado do cliente (REQ-312, D-176): saem `count` e `copyIndex`, "#n" no combate, "Duplicar inimigo" no Editor e palco compacto em monitor baixo. A tarefa segue aberta até os oito cenários passarem na API real (devlog 483). |
| 2.153 | 2026-12-24 | T-338 concluída (REQ-312): os oito cenários do aditivo "Um inimigo por bloco" passaram na API real, sem MSW (CONTRATO v1.157, devlog 483). |
| 2.154 | 2026-12-24 | T-339 concluída: pontos da pasta FIXES conferidos com MSW em 1280×720 e 2560×1440 e pasta apagada (D-171; devlog 484). Fecha a revisão da partida. |
| 2.155 | 2026-12-24 | T-340, REQ-313. Prévia estável e tabelas de decks aprovadas pelo autor. |
| 2.156 | 2026-12-26 | T-340 concluída (REQ-313). Prévia estável e tabelas de recompensas e eventos (devlog 485). |
| 2.157 | 2026-12-26 | Modo de jogo, tela da campanha, tempo da partida e overlay de início da vez: REQ-314 a REQ-320, D-177 e T-341 a T-347 criadas. Alinha REQ-14, REQ-15, REQ-95 e REQ-283. README B.32, CONTRATO v1.158 (FEAT-48 `proposto (FE)`) e ROADMAP v1.125 (devlog 486). |
| 2.158 | 2026-12-26 | T-342 concluída (REQ-320): overlay de início da vez; detalhes em D-178 (devlog 487). Sem mudança de contrato. |
| 2.159 | 2026-12-26 | T-341 concluída: FEAT-48 `acordado` (CONTRATO v1.159, ROADMAP v1.126), sem mudança de formato. T-343 a T-346 liberadas com MSW. REQ-318: o aviso `active` só sai depois da resposta da abertura da sessão (devlog 488). |
| 2.160 | 2026-12-26 | T-343 concluída: cliente e fixtures da FEAT-48 (`useCatalogDimensions`, `sendPlayTime`, `acknowledgeDimensionCompletion` e campos novos do save e da conclusão); detalhes em D-179 (devlog 489). Sem mudança de contrato. |
| 2.161 | 2026-12-26 | T-344 concluída: tela "Modo de jogo" em `/jogar` e "Jogar" na inicial (REQ-314, REQ-315); detalhes em D-180 (devlog 490). Sem mudança de contrato. |
| 2.162 | 2026-12-26 | T-345 concluída: tela "Campanha" em `/jogar/campanha` com a tabela de dez colunas, "Voltar" do `/novo` e volta à tela de origem (REQ-316, REQ-317); detalhes em D-181 (devlog 491). Sem mudança de contrato. |
| 2.163 | 2026-12-27 | T-346 concluída: avisos de tempo na tela da partida e tempo no painel de conclusão (REQ-318, REQ-319); detalhes em D-182 (devlog 492). Lado FE da FEAT-48 pronto com MSW (ROADMAP v1.127). Sem mudança de contrato. |
| 2.164 | 2026-12-27 | T-347 em andamento: cenários 1 (duas dimensões publicadas) a 10 e 12 da FEAT-48 aprovados na API real; faltam o 11 e a parte do 1 com a sucessora em rascunho. `playTimeSeconds` da conclusão passa a ser obrigatório (D-179 item 2). CONTRATO v1.160, sem mudança de formato (devlog 493). |
| 2.165 | 2026-12-27 | T-347 concluída: os doze cenários da FEAT-48 passaram na API real (CONTRATO v1.161 `validado`, ROADMAP v1.129; devlog 493). Sem mudança de comportamento. |
| 2.166 | 2026-12-27 | Revisão solo aprovada, REQ-321 a 329, D-180, T-348 a 356. FEAT-49 proposta. T-348 implementada com MSW (devlog 494). |
| 2.167 | 2026-12-27 | FEAT-49 acordada (CONTRATO v1.163, ROADMAP v1.131). T-350 liberada com MSW. Exemplo inválido do REQ-283 atualizado (devlog 495). |
| 2.168 | 2026-12-27 | T-349 concluída com MSW. Modo de jogo e Novo jogo compartilham fundo e zoom (REQ-322, devlog 496). |
| 2.169 | 2026-12-27 | REQ-02, D-18 e T-05 revisados com as fontes fornecidas pelo autor (devlog 497). |
| 2.170 | 2026-12-27 | T-350 concluída e validada na API real após T-245 (REQ-323, devlog 498). |
| 2.171 | 2026-12-27 | T-351 concluída com MSW. Classe sem rolagem desde 1280×720 (REQ-324, devlog 499). |
| 2.172 | 2026-12-27 | T-352 concluída com MSW. Ampliação imediata ao percorrer a mão em leque (REQ-325, devlog 500). |
| 2.173 | 2026-12-27 | T-354 concluída com MSW. Setas entre zonas e elevação da madeira (REQ-327, devlog 502). |
| 2.174 | 2026-12-27 | T-356 concluída com MSW. Ativação e pagamento (REQ-329, devlog 504). |
| 2.175 | 2026-12-28 | Revisão solo encerrada: avatar do REQ-328 validado na API real após correção no backend. D-180 ajustada e pasta `FIXES/` apagada (devlog 513). |
| 2.176 | 2026-12-28 | Revisão do autor de 28/12 planejada: REQ-330 a REQ-345, D-183, T-357 a T-366. FEAT-50 proposta (CONTRATO v1.166, README B.33). |
| 2.177 | 2026-12-28 | T-357 a T-363 e T-366 concluídas (devlog 514 a 521). T-364 e T-365 esperam o acordo da FEAT-50. |
| 2.178 | 2026-12-28 | FEAT-50 `acordado` (CONTRATO v1.168): T-364 liberada com MSW. Requisitos sem mudança. |
| 2.179 | 2026-12-28 | T-364 concluída com MSW: D-184. Requisitos sem mudança. Falta a T-365 (API real). |
| 2.180 | 2026-12-28 | T-367 criada: sete e2e antigos que falham desde antes da T-364. Requisitos sem mudança. |
| 2.181 | 2026-12-28 | T-367 concluída: seis testes atualizados e a barra do Editor quebra de linha abaixo de 1024 px (devlog 525). Requisitos sem mudança. |
| 2.182 | 2026-12-28 | T-368 criada: e2e instável do REQ-193. Requisitos sem mudança. |
| 2.183 | 2026-12-28 | T-368 concluída: o e2e do REQ-193 fecha o aviso do primeiro salvamento antes do segundo (devlog 526). Requisitos sem mudança. |
| 2.184 | 2026-12-28 | T-365 concluída: FEAT-50 validada na API real (devlog 527). Requisitos sem mudança. |
| 2.185 | 2026-12-28 | Textos crus da fuga e dos erros do Editor planejados: REQ-346, REQ-347, D-185, T-369 e T-370 (devlog 527). |
| 2.186 | 2026-12-28 | T-369 concluída: motivo da fuga indisponível em pt-BR na arena (devlog 528). Requisitos sem mudança. |
| 2.187 | 2026-12-28 | T-370 concluída: nome em pt-BR para todo campo do Editor, com teste que percorre os esquemas (devlog 529). Requisitos sem mudança. |
| 2.188 | 2026-12-28 | T-371 criada: e2e instáveis do REQ-306, do REQ-338 e do REQ-138. Requisitos sem mudança. |
| 2.189 | 2026-12-28 | T-371 concluída: e2e do REQ-306, do REQ-338 e do REQ-138 estáveis, com correção só nos testes (devlog 530). Requisitos sem mudança. |
| 2.190 | 2026-12-28 | T-372 criada: investigar o e2e instável do REQ-304. Requisitos sem mudança. |
| 2.191 | 2026-12-28 | T-372 concluída: o e2e do REQ-304 media com "Carregando a partida…" ainda na lateral; correção só no teste (devlog 531). Requisitos sem mudança. |
| 2.192 | 2026-12-28 | Segunda revisão do autor de 28/12 planejada (D-186): REQ-348 a REQ-363, T-373 a T-384. README B.34, CONTRATO v1.172. |
| 2.193 | 2026-12-28 | T-373 a T-379 concluídas com MSW (devlog 533). REQ-348 (tempo dos avisos com detalhes, troca pelo da ação nova), REQ-350 (mão fora de cena, recompensa ao lado) e REQ-358 (dica não cobre o contador) detalhados. |
| 2.194 | 2026-12-28 | FEAT-51 a FEAT-54 `acordado` (CONTRATO v1.173): T-381 e T-382 liberadas com MSW. T-380 concluída com MSW (REQ-360, devlog 534). |
| 2.195 | 2026-12-28 | T-381 concluída com MSW (devlog 535). REQ-361 detalhado: "Voltar", troca de cartas, prévia recusada, apresentação do Reforço e valores no laboratório. |
| 2.196 | 2026-12-29 | T-382 concluída com MSW (devlog 536). REQ-362 detalhado: lugar da Técnica na etapa Classe, escolha no pedido, avatar do host abre o resumo e a ficha dele fica na lista do grupo, uso e recusa, valores no laboratório. |
| 2.197 | 2026-12-29 | FEAT-52 validada na API real, parte da T-384 (devlog 538). Requisitos sem mudança. |
| 2.198 | 2026-12-29 | T-383 concluída (devlog 539): D-187. REQ-363 detalhado: lugar da vitrine, demonstrações e o que o teste confere. |
| 2.199 | 2026-12-29 | FEAT-51 validada na API real, parte da T-384 (devlog 540). Requisitos sem mudança. |
| 2.200 | 2026-12-29 | FEAT-53 validada na API real, parte da T-384 (devlog 541). Requisitos sem mudança. |
| 2.201 | 2026-12-29 | T-384 concluída (devlog 542): textos de ajuda de Recuperar, Dica, Reforço, Vigor e deck de atributos de acordo com o README B.34. REQ-262 e REQ-345 alinhados. |
| 2.202 | 2026-12-29 | T-385 criada e concluída (devlog 544): recusa `paymentRestricted` reconhecida, com a mensagem do backend na tela. REQ-195 ganhou o critério da recusa. |
| 2.203 | 2026-12-29 | Revisão de voz registrada para execução em lote (T-386 a T-388). Requisitos vigentes e contrato preservados. |
| 2.204 | 2026-12-29 | T-389 aberta após investigação dos avisos da partida (devlog 547). REQ-348 vigente preservado. |
| 2.205 | 2026-12-29 | T-390 aberta para manter o painel de equipamentos estável entre telas, em conjunto com a faixa da T-388 (devlog 548). |
| 2.206 | 2026-12-29 | T-391 aberta para planejar a dissolução das cartas na resolução de eventos (devlog 549). |
| 2.207 | 2026-12-29 | T-392 aberta e T-388 e T-390 revistas para o mapa com duas laterais, visibilidade independente nas demais telas e dimensões comuns (devlog 550). |
| 2.208 | 2026-12-29 | T-393 aberta para distinguir o participante da vez dos dados locais e avaliar um cabeçalho mais compacto (devlog 551). |
| 2.209 | 2026-12-29 | T-394 aberta para consulta do descarte em carrossel e fundo compartilhado dos modais grandes centralizados (devlog 552). |
| 2.210 | 2026-12-29 | T-395 a T-397 abertas para a etapa Build do Novo jogo: quadro do atributo, atributos em linha horizontal e pilha visual do deck (devlog 554). |
| 2.211 | 2026-12-29 | T-398 aberta para avisos da partida mais curtos e com flutuação suave. T-389 deixa de fixar os prazos e as animações atuais (devlog 555). |
| 2.212 | 2026-12-29 | T-393 revista com o tambor de quem joga, o nome do grupo acima dele e a saída da lista de membros. T-399 aberta para a ficha do ajudante de IA (devlog 556). |
| 2.213 | 2026-12-29 | T-400 aberta para abrir o resumo do jogador pela moeda dele no mapa (devlog 557). |
| 2.214 | 2026-12-29 | T-401 aberta para indicar melhor a zona atual e os destinos no mapa (devlog 558). |
| 2.215 | 2026-12-29 | T-402 aberta para o visual, a ordem e a animação do painel de Objetivos. REQ-326 revisto: sai a fonte monoespaçada (devlog 559). |
| 2.216 | 2026-12-29 | T-403 aberta para o mapa como tapete da mesa, com mão, inventário e controles por cima. T-388, T-392 e T-393 revistas para acompanhar (devlog 560). |
| 2.217 | 2026-12-29 | T-404 aberta para assistir à vez dos outros pelo mapa e T-405 para os avisos de mercado, ferreiro e recuperação, bloqueada pelo backend. README 11.4 revisto (B.35, devlog 561). |
| 2.218 | 2026-12-29 | T-406 aberta para reorganizar a tela de evento aleatório, com faixa de fases, área de pagamento e aviso de fuga, e T-407 para consultar as cartas listadas nos desfechos. D-188, com exceção à D-21 (devlog 562). |
| 2.219 | 2026-12-29 | T-408 aberta para a barra da classe, sempre visível acima da mão no mapa e no evento. T-386 revista: fica com o combate e o limite por classe. D-189 (devlog 563). |
| 2.220 | 2026-12-29 | Combate: T-409 aberta para a recusa do Reforço, T-410 para escolhê-lo com as cartas da mão, T-411 para o brilho de quem está na vez e T-412 para inimigos que o impedem, bloqueada pelo backend. D-190 (devlog 564). |
| 2.221 | 2026-12-29 | T-387 revista com o arranjo novo da etapa Classe e mais espaço no Novo jogo. T-413 aberta para textos diretos e travas das classes e especializações, dependente do backend. D-191 (devlog 565). |
| 2.222 | 2026-12-29 | Item 22 da revisão de voz. T-414 a T-418 abertas para leque, foco, arrasto, recomposição e reordenação local da mão. D-192 (devlog 566). |
| 2.223 | 2026-12-29 | Item 23 da revisão de voz. T-419 aberta para melhorar a leitura e as transições do aviso de troca de vez. D-193 (devlog 567). |
| 2.224 | 2026-12-29 | Item 24 incorporado à T-393. Indicadores de pontos restantes e rodada no cabeçalho, com ajuda contextual. D-194 (devlog 568). |
| 2.225 | 2026-12-29 | Item 25. T-420 a T-425 abertas para o fluxo inicial e a estabilidade das tabelas. D-195 (devlog 569). |
| 2.226 | 2026-12-29 | Item 26. T-426 aberta para rotação do fundo no detalhe de materiais em partida. D-196 (devlog 570). |
| 2.227 | 2026-12-29 | Item 27. T-406 complementada para o painel direito do resultado, com o escopo da T-407 preservado. D-197 (devlog 571). |
| 2.228 | 2026-12-29 | Item 28. FEAT-55 planejada para o futuro: REQ-364 a REQ-368 e T-427 a T-432 para modelos 3D pontuais no editor. README B.36, D-198 (devlog 572). |
| 2.229 | 2026-12-29 | REQ-227 revisto: animação só quando a tarefa pede. D-199 (devlog 574). |
| 2.230 | 2026-12-29 | REQ-361: a recusa da prévia e do ataque mostra o motivo específico. T-409 com o lado do frontend pronto, à espera da correção do backend (devlog 578). |
| 2.231 | 2026-12-29 | T-409 validada na API real, com ajudantes de IA e três classes, depois da correção do backend (devlog 578). |
| 2.232 | 2026-12-29 | REQ-339: brilho suave só na vez do jogador, no número e no avatar. T-411 (devlog 579). |
| 2.233 | 2026-12-29 | REQ-361 e REQ-340: Reforço escolhido nas cartas da mão, com a faixa no rodapé da arena. REQ-339: nomes legíveis com quatro ou mais aliados. T-410 aguarda o teste do autor (devlog 580). |
| 2.234 | 2026-12-29 | REQ-325: leque que desliza, foco suave, arrasto contínuo e reordenação livre da mão. T-414 a T-418 (devlog 581). |
| 2.235 | 2026-12-29 | Mapa como tapete da mesa, inventário sempre à vista em duas colunas, laterais estáveis e "Encerrar a vez" no cabeçalho. T-388, T-390, T-392 e T-403. D-200 (devlog 583). |
| 2.236 | 2026-12-29 | Tambor da vez no cabeçalho, avisos mais curtos e sem repetição, Objetivos com barras, minha moeda abre o resumo e estandarte no mapa. T-389, T-393, T-398, T-400, T-401 e T-402. D-201 (devlog 584). |
| 2.237 | 2026-12-29 | Evento aleatório em três etapas com resultado à direita, "Fuga!", dissolução das cartas pagas, consulta das cartas dos desfechos, barra da Técnica acima da mão e aviso de vez mais claro. T-391, T-406, T-407, T-408 e T-419. D-202 (devlog 585). |
| 2.238 | 2026-12-29 | Novo jogo: Técnica embaixo dos atributos, trava visível, atributos da build em linha, quadro com termos alcançáveis, pilha do deck e grupo sem a trava cumprida. T-387, T-395, T-396, T-397 e frontend da T-413. D-203 (devlog 586). |
| 2.239 | 2026-12-29 | Descarte em carrossel com a última carta no centro, ficha do ajudante em modal grande e fundo dos modais grandes animado. T-394 e T-399. D-204 (devlog 587). |
| 2.240 | 2026-12-29 | Vez dos outros acompanhada no mapa, com câmera presa em quem joga, avisos curtos, velocidade e resumo ao pular; avisos de mercado, ferreiro e Recuperar; carta de Vasculhar na mesa. T-404 e T-405. D-205 (devlog 588). |
| 2.241 | 2026-12-29 | Técnica de classe no menu do próprio avatar em combate, limite fixo por classe e inimigo que impede o Reforço, com o efeito no Editor. T-386 e T-412. D-206 (devlog 589). |
| 2.242 | 2026-12-30 | REQ-54: a recusa da busca no descarte mostra também o motivo (devlog 594). |
| 2.243 | 2026-12-30 | REQ-311: no combate, o título da carta aparece inteiro, em duas linhas quando preciso, como no evento aleatório (devlog 596). |
| 2.244 | 2026-12-30 | Menu inicial com a identidade do jogo, saves num modal grande, tabelas sem páginas provisórias e fundo do material girando no detalhe. T-420 e T-424 a T-426. T-413 marcada: textos aprovados em 2026-12-29. D-207 (devlog 597). |
| 2.245 | 2026-12-30 | Modo de jogo, configurações do fundo e regras mais legíveis. T-421 a T-423. D-208 (devlog 598). |
| 2.246 | 2026-12-30 | Diagramas das regras como caixas e setas, no lugar do código. T-433, D-209 (devlog 599). T-410 validada na API real nas doze classes (devlog 580). |
| 2.247 | 2026-12-30 | FEAT-60, lotes 0 e 1, planejada: REQ-369, REQ-370, D-210 e T-434 a T-436. CONTRATO v1.196. |
| 2.248 | 2026-12-30 | T-434: o cliente e o Editor aceitam os formatos da FEAT-60. Complemento da D-210 (devlog 602). |
| 2.249 | 2026-12-30 | T-435: texto da especialização na provação, no resumo e nas fichas (devlog 603). |
| 2.250 | 2026-12-30 | T-436 concluída. Oito cenários da FEAT-60 validados na API 1.197 (devlog 604). |
| 2.251 | 2026-12-30 | FEAT-60, lote 2, planejado: T-437 e T-438. CONTRATO v1.200 (devlog 605). |
| 2.252 | 2026-12-30 | T-437 concluída com mocks. Cliente e Editor aceitam os gatilhos do lote 2 da FEAT-60 (CONTRATO v1.201, devlog 606). |
| 2.253 | 2026-12-30 | T-438 concluída. Nove cenários do lote 2 da FEAT-60 validados na API 1.202 (CONTRATO v1.203, devlog 607). |
| 2.254 | 2026-12-30 | FEAT-60, lote 3, planejado: T-439 e T-440. CONTRATO v1.205 (devlog 608). |
| 2.255 | 2026-12-30 | Ambiente de teste descartável no Docker, com laboratório e editor. T-441, D-211 (devlog 609). |
| 2.256 | 2026-12-30 | T-439 concluída com mocks. Cliente e Editor aceitam os cinco formatos do lote 3 da FEAT-60. Complemento da D-210 (devlog 610). |
| 2.257 | 2026-12-30 | FEAT-60, lotes 4 a 9, planejados: REQ-371, REQ-372, D-212 e T-442 a T-444. CONTRATO v1.218 (devlog 611). |
| 2.258 | 2026-12-30 | T-440, T-442 e T-443 concluídas. T-444 aberta só pelo lote 7. REQ-372: os status do jogador aparecem no resumo. CONTRATO v1.219 (devlog 611). |
| 2.259 | 2026-12-30 | T-444 concluída. Lote 7 validado na tela. CONTRATO v1.220 (devlog 612). |
| 2.260 | 2026-12-30 | T-441 encerrada por aceite explícito do autor, sem execução do ciclo real (devlog 609). |
| 2.261 | 2026-12-30 | D-211 distingue ligar, atualizar e reiniciar. Isolamento da coleção e das builds (devlog 613). |
