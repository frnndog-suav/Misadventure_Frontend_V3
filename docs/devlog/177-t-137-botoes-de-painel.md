# 177 — Botões de painel

- **Data** 2026-12-01
- **Status** T-137 aguardando revisão · REQ-146 (alinha REQ-40, REQ-44, REQ-45, REQ-84, REQ-85, REQ-130, REQ-143)
- **Documentos** spec v1.37: T-137 `[x]`, D-77 item 18, D-71 revogada, REQ-143 e REQ-84 alinhados. Contrato sem mudança (v1.33).

## Objetivo

Abaixo do cabeçalho do HUD, os botões "Inventário" e "Pasta TCG" (nesta ordem) abrem modais do REQ-137 com o inventário e a pasta do host, que saem da ficha. A opção de lado do inventário sai de "Configurações".

## Decisões (autor, 2026-12-01)

- "Configurações" sai inteiro: botão do menu inicial e do "Menu", diálogo e preferência no `localStorage` (`src/features/settings/` removida).
- "Inventário": Equipamentos (Guardar), Inventário (Equipar, Abrir, Levar) e "Montaria: {nome}" / "Sem montaria." com o inventário extra.
- "Pasta TCG": Build, Pasta de TCG e, com montaria, a Pasta extra logo depois. Assim as duas pontas de cada Transferir ficam no mesmo modal. (A primeira resposta punha a montaria inteira no "Inventário"; o autor aprovou a correção.)
- Os blocos saem da ficha do host e continuam na dos ajudantes; a pasta extra passa para depois da pasta de TCG em todas as fichas.
- Decididas pelo agente, registradas na D-77 item 18: "Recuperar" e "Ajustar deck" seguem no popover da zona; os botões aparecem também em combate (sem os controles do Preparar, como antes); só um dos dois modais abre por vez; o cofre fica na ficha até a T-139.

## Arquivos

- `src/features/party/PartySession.tsx`: `MemberInventory` e `MemberFolder` extraídos do `MemberState` (prop `panels` para o host); `hostPrepare` calculado uma vez; estado `hudPanel` na sessão; botões na `.hud-bar`; `SettingsButton` removido do "Menu".
- `src/App.tsx`: `SettingsButton` removido do menu inicial.
- `src/features/settings/` e `tests/e2e/app/settings.spec.ts`: removidos.
- `src/index.css`: `.hud-bar`, `.hud-panels`; CSS órfão `.settings-dialog` removido.
- Testes unitários: 5 novos (REQ-146); helpers `openPanel`, `openInventory` (modal), `openFolder` e `openHostSheet`; testes que liam a ficha passaram a abrir o modal certo; o teste do REQ-130 em combate e o do Esc em "Configurações" foram substituídos; 5 testes de `settings` removidos com a pasta.
- e2e: `hud.spec.ts` (REQ-146 nas duas resoluções; "Menu" sem "Configurações"), `app.spec.ts` (menu inicial sem "Configurações"); `party-session`, `mount`, `solo-layout` alinhados.

## Problemas

- `party-session.spec.ts` "REQ-94: derrota/limite preserva os itens" estoura o tempo também no código anterior (conferido com `git stash` no HEAD `3133b40`): já falhava antes desta tarefa, fica fora do escopo.

## Checks

- `client-guard`, `typecheck`, `lint`, `format:check`: ok.
- Vitest: 1338 passaram (suíte toda); 442 em `src/features/party` + `App` depois da última limpeza.
- e2e `party` + `app` (MSW): 97 passaram, 3 falharam: os 2 do REQ-94 (já falhavam antes) e o `mount` corrigido depois, que voltou a passar (7/7).
- `test:build`: laboratório fora do release.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-montaria` → botões "Inventário" e "Pasta TCG" ao lado da faixa de status.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-137 panel buttons`
