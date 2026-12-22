# 455 — T-319: mapa no palco e arrasto

2026-12-22 · T-319 · concluída · REQ-298 (REQ-140, REQ-294, REQ-295) · D-164 · SPEC 2.122 · CONTRATO 1.132 · horas: null

## Objetivo

Dar ao mapa a largura do palco quando não há painel auxiliar e impedir que o arrasto selecione texto ou imagens.

## Causa

- A grade do mapa reservava sempre duas colunas, com o contêiner dos painéis renderizado mesmo vazio.
- A câmera não bloqueava a seleção de texto nem o arrasto nativo.
- O `margin-inline: auto` de `.campaign` fazia o `main.hud-main` encolher até o conteúdo. Em 2560×1440 o palco tinha 960 px em repouso e 1702 px com o Mercado aberto.

## Decisões

- O contêiner dos painéis continua no DOM e some por CSS quando vazio. A câmera não é remontada, então zoom e posição se mantêm.
- `user-select: none` só na área da câmera e `dragstart` cancelado nela.
- A largura total do HUD vale só na exploração (`:has(.campaign-map-layout)`). Aplicada ao HUD inteiro, ela deixava a carta do evento abaixo de 60% do centro (REQ-299). Evento e combate continuam encolhendo até o conteúdo.
- A grade de zonas passou a ter `max-content`. Com a largura do mapa, o ponto de fuga da perspectiva ficava longe das peças e as entortava (REQ-208).
- Sem animação nova (REQ-227): a área do mapa já tem movimento.

## Arquivos

- `src/index.css`, `src/features/party/MapCamera.tsx`
- `src/features/party/MapCamera.test.tsx`, `tests/e2e/party/party-session.spec.ts`

## Verificação

- Guarda, tipos, lint, formatação e build de release: ok.
- Unitários afetados: 580 passaram.
- E2E de `party`: 144 passaram e 2 falharam. As 2 são `solo-layout.spec.ts` (REQ-115 e REQ-116), que já falhavam (devlog 454).
- Mapa medido em repouso, com o Mercado e depois de fechar: 1702, 1035 e 1702 px em 2560×1440; 803, 485 e 803 px em 1280×720.
- Só com o MSW. O contrato não mudou.

## Pendências

- Com painel aberto, o mapa estreita sem recentrar: uma zona arrastada para a direita pode sair de vista até "Centralizar em mim".
- Evento e combate em 2560×1440 não ocupam a janela toda.
- Próxima tarefa: T-320, com autorização do autor.

Commit sugerido: `feat/t-319 map fills the stage and drag keeps text unselected`
