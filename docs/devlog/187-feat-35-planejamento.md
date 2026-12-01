# 187 — Planejamento da FEAT-35 (imagens do conteúdo)

- **Data** 2026-12-01 · **Horas** `null`
- **Status** aguardando revisão · **Spec frontend** v1.46 · **Contrato** v1.41 · **Roadmap** v1.32
- **Retomada** devlog 186 · REQ-155 a REQ-159 · D-79

## Objetivo

Planejar o lado frontend da FEAT-35 (ROADMAP: servidor de imagens local, upload no laboratório, arte das cartas e avatares com URL pronta, export/import com imagens). O contrato já estava `acordado` (CONTRATO v1.41, commits `a8e32de` e `a13c97f`), então a etapa só mexeu na spec, pela `/mudar-spec planejar FEAT-35`.

## O que entrou na spec (`docs/SPEC-FRONTEND.md`, v1.46)

- **REQ-155:** carta e avatar mostram a `imageUrl` recebida; com `null` ou erro ao carregar, a moldura pendente (D-22) ou o ícone da classe. Alinha REQ-152 e REQ-154.
- **REQ-156:** seção "Imagens" no editor (lista, "Enviar imagem", "Excluir imagem" com diálogo).
- **REQ-157:** campo "Arte" no formulário de carta (`artAssetId` ou `null`; nunca `imageUrl`) e na pré-visualização.
- **REQ-158:** seção "Avatares" no editor (criar, salvar, excluir).
- **REQ-159:** export com `formatVersion`/`assets` preservados; import recarrega "Imagens"; `IMPORT_TOO_LARGE` pela `message`.
- **D-79:** imagens pela URL do backend; saem `src/ui/cards/cardArt.ts`, `src/ui/avatarArt.ts` e os `import.meta.glob` da D-78 (não havia arquivos em `src/assets/`). Upload por `FormData` num helper de `src/api/http.ts`, sem lib nova. Vantagem: trocar arte sem build, uma imagem para várias cartas. Desvantagem aceita: sem servidor de imagens, aparece o substituto.
- **Tarefas:** T-146 (cliente e MSW), T-147 (arte e avatar pela URL), T-148 ("Imagens"), T-149 ("Arte"), T-150 ("Avatares"), T-151 (export/import), T-152 (validação com API real).
- Tabela 3.5: área `editor` ganha REQ-156 a REQ-159 e FEAT-35.
- Apêndice A: nenhum valor (os limites de 2 MB e 50 MB são do backend).

O autor aprovou tudo, inclusive a D-79 e os textos propostos.

## Passos e comandos

```
grep -n "FEAT-35" docs/ROADMAP.md docs/SPEC-FRONTEND.md docs/CONTRATO.md
node <scratchpad>/edit_spec.mjs   # inseriu REQs, D-79, tarefas, linha da 3.5 e histórico
git diff --stat                   # docs/SPEC-FRONTEND.md | 47 +++-
```

Problema: no Windows não havia `python`; o script de edição foi refeito em Node.

## Como verificar

Abra `docs/SPEC-FRONTEND.md` e confira a versão 1.46, os REQ-155 a REQ-159 após o REQ-154, a D-79 após a D-78 e a seção "Imagens do conteúdo (FEAT-35)" nas tarefas. Nenhum código mudou: não há testes a rodar.

## Backend

O contrato não mudou (v1.41), então não houve Aviso de backend. A validação final fica para a T-152.

## Commit sugerido

`docs/feat-35 frontend plan`
