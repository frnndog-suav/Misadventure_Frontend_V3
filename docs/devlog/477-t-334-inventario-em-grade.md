# 477 — T-334 — Inventário em grade e largura dos modais

**Data:** 2026-12-24 · **Etapa:** T-334 (REQ-309; D-171) · SPEC 2.147 · **Status:** aguardando revisão

## Objetivo

Pontos 11 e 12 da pasta `FIXES/`: o "Inventário" repetia os equipamentos num modal estreito, e os modais cresciam conforme o texto.

## O que mudou

- `PartySession.tsx`: o "Inventário" do host é uma grade, um bloco por slot ocupado (arte, nome, quantidade, estado e controles) e blocos vazios até a capacidade; a montaria tem seção própria no mesmo formato.
- `EquipmentViewer.tsx` e `interaction.tsx`: "Guardar {nome}" no menu da carta em uso.
- `Modal.tsx` e `overlays.css`: `size` estreito (28rem: Menu e apagar build), médio (44rem, o padrão) e largo (72rem: Inventário, Pasta TCG, Cofre e ficha), sempre até 92% da janela.

## Decisões

- **Destaque:** o equipamento só com "Guardar" não ganha o contorno do REQ-296. Se ganhasse, todo equipamento ficaria aceso e o contorno deixaria de indicar efeito ou habilidade.
- **Estado do equipamento em uso:** saiu junto com a lista do modal; passou para o tooltip. Custo: "quebrado" e encantamentos só aparecem com ponteiro ou foco.
- **Ficha do ajudante:** continua em lista, com os equipamentos, porque o REQ-309 fala do "Inventário" e a lateral só mostra o host.
- **Larguras próprias mantidas:** fluxos em etapas (64rem), galeria de avatares (56rem) e menu do laboratório (24rem).
- **Bloco sem imagem:** mostra o ícone do tipo da carta.
- **Movimento:** nenhuma animação nova (REQ-137).

## Problemas

Quando o botão acionado some (por exemplo "Equipar"), o foco cai na página e Esc deixa de fechar o modal. Já acontecia na lista; não foi mudado. O mesmo vale para "Guardar": o botão do equipamento dá lugar ao do espaço vazio e o foco cai na página.

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev`, depois `/grupo/party-montaria` e `/grupo/party-ferreiro`.

```
npx vitest run src/features/party src/ui
npx playwright test tests/e2e/party
```

## Checks

Guarda, tipos, lint, formatação e `npm run test:build` passaram.

- Unitários ligados aos arquivos: 1.132 de 1.134 com a máquina carregada; as 2 falhas (`EditorPage.test.tsx` e `CardForm.test.tsx`) passaram isoladas.
- E2E, suíte inteira: 390 de 391. A falha é `tests/e2e/editor/collections.spec.ts:135`, que omite a aba Habilidades (REQ-273) e já estava registrada nos devlogs 470, 473 e 474.

## Backend

Nenhuma dependência. Contrato sem mudança. Validado só com MSW.

## Commit sugerido

`feat/t-334 inventory grid and modal widths`
