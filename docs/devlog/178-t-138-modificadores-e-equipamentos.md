# 178 — Modificadores e equipamentos

- **Data** 2026-12-01
- **Status** T-138 aguardando revisão · REQ-147, REQ-148
- **Documentos** spec v1.38: T-138 `[x]`, D-77 item 19. Contrato sem mudança (v1.33).

## Objetivo

Colunas fixas no HUD: os 7 modificadores efetivos do host à esquerda e os equipamentos em uso à direita, cada um com popover de hover/foco.

## Decisões

- Colunas na grade do `.hud-body` (fora da rolagem). Modificador: glifo + valor, nome acessível "{nome}: {valor}", popover com nome, descrição do catálogo (D-20) e "Valor final: {n}". A composição fica para o REQ-151.
- Equipamento: botão com glifo da categoria, nome acessível "{categoria}: {carta}", popover com a carta completa (`FullCard`) e clique direito/menu de contexto abrem o detalhe (REQ-138). Sem nenhum: "Nada equipado".
- `Tooltip` passou a aceitar `ReactNode` (bolha vira `div`); sem componente novo.
- Glifos provisórios até as artes do autor.

## Arquivos

- `src/features/party/PartySession.tsx` (`ModifiersRail`, `EquipmentRail`, `EquippedItem`), `src/ui/overlays/Tooltip.tsx`, `src/index.css`.
- Testes: 4 unitários (REQ-147/148) em `PartySession.test.tsx`; e2e em `tests/e2e/party/hud.spec.ts` (duas resoluções).

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-os-teimosos`: modificadores à esquerda, "Nada equipado" à direita.

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-138 modifiers and equipment rails`
