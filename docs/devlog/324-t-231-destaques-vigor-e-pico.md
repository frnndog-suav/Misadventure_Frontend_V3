# 324 — T-231: destaques, Vigor e Pico

**Data:** 2026-12-10 · **Spec:** v2.21 · **Requisito:** REQ-237 · **Horas:** `null`

Retomada do registro 323. O frame compartilhado mostra o custo de Vigor ao lado do nome da habilidade executável e realça Forma, Recarga e Momento de uso nos detalhes. O destaque com tooltip também se aplica aos termos encontrados no texto da habilidade e dos efeitos. O medalhão conserva o número e explica o Pico necessário para equipar e usar o equipamento e o que ocorre quando o Pico cai abaixo do mínimo.

O adaptador usa os custos declarados na carta. Exibe `0 Vigor` com custo de Vigor vazio e `Vigor variável` para valores que dependem do estado da partida. Habilidades legadas continuam com nome e texto. Os rótulos de momento são compartilhados com o editor.

Arquivos da etapa: `CardFrame.tsx`, `CardFrame.css`, `CardFrame.test.tsx`, `cardFace.ts`, `cardFace.test.ts`, `terms.ts`, `Term.test.tsx`, `labels.ts`, `abilityOptionHelp.ts`, checklist da spec e índice do devlog.

Verificação: quatro regressões falharam antes da implementação. Na versão final, passaram 282 testes em cinco arquivos, incluindo frame, adaptador, glossário e formulário do editor. Typecheck, ESLint, Prettier do código e `git diff --check` passaram.

Na revisão visual da T-237, abrir a prévia de um equipamento com Pico mínimo 30, uma habilidade executável com 2 Vigor e um efeito que mencione Recarga. Conferir o custo junto ao nome, os três rótulos destacados e as explicações ao focar os termos e o medalhão. Como caso de borda, conferir uma habilidade sem custo com recarga zero, esperando `0 Vigor` e `Recarga: 0` no texto, e uma carta com Pico zero, esperando ausência do medalhão.
