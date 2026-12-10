# 323 — T-230: prévia e tabelas do editor

**Data:** 2026-12-10 · **Spec:** v2.21 · **Requisito:** REQ-236 · **Horas:** `null`

Retomada do registro 322. A composição segue `FIXES/ponto003.png`, com tabelas à esquerda e a prévia à direita em telas largas. Os cabeçalhos e as linhas das tabelas de Habilidades e Efeitos ocupam toda a largura disponível. O contêiner permite rolagem horizontal quando o conteúdo excede a largura. A prévia compartilhada pelos tipos de carta fica centralizada e respeita a proporção de 848 × 1264. O cálculo considera a posição inicial abaixo dos controles e acompanha a rolagem até a posição fixa. Abaixo de 60 rem, a prévia fica centralizada depois dos campos.

Arquivos da etapa: `CardPreview.tsx`, `CardPreview.css`, `EditorPage.css`, `EditorPage.css.test.ts`, `CardForm.test.tsx`, checklist da spec e índice do devlog.

Verificação: os dois testes de regressão falharam antes da correção. Depois, passaram 257 testes em cinco arquivos (formulário, CSS do editor, tabela compartilhada e frame). Typecheck, ESLint dos arquivos alterados, Prettier do código e `git diff --check` passaram. Em layout isolado no Edge, a prévia ficou centralizada, proporcional e no maior tamanho permitido em 1280×720 (abertura e rolagem), 2560×1440 e 700×800, com as tabelas preenchendo os contêineres.

Na revisão visual da T-237, abrir um equipamento com habilidades e efeitos e rolar até as tabelas em 1280×720 e 2560×1440. Esperado: cabeçalhos e linhas até a borda da tabela, prévia inteira e centralizada durante a rolagem. Como caso de borda, estreitar a janela abaixo de 60 rem e conferir uma tabela de Efeitos vazia. Esperado: cabeçalho ocupando a largura e prévia proporcional abaixo dos campos.
