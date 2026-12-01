# 171 — Câmera do mapa

- **Data** 2026-12-01
- **Status** T-132 aguardando revisão · REQ-140 (alinha o REQ-34)
- **Documentos** spec v1.29: T-132 `[x]`, D-77 item 13. Contrato sem mudança (v1.33).

## Objetivo

O mapa ganha câmera própria: zoom de 50% a 200% (passos de 10%, indicador "{n}%"), roda em torno do ponteiro sem rolar a página, arrasto com o botão esquerdo (mais de 5 px não vira clique na zona), botões "Aproximar", "Afastar" e "Centralizar em mim", e teclado ("+", "−", setas) com o foco no mapa.

## Decisões

- Componente novo `MapCamera` (sem biblioteca, D-77 item 5): grupo focável "Câmera do mapa" com `transform: translate() scale()` (origem 0 0). Estado só no cliente; respostas do backend não mexem na câmera.
- Zoom guardado em pontos percentuais inteiros; o deslocamento é arredondado a px.
- Roda com ouvinte nativo não passivo (`preventDefault`), para não rolar a página.
- Arrasto: o clique que encerra um arrasto é engolido na captura; o ponteiro é capturado só quando o arrasto começa.
- "Centralizar em mim" mede na tela (`getBoundingClientRect`) a zona com `aria-current="location"`; `offsetLeft` dava 7 px de erro.
- Botões e teclado fazem o zoom em torno do centro; cada seta move 40 px; "=" também aproxima.
- Os controles ficam **abaixo** do mapa: assim as zonas continuam sendo os primeiros botões do mapa (dois testes antigos localizam a zona pela posição).
- A altura da câmera é a do mapa a 100%; ocupar o palco é da T-133.

## Problemas

- O e2e continua precisando de `VITE_USE_MOCKS=true` (o `.env.local` desliga o MSW).

## Arquivos

- `src/features/party/MapCamera.tsx` e `MapCamera.test.tsx` (novos), `PartyMap.tsx`, `src/index.css`.
- `tests/e2e/party/party-session.spec.ts` (REQ-140).
- `docs/SPEC-FRONTEND.md`.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- Vitest relacionados: 425 passaram.
- e2e `party` (`VITE_USE_MOCKS=true`): 79 passaram.
- `test:build`: laboratório fora do release.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-os-teimosos` → mapa.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-132 map camera`
