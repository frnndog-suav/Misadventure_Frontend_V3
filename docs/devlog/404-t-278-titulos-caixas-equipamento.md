# 404 — T-278, Títulos das caixas do equipamento

2026-12-18 · horas: null · REQ-272 · concluída · contrato sem alteração

## Objetivo

Fechar a T-278. A implementação ([Efeitos] em destaque sem tooltip, "[Refino] Até +{N}" numa linha, nota "Materiais por tentativa") entrou na revisão do devlog 400 (commit 3e4a2dc), mas a tarefa ficou aberta, sem o caso sem materiais testado e sem e2e.

## Decisões

- Nenhuma decisão nova. Não houve passo "red": o código já existia; os testes novos passaram de primeira contra ele.

## Arquivos

- `src/ui/cards/BlacksmithFields.test.tsx`: teste do refino sem materiais ("Materiais não definidos", sem a nota).
- `tests/e2e/editor/card-form.spec.ts`: e2e na prévia da carta (Espada Curta: "[Refino] Até +N", nota alinhada à direita; Armadura do Guardião: [Efeitos] com `ma-section-title`, sem `term`).
- `docs/SPEC-FRONTEND.md`: T-278 `[x]`, versão 2.81.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/lab/editor` → Coleção de Teste → Espada Curta.

## Checks

- `npx vitest run src/ui/cards/BlacksmithFields.test.tsx src/ui/CardFrame.test.tsx`: 70 passaram.
- `npx playwright test tests/e2e/editor/card-form.spec.ts -g "REQ-272|REQ-263"`: 6 passaram.
- `npm run typecheck`, ESLint nos arquivos alterados e `client-guard --all`: limpos. Prettier aplicado.

## Backend

Nenhuma dependência.

## Commit sugerido

`test/t-278 refine without materials and equipment box titles e2e`
