# 475 — T-332 — Popover horizontal da zona e setas do autor

**Data:** 2026-12-24 · **Etapa:** T-332 (REQ-307; D-171, D-172) · SPEC 2.145 · **Status:** aguardando revisão

## Objetivo

Ponto 1 da pasta `FIXES/`: o popover da zona era estreito, repetia a carta inteira e escondia as ações no fim da rolagem; as setas do mapa eram caracteres num canto da peça.

## O que mudou

- `src/assets/directions/` (novo): as 8 setas do autor, movidas de `FIXES/` com `git mv`. `src/ui/directionArrows.ts` é o catálogo por direção (`enabled`, `disabled`).
- `src/features/party/PartyMap.tsx`: cada seta recebida vira uma imagem na sua borda. A imagem normal exige um item de `crossings` com a vizinha daquele lado; sem ele, usa a desabilitada. Saíram os traços entre as peças. O popover mostra a arte à esquerda e, à direita, nome, tipo, local, ações e "Travessias com" com a imagem da direção.
- `src/ui/ZoneAction.tsx` (novo): botão de ação com o "?" (`HelpBadge`) sobre a ponta direita. São dois controles irmãos dentro de um `span`.
- `Popover.tsx`: propriedade `className`, para a variante horizontal.
- `terms.ts`: descrição de "Movimentar". `zoneActionHelp.ts`: 12 textos com "?" no lugar de acentos.

## Decisões

- **Só o "?" explica (resposta do autor, D-172):** o botão do popover perdeu o tooltip. "Encerrar a vez" e os painéis não mudaram.
- **Área das setas:** um bloco acima da faixa do título contém setas, selo e fichas, assim a seta sul acompanha títulos de 1 ou 2 linhas. O selo e as fichas foram para o centro. As setas leste e oeste ficam a 68% da altura, para não cruzar com o selo.
- **Fichas:** numa linha só, sobrepostas; 6 jogadores cabem na peça.
- **A arte abre o detalhe** (botão direito ou Shift+F10): mercado, ferreiro e efeitos da zona saíram do popover e continuam lá.
- **Movimento:** o lado direito entra em 160 ms com `@react-spring/web`; imediato com movimento reduzido.

## Problemas

- As setas passam na frente das fichas. Com título de 2 linhas, a seta sul cobre parte da ficha do host.
- O Playwright busca nomes por trecho: "Recuperar" passou a casar também com "Ajuda: Recuperar". Os e2e da partida usam `exact: true` nos botões de ação.
- Testes que fixavam a carta completa, a lista de ações, os caracteres e os traços foram reescritos para o REQ-307.

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev`, depois `/grupo/party-os-teimosos` e `/grupo/fixture.party-with-5-helpers`.

```
npx vitest run src/features/party src/ui
npx playwright test tests/e2e/party
```

## Checks

Guarda, tipos, lint, formatação e `npm run test:build` passaram.

- Unitários: 1.057 de 1.057 em `src/features/party` e `src/ui`. Entre os testes ligados aos arquivos alterados, 2 do `CardForm.test.tsx` estouraram 5 s com a máquina carregada; o arquivo passou isolado (232 de 232).
- E2E da partida, rodada final: 166 de 167. A falha (REQ-138 em 2560×1440) clica na zona antes de a carta chegar; isolada, passou em 12 de 12. Numa rodada anterior, o REQ-300 em 1280×720 falhou uma vez e também passou em 12 de 12 isolado. Os dois são instáveis sob carga e não foram alterados.
- E2E do Editor (carta de combate e ampliação) e do app, pelo uso do `Popover`: 45 de 45.

## Backend

Nenhuma dependência. Contrato sem mudança. Validado só com MSW.

## Commit sugerido

`feat/t-332 horizontal zone popover and map direction arrows`
