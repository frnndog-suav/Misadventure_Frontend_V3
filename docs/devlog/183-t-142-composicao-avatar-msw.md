# 183 — T-142 Composição e avatar com MSW

- **Data** 2026-12-01
- **Status** T-142 aguardando backend · REQ-151, REQ-152 · FEAT-34
- **Documentos** spec v1.42 (T-142 `[x]`, bordas do REQ-152). ROADMAP v1.27 (FEAT-34 FE `aguardando outro lado`). Contrato sem mudança (v1.36).

## Objetivo

Mostrar a composição de cada modificador no popover do HUD e deixar escolher o avatar numa galeria em "Novo jogo", com o MSW respondendo os cenários da FEAT-34.

## Decisões

- Texto de `unknownAvatar`: "Este avatar não está mais disponível." (análogo ao de `unknownClass`). Sem escolha, o pedido vai sem `avatarId`; galeria vazia, sem o grupo "Avatar" (CONTRATO FEAT-34).
- Parcela exibida como "{rótulo} {valor}": `add` → "+6", "+3,15", "−2"; `multiply` → "×1,10" (sempre 2 casas). O frontend só formata; não soma.
- Imagem pelo id em `src/assets/avatars/{id}.webp` (como a arte das cartas, D-78). Sem arquivo: o rádio mostra só o nome, o cabeçalho mantém o glifo da classe (REQ-145) e a ficha fica sem imagem.
- `avatarId` e `modifierBreakdown` obrigatórios no schema (o backend sempre manda; saves antigos ele preenche).

## Arquivos

- `src/api/catalog.ts` (`useAvatars`), `src/api/parties.ts` (tipos FEAT-34).
- `src/mocks/partyFixtures.ts`, `src/mocks/handlers.ts` (galeria, criação com avatar, `unknownAvatar`).
- `src/ui/avatarArt.ts`, `src/features/party/modifierBreakdown.ts`.
- `src/features/party/NewGame.tsx`, `src/features/party/PartySession.tsx`, `src/index.css`.
- Testes: `avatarArt.test.ts`, `modifierBreakdown.test.ts`, `parties.test.tsx`, `NewGame.test.tsx`, `PartySession.test.tsx`, `preparation.test.tsx`; e2e `tests/e2e/party/hud.spec.ts`, `new-game.spec.ts`.

## Problemas

- Dois testes do REQ-29 contavam todos os rádios da tela; passaram a contar só os do grupo "Classe" (o grupo "Avatar" acrescenta rádios).
- O e2e reaproveita o servidor de dev da porta 5173; com o `.env.development.local` do autor (`VITE_USE_MOCKS=false`) tudo falha com "Servidor indisponível". Rodar com `VITE_USE_MOCKS=true` e sem outro Vite na 5173.

## Checks

Guarda limpa; typecheck e lint 0 erros; formatação ok; vitest afetados 1310/1310; `test:build` ok; e2e `party` 92/92 (com `VITE_USE_MOCKS=true`).

## Dependência do backend

FEAT-34 precisa ser implementada no backend; validação na T-143.

## Commit sugerido

`feat/t-142 modifier breakdown and avatar`
