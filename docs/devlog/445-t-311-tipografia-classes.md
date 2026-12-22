# 445 — T-311 — Tipografia por classe e cabeçalho da classe na Build

2026-12-21 · REQ-292 · D-162 · aguardando revisão

## Objetivo

Dar a cada classe uma fonte própria e a cada especialização uma variação dela; mostrar o nome da classe e os ícones dos atributos no topo da etapa Build.

## Decisões

- Fontes: 12 famílias OFL do Google Fonts, woff2 só latin, em `src/assets/fonts/` com o `OFL.txt` de cada uma (`<Fonte>-OFL.txt`). Fondamento tem também o itálico; Cinzel é variável (400–900). As outras só têm peso 400.
- `src/ui/classTypography.ts`: objeto `satisfies Record<PlayerClass, { font; specializations }>`, com as especializações indexadas por `id` dentro da classe, porque o mesmo `id` pode existir em classes diferentes (ex.: `guardian`). `classStyle` e `specializationStyle` devolvem `CSSProperties` (estilo inline); `id` desconhecido → estilo da classe.
- Variações usam só os tokens de cor existentes (`accent`, `focus`, `danger`, `text-muted`), itálico e `letter-spacing`; peso só onde a fonte tem (Cinzel). Proposta do agente (D-162).
- `@font-face` em `src/ui/classTypography.css`, importado pelo módulo.
- Cabeçalho (`ClassHeader` em `NewGameBuild.tsx`): `h2` com `classStyle`; grupo "Atributos de <classe>" com `AttributeIcon` (nome acessível e tooltip já existentes). Principais = `essential`/`high`; secundários = demais atributos das especializações; cada grupo na ordem de `attributeSchema`. Nova área `header` na grade de `.new-game__build`.

## Arquivos

- Novos: `src/ui/classTypography.ts`, `src/ui/classTypography.css`, `src/ui/classTypography.test.ts`, `src/assets/fonts/*` (13 woff2 + 12 licenças).
- Alterados: `src/features/party/NewGameClass.tsx`, `src/features/party/NewGameBuild.tsx`, `src/features/party/NewGame.css`, `src/features/party/NewGame.test.tsx` (2 testes), `tests/e2e/party/new-game.spec.ts` (1 e2e).

## Como verificar

- Unitários (de `D:\`): `npx vitest run src/ui/classTypography.test.ts src/features/party/NewGame.test.tsx`.
- E2E: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/new-game.spec.ts` (sem `npm run dev` aberto na 5173).
- Na tela: `/novo` → Classe → Guerreiro: nomes das especializações em Cinzel; Próximo → Build: "Guerreiro" grande no topo com os ícones.

## Problemas

O servidor de dev do autor na 5173 (ligado ao backend real) foi reaproveitado pelo Playwright (11 falhas sem relação). Uma config em outra porta esbarrou na trava do Vite (`vite:command-lock`). O autor parou o servidor; e2e 20/20.

## Checks

Vitest afetados 557/557; typecheck, lint, format:check, client-guard ok; `test:build` ok (13 woff2 no `dist/`, laboratório ausente); e2e `new-game.spec.ts` 20/20 com MSW.

## Backend

Nenhuma dependência: sem mudança de contrato nem do MSW.

Commit sugerido: `feat/t-311 class typography and build class header`
