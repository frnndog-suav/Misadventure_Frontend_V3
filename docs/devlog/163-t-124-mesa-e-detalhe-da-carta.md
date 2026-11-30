# 163 — Mesa, detalhe da carta e inventário recolhido

- **Data** 2026-11-30 · **Horas** 2,25 (soma do dia, `time-log --resumo`)
- **Status** T-124 aguardando revisão · REQ-128 a REQ-130 · D-71, D-73
- **Documentos** spec v1.20 (T-124 `[x]`, D-73, histórico). Contrato sem mudança (v1.33).

## Objetivo

Compor a tela do grupo como uma mesa (REQ-128), abrir o detalhe de qualquer carta por clique direito ou teclado (REQ-129) e recolher o inventário num painel lateral cujo lado é escolhido em "Configurações" (REQ-130, D-71). A mudança é só de aparência e composição. Os textos e comportamentos dos REQ-102 a REQ-127 continuam iguais.

## Decisões

- **Composição (D-73)**, confirmada pelo autor no início da tarefa. Ele escolheu a opção "Palco + painéis recolhíveis" entre três:
  - palco no centro;
  - mão do host em leque numa região fixa na borda inferior, junto com os contadores;
  - painéis atuais no fluxo da página.

  A segunda opção, com os painéis em camadas, mudaria o fluxo dos REQ-102 a REQ-127. A terceira, só mesa e mão, deixaria duas linguagens visuais na mesma tela.
- **Painel do inventário.** Vale só para o host em exploração. Em combate não há botão e o fluxo atual do combate segue.
  - Ao abrir, o foco vai para "Fechar inventário". Esse botão ou Esc fecham o painel e devolvem o foco a "Inventário". Motivo: aberto à direita, o painel fixo cobre o botão "Inventário", que fica no canto direito. O e2e revelou isso.
  - O estado aberto/fechado fica em `PartySessionView`. Antes ficava em `PreparedMatch`, que remonta quando a sessão termina de carregar, e o painel fechava sozinho. O e2e do REQ-45 revelou isso.
- **Detalhe da carta.** Fica num hook, `useCardDetail` em `src/ui/cards/cardDetail.tsx`, que devolve `ref`, `handlers` e `modal`. O componente `DetailCard` fica em `DetailCard.tsx`.
  - O hook vale para a mão, as zonas do mapa (`ZoneButton`), a zona escolhida, as linhas do inventário (`InventoryRow`) e a carta da recompensa.
  - Primeiro tentei espalhar um objeto que continha o `ref`. O ESLint do React Compiler acusou "Cannot access refs during render", então o `ref` passou a ser devolvido separado dos handlers.
- **Preferência local.** Fica em `src/features/settings/preferences.ts`: `localStorage` na chave `misadventures:inventory-side`, lido com `useSyncExternalStore`. Valor inválido ou storage bloqueado viram `right`.
- **Contadores.** São `role="img"` com os nomes "Deck: {n} cartas" e "Descarte: {n} cartas". Substituem os textos "Deck de atributos"/"Descarte de atributos" do REQ-30 (registrado em D-73).
- **Seção do personagem.** Saiu a navegação "Painéis do personagem" (links "Mão"/"Inventário"), junto com a regra CSS `.campaign-character-links`. O teclado da REQ-116 passou a ser testado pelo botão "Inventário".
- **Perspectiva.** Só CSS: `perspective(70rem) rotateX(14deg)` em `.campaign-map-grid`.
- **Dependências.** `@testing-library/user-event` não está instalado nem está na stack autorizada. Os testes usam `fireEvent`.

## Arquivos

- Novos:
  - `src/features/settings/preferences.ts`, `SettingsDialog.tsx` e os testes;
  - `src/ui/cards/cardDetail.tsx`, `DetailCard.tsx` e `DetailCard.test.tsx`;
  - `tests/e2e/party/table.spec.ts` e `tests/e2e/app/settings.spec.ts`.
- Alterados:
  - `src/features/party/PartySession.tsx`: `PileCounters`, `MemberHand`, `InventoryRow`, o painel e o botão "Configurações" no cabeçalho;
  - `PartyMap.tsx`, com `ZoneButton`;
  - `RewardChoice.tsx`;
  - `src/App.tsx`, com "Configurações" no menu inicial;
  - `src/index.css`.
- Testes existentes ajustados à spec nova, sem mudar o que verificam:
  - `PartySession.test.tsx` e `MarketPanel.test.tsx`: helper `openInventory()` antes de ler o inventário; contadores do REQ-30;
  - `tests/e2e/party/party-session.spec.ts`: `openInventory(page)`; mão fora da seção "Lia";
  - `solo-layout.spec.ts`: botão "Inventário" no lugar dos links.

## Problemas

- O e2e com `reuseExistingServer` reaproveitou o Vite do autor na porta 5173, que roda com `.env.development.local` (`VITE_USE_MOCKS=false`, sobra da T-123). Resultado: "Servidor indisponível" em testes não relacionados.
  - O servidor do autor e o `.env.development.local` não foram mexidos.
  - Os e2e rodaram num servidor próprio, com uma config temporária (já removida):
    `npx vite --port 5174 --strictPort --bypass-lock` com `VITE_USE_MOCKS=true` no ambiente e `baseURL` `http://localhost:5174`.
  - O `--bypass-lock` é necessário porque o Vite 8 recusa um segundo servidor do mesmo projeto.

## Checks

- `node .claude/hooks/client-guard.mjs --all`: limpo.
- `npm run lint`, `npm run typecheck`, `npm run format:check`: ok.
- `npx vitest run`: 60 arquivos, 1306 testes, todos passaram.
- e2e `party` + `app` (MSW): 78 passaram.
- `npm run test:build`: REQ-05 ok, laboratório fora do `dist/`.

## Como verificar

Pré-requisito: `npm run dev` com o MSW ligado (`VITE_USE_MOCKS=true`; o `.env.development.local` atual desliga).

1. Abra `/grupo/party-os-teimosos`. O mapa aparece em perspectiva e a mão de 7 cartas fica em leque na borda inferior, com os contadores ▤ 53 e ▥ 0. Passe o mouse numa carta: ela aumenta.
2. Clique com o botão direito numa carta. O modal "Detalhe: …" abre sem o menu do navegador. Esc fecha e o foco volta à carta. Shift+F10 reabre.
3. Em `/grupo/party-com-equipamento`, o inventário começa recolhido. O botão "Inventário" abre o painel à direita e Esc fecha.
4. Em "Configurações", escolha "Inventário à esquerda" e recarregue a página. O painel passa a abrir à esquerda. A escolha também aparece no menu inicial.

Comandos: `npx vitest run src/features src/ui`; `npx playwright test tests/e2e/party tests/e2e/app`, com o MSW ligado.

## Backend

Nenhuma dependência (contrato v1.33 sem mudança).

## Commit sugerido

`feat/t-124 table hand fan card detail and inventory panel`
