# 474 — T-331 — Detalhe da carta em tamanho grande

**Data:** 2026-12-23 · **Etapa:** T-331 (REQ-306; D-171) · SPEC 2.144 · **Status:** aguardando revisão

## Objetivo

Pontos 3 e 10 da pasta `FIXES/`: o detalhe abria pequeno, dentro de uma caixa com título e barra; a zona usava a carta antiga, sem moldura; o atributo básico repetia o ícone.

## O que mudou

- `src/ui/cards/CardStage.tsx` (novo): conteúdo do detalhe. A carta é desenhada com 352 px de largura e ampliada pela propriedade CSS `zoom`, com a escala calculada pela janela (48 px de margem na altura e 160 px na largura). Fora dela ficam "Fechar" (X) e "Ver informações da carta" (interrogação).
- `cardDetail.tsx`: `useCardDetail(card, outcome?)` só abre e fecha o detalhe, sempre na moldura. O popover de informações do clique esquerdo passou para `DetailCard.tsx`.
- `DetailEventCard.tsx` (novo): carta do encontro e do resultado, no evento e no combate, com o mesmo detalhe.
- `Modal.tsx`: opção `bare`, sem caixa nem barra. O Tab não sobe mais para o modal de baixo.
- `Popover.tsx`: clicar num modal aberto por cima não conta como clique fora. Antes, clicar no detalhe aberto de dentro do popover da zona fechava os dois.
- `FramedCard.tsx`: `inHand` saiu. A visão `inGame` já dispensa o ícone lateral do atributo básico sem imagem.
- `cardInfoContext.ts`: `HideOutcomesContext` tira os desfechos das informações na partida.

## Decisões

- **`zoom` em vez de aumentar a largura:** a moldura limita as fontes com `clamp`, então uma carta mais larga deixaria os textos pequenos. Rejeitado `transform: scale`, que não muda o espaço ocupado no layout.
- **Carta do encontro:** o REQ-306 fala do detalhe da carta de evento, mas ela não abria detalhe nenhum. Agora abre com botão direito ou Shift+F10.
- **Desfechos nas informações:** ficam sempre ocultos na partida. O desfecho decidido aparece na própria carta.
- **Atributo com efeitos:** a moldura não escreve os efeitos do atributo. Para manter o REQ-182, eles ficam nas informações. O clique esquerdo e o Editor continuam sem informações de atributo (REQ-244).
- **Editor:** sem mudança. A ampliação dele é outro componente (`CardEnlargement`) e mantém os dois ícones do atributo.
- **Movimento:** nenhuma animação nova. As camadas sobrepostas abrem e fecham sem animação (REQ-137).

## Problemas

- Com a carta grande, as informações abrem por cima dela, porque não cabem ao lado. Esc ou clique fora fecha só as informações.
- Títulos longos ("Carroça na estrada") são cortados e deslizam com o ponteiro (REQ-196). A proporção é a mesma do Editor.
- `AttributeCard.test.tsx` e o teste do REQ-300 em `DetailCard.test.tsx` fixavam o detalhe antigo. Foram reescritos para o REQ-306.

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev`, depois `/grupo/party-os-teimosos` e `/grupo/party-evento-minimo-ok`.

```
npx vitest run src/ui/cards
npx playwright test tests/e2e/party/table.spec.ts tests/e2e/party/random-event.spec.ts
```

## Checks

Guarda, tipos, lint, formatação e `npm run test:build` passaram.

- Unitários: 2.040 passaram em quatro processos paralelos. `CardForm.test.tsx`, rodado junto com a suíte e2e, passou em 229 de 232; os 3 restantes estouraram o tempo com a máquina carregada e passaram isolados.
- E2E, suíte inteira: 383 de 384. A falha é `tests/e2e/editor/collections.spec.ts:135`, que omite a aba Habilidades (REQ-273) e já estava registrada nos devlogs 470 e 473.

## Backend

Nenhuma dependência. Contrato sem mudança. Validado só com MSW.

## Commit sugerido

`feat/t-331 full size card detail on the match`
