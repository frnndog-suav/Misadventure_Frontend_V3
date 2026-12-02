# 192 — T-150 Seção "Avatares" no editor (FEAT-35)

- **Data** 2026-12-01 · **Horas** `null`
- **Status** concluída · **Spec frontend** v1.51 · **Contrato** v1.41 · **Roadmap** v1.32
- **Retomada** devlog 191 · REQ-158 · D-79

## Objetivo

Seção "Avatares" em `/lab/editor`: galeria, criar, salvar (inclusive renomear) e excluir avatares (REQ-158).

## Decisões

- **`src/lab/editor/AvatarsSection.tsx`** (novo), com os hooks da T-146 (`useEditorAvatars`, `useCreateAvatar`, `useSaveAvatar`, `useDeleteAvatar`), abaixo de "Imagens" no `EditorPage`.
- A região "Avatares" é uma `section.lab-region` que contém a galeria e o formulário (lista à esquerda, formulário à direita).
- "Sem imagem" fica fora do botão, para que o nome acessível seja "{name} · {id}". A miniatura usa `alt=""`.
- O campo "Imagem" reaproveita `SelectField`/`TextField` do `CardForm` e a miniatura `alt="Miniatura de {id}"` da T-149.
- Renomear: o PUT vai na rota do `id` salvo, com o `id` novo no corpo. A rota passa a ser o `id` devolvido pelo backend.
- `CONTENT_INVALID`/`CONTENT_ID_TAKEN` aparecem só nos campos (D-38). Os outros erros aparecem no status da seção.
- Sem guarda de alterações não salvas: o REQ-158 não pede.

## Passos e comandos

```
npx vitest run src/lab/editor          # 202 (11 novos)
VITE_USE_MOCKS=true VITE_API_URL=http://localhost:3000 npx playwright test tests/e2e/editor   # 28
npm run typecheck && npm run lint && npm run format:check
node .claude/hooks/client-guard.mjs --all
npm run test:build
```

## Problemas

- Um `npm run dev` do autor estava na 5173, com `.env.development.local` desligando o MSW, e o Vite 8 recusa uma segunda instância. O autor autorizou encerrar o processo. O e2e rodou com `VITE_USE_MOCKS=true` no ambiente, sem mexer no `.env.development.local`.
- Na primeira rodada, 2 e2e falharam por tempo (compilação a frio do Vite). Na repetição, todos passaram.

## Arquivos

`src/lab/editor/AvatarsSection.tsx` (novo), `src/lab/editor/AvatarsSection.test.tsx` (novo), `tests/e2e/editor/avatars.spec.ts` (novo), `src/lab/editor/EditorPage.tsx`, `docs/SPEC-FRONTEND.md`.

## Como verificar

`/lab/editor` com o MSW: a seção "Avatares" mostra 2 avatares com "Sem imagem". "Novo avatar" com o id `test-avatar-a` dá erro no campo; com `lia`, mostra "Avatar criado.". Ao excluir "Avatar A", o status mostra a `message` de `CONTENT_IN_USE`.

## Backend

Contrato `acordado` (v1.41), sem mudança: nenhum Aviso de backend. A validação contra o backend real fica para a T-152.

## Commit sugerido

`feat/t-150 avatars section in editor`
