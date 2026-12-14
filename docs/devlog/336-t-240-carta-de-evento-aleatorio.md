# T-240 — Carta de evento aleatório e ícone de símbolos quaisquer

- Data 2026-12-14
- Spec 2.27 (REQ-245, REQ-246, D-125). Contrato sem mudança.

## Objetivo

Correções pedidas pelo autor com três prints (arquivados em `docs/visual-references/correcoes-2026-12-14/`):

1. `ponto001`/`ponto002`: a carta de evento aleatório perde a caixa de texto inferior e segue o layout do protótipo (ícone e título, ambientação, requisitos, coisa boa, coisa ruim). Duas visões: edição (tudo) e in-game (ambientação e requisitos; depois do desfecho, só o bloco decidido). Rolagem vertical, animação de entrada.
2. `ponto003`: "Símbolos quaisquer" vira um ícone circular cinza com volume, com a quantidade no centro.

## Decisões do autor (2026-12-14)

- Arte: fundo esmaecido atrás do texto.
- Fuga bem-sucedida: nenhum desfecho aparece.
- Contador no centro só no ícone genérico; atributo específico fica "ícone × n".
- Recompensas como ícone: receber e buscar carta (miniatura da arte ou ícone do tipo, com o nome abaixo) e comprar recompensas (pilha de cartas em CSS, "n recompensas"). Efeitos ficam em texto.
- Limiar de fuga ou "Sem fuga" numa linha abaixo dos requisitos (sugestão aprovada).

## Implementação

- `CardFrame` ganhou a prop `body`: ocupa a carta abaixo do cabeçalho, dentro do vidro fosco com rolagem, no lugar da caixa de texto, e marca `data-layout="event"` (arte esmaecida).
- `RandomEventFace` monta o corpo, com `view: 'edit' | 'inGame'` e a `resolution` vinda do backend (`success` → coisa boa; `setback` → coisa ruim; `escaped` ou ausente → nenhum). Os blocos entram em sequência com `useTrail` (imediato com movimento reduzido).
- `FramedCard` usa o corpo no evento aleatório; o padrão é a visão de edição (Editor, visualizador, prévia, detalhe).
- `RandomEventPanel`: o encontro usa a visão in-game; o "Resultado do último evento" mostra a carta in-game com o desfecho decidido, no lugar do parágrafo antigo.
- `AnySymbolIcon` (REQ-246): esfera em CSS, nome acessível e tooltip; também ao lado do campo "Símbolos quaisquer" do editor.
- `cardTypeIcons` saiu de `CardFrame.tsx` para `src/ui/cardTypeIcons.ts` (regra do fast refresh). O `cardFace` do evento perdeu os textos que a face nova substitui.
- O popover de informações do evento já existia no detalhe (Editor e mesa). In-game ele não foi acrescentado: mostraria os dois desfechos, contra o REQ-245.

## Arquivos

- Novos: `src/ui/AnySymbolIcon.tsx`, `src/ui/cardTypeIcons.ts`, `src/ui/cards/RandomEventFace.tsx`, `src/ui/cards/RandomEventFace.css` e os testes `AnySymbolIcon.test.tsx` e `RandomEventFace.test.tsx`.
- Alterados: `src/ui/CardFrame.tsx`, `src/ui/kit.css`, `src/ui/cards/FramedCard.tsx`, `src/ui/cards/cardFace.ts` (+ teste), `src/features/party/RandomEventPanel.tsx`, `src/features/party/PartySession.test.tsx` (título buscado pelo heading, porque o letreiro duplica o texto), `src/lab/editor/eventRuleControls.tsx`, `src/lab/editor/CardForm.test.tsx`, `tests/e2e/party/random-event.spec.ts`.

## Checks

```
npm test -- src/ui            # 263 ok, 1 falha anterior (REQ-223, TermText)
npm test -- src/features/party # 506 ok
npm test -- src/lab           # 512 ok, 6 falhas anteriores (REQ-156, AssetsSection)
VITE_USE_MOCKS=true npx playwright test -c playwright.mocks.config.ts tests/e2e/party/random-event.spec.ts tests/e2e/editor/card-enlarge.spec.ts  # 13 ok
npm run typecheck · npm run lint · npm run format · node .claude/hooks/client-guard.mjs --all  # limpos
```

As falhas do REQ-223 e do REQ-156 também aparecem com `git stash` (sem esta mudança).

## Problemas

- `npx vitest run <arquivo>` pelo Git Bash dá "Vitest failed to find the current suite"; `npm test -- <arquivo>` funciona.
- No resultado do evento, a coluna lateral estreita deixava a carta com ~190px. Ajuste pedido pelo autor (2026-12-14): com a carta do resultado na tela, `.campaign-map-layout` passa a colunas iguais (`:has`), e a carta fica com ~350px em 1600px de largura (`src/index.css`).

## Como verificar

1. `/lab/editor`, abra "Carroça na estrada": sem caixa inferior, requisitos com ícone, os dois desfechos e rolagem.
2. Num requisito de atributos, mude "Símbolos quaisquer": o ícone cinza acompanha o valor.
3. `/grupo/party-evento-aleatorio`: inicie e revele o evento; só ambientação e requisitos. Pague os requisitos: o resultado mostra só "Coisa boa".

## Commit sugerido

`feat/random event card layout and any symbol icon`
