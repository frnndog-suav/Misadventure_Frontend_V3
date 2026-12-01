# 179 — Cofre em modal

- **Data** 2026-12-01
- **Status** T-139 aguardando revisão · REQ-149
- **Documentos** spec v1.39: T-139 `[x]`, D-77 item 20. Contrato sem mudança (v1.33).

## Objetivo

Tirar o conteúdo do cofre da ficha do host e mostrá-lo só dentro do modal "Cofre", aberto por "Usar cofre".

## Decisões

- Modal "Cofre" (REQ-137): primeiro o conteúdo do REQ-50 (`VaultContents`, extraído do `MemberState`), depois a seção "Usar cofre" (REQ-52), que saiu do palco.
- "Fechar"/Esc = "Cancelar"; ignorados enquanto o lote está em envio (o erro continua visível na seção).
- A linha "Expansões" (REQ-76) fica na ficha: é capacidade, não conteúdo.
- Testes antigos alinhados ao REQ-149: REQ-50 abre o modal em vez da ficha; REQ-52 confere a seção dentro do diálogo "Cofre"; REQ-79 ganhou `useVault` para abrir o cofre; o nocaute deixou de conferir o ouro do cofre na ficha.

## Arquivos

- `src/features/party/PartySession.tsx` (`VaultContents`, `vaultModal`).
- Testes: `PartySession.test.tsx` (2 novos REQ-149, ajustes REQ-50/52/79); e2e `tests/e2e/party/party-session.spec.ts`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/grupo/party-os-teimosos` → ficha sem cofre; zona atual → "Usar cofre" → modal "Cofre".

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-139 vault modal`
