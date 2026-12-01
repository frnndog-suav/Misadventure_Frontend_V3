# 173 — Menu e Objetivo

- **Data** 2026-12-01
- **Status** T-134 aguardando revisão · REQ-143
- **Documentos** spec v1.31: T-134 `[x]`, D-77 item 15. Contrato sem mudança (v1.33).

## Objetivo

O cabeçalho do HUD ganha os botões "Objetivo" e "Menu" (à direita), que abrem modais do REQ-137. "Menu": "Dimensão: {nome}", "Cidade inicial: {nome}", a situação, "Salvo em {data}", "Configurações" e "Encerrar sessão" (mesmo pedido e textos do REQ-16). "Objetivo": a seção "Conclusão da dimensão" (zona, requisito, chefe final). Esses itens saem da gaveta provisória.

## Decisões

- D-77 item 15: a situação ("Em sessão", "Pausado", "Congelado") fica no "Menu" (estava no mesmo cartão); a lista "Membros" continua na gaveta provisória até a T-136 (o REQ-143 não a lista no "Menu"). **Pendente de confirmação do autor.**
- Foco visível: o cabeçalho ficava fora de `.campaign` (T-133) e seus botões não tinham o contorno do tema; a regra de `:focus-visible` passou a valer também em `.hud-header` (achado pelo e2e `solo-layout`).
- "Configurações" (D-71) abre por cima do "Menu"; o Esc nele agora para a propagação, para não fechar o "Menu" junto.
- Sem conclusão na dimensão (dimensão legada), o "Objetivo" abre vazio, só com o título e "Fechar".

## Arquivos

- `src/features/party/PartySession.tsx` (botões, dois `Modal`, cartão da gaveta reduzido a "Membros"), `src/features/settings/SettingsDialog.tsx` (Esc), `src/index.css`.
- `src/features/party/PartySession.test.tsx` (helpers `openMenu` e `openObjective`; testes antigos abrem o modal antes de procurar os itens; 3 testes novos do REQ-143).
- `tests/e2e/party/hud.spec.ts` (REQ-143 nas duas resoluções), `party-session.spec.ts`, `solo-layout.spec.ts`, `table.spec.ts`.
- `docs/SPEC-FRONTEND.md`.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- Vitest `PartySession` e `settings`: 271 passaram.
- e2e `party` e `app` (MSW, Vite separado na porta 5180 porque a 5173 tinha um dev com mocks desligados): 94 passaram + 2 do `solo-layout` que passaram depois da correção do foco (6/6 em `solo-layout` e `hud`).
- `test:build`: laboratório fora do release.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-conclusao` → "Menu" e "Objetivo" no cabeçalho.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-134 menu and objective modals`
