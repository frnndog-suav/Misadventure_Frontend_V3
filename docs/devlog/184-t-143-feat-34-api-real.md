# 184 — T-143 FEAT-34 contra a API real

- **Data** 2026-12-01
- **Status** FEAT-34 validada · T-143 com o percurso de tela do autor pendente · REQ-151, REQ-152
- **Documentos** CONTRATO v1.38 (FEAT-34 `validado`; v1.37 do BE registrada). ROADMAP v1.29. Spec sem mudança.

## Objetivo

Rodar os cenários de validação da FEAT-34 contra o backend real, com o MSW desligado.

## Passos

- Backend em `http://localhost:3333` com `CONTENT_DIR=test/fixtures/content`; `GET /health` → `contractVersion: "1.37"`.
- Script HTTP (fora do repositório) com os cenários da seção: 15 conferências, todas passaram (avatar na criação e no GET, `null` sem avatar e nos ajudantes de IA, `unknownAvatar`, `notString` com `7` e `null`, lista sem mudança, Ataque e Perfuração do Guerreiro, 7 listas, arma B, status T e a expiração, Armadura do Guardião com Defesa 19).
- Tela (Vite de dev, `.env.development.local` com `VITE_USE_MOCKS=false`, Playwright temporário, apagado depois): galeria com 2 avatares, criação com "Avatar B" grava `test-avatar-b`, popover "Ataque: 6" com "Base da classe +6" e "Pico ×1,10", e com a armadura "Defesa: 19" com as 4 parcelas.

## Problemas

- Na primeira carga o Vite ainda otimizava as dependências e a tela ficou em "Carregando…"; a segunda rodada passou.
- Sem `src/assets/avatars/test-avatar-b.webp`, o cabeçalho mostra o glifo da classe (esperado pelo REQ-152).

## Pendente

Percurso do HUD da T-143 (exploração, evento, combate, mercado e cofre) com o MSW desligado, conferido pelo autor.

## Commit sugerido

`docs/feat-34 validated against real backend`
