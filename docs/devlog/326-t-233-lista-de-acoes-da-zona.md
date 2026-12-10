# 326 — T-233: lista de ações da zona

**Data:** 2026-12-10 · **Spec:** v2.21 · **Requisito:** REQ-239 · **Horas:** `null`

Retomada do registro 325. O frame completo da carta de zona mostra uma ação por linha, na ordem recebida. A lista fica dentro da área de texto e usa sua rolagem vertical quando o conteúdo excede a altura disponível. Com zero ações, o bloco da lista é omitido.

Arquivos da etapa: `CardFrame.tsx`, `CardFrame.css`, `cardFace.ts`, `cardFace.test.ts`, `card-enlarge.spec.ts`, checklist da spec e índice do devlog.

A regressão do REQ-239 falhou antes da implementação pela ausência da lista. Depois, passaram 165 testes em 17 arquivos no Vitest, além de typecheck, ESLint dos arquivos alterados e Prettier do código. A primeira tentativa no Chromium carregou o editor com MSW desabilitado e foi interrompida após falhas de carregamento da grade. Com MSW habilitado, os sete cenários do visualizador passaram, incluindo a ordem das seis ações e a rolagem com a roda do mouse em 1280×720.

Na revisão visual da T-237, ampliar Porto Cinzento no Editor e conferir se as seis ações aparecem em linhas distintas, de Iniciar evento até Salvar ponto de respawn, com acesso à última ação pela rolagem quando necessário. Para o caso de borda, conferir que uma carta de zona sem ações omite a lista.
