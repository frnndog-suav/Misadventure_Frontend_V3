# 197 — Abas e barra fixa do laboratório

- **Data:** 2026-12-02 · **Spec:** 1.55 → 1.56 (REQ-161, REQ-163, D-80) · **Contrato:** sem mudança (v1.44)

## Objetivo
Dividir o `/lab` em seis abas ("Valores do jogo", "Comportamento", "IA", "Catálogo", "Doação", "Componentes"), com o estado em `?aba=`, marcadores "•"/"!" nas abas de configuração e "Salvar"/"Restaurar padrões"/status numa barra fixa no rodapé. Os campos ainda sem grupos, busca e ajuda (T-155).

## Decisões
- Abas WAI-ARIA em `LabLayout` (`src/lab/LabPage.tsx`): `useSearchParams` com `replace`; setas, Home e End; `tabIndex` só na ativa. Nome acessível da aba com ", com alterações" / ", com erros"; o símbolo é `aria-hidden`.
- O único `<form>` fica na barra (`section` "Configuração", classe `lab-bar`, `position: sticky; bottom: 0`) e os campos dos painéis se ligam a ele pelo atributo `form`. Motivo: a aba "IA" contém "Métricas da IA", que tem formulário próprio e não pode ficar aninhada. Registrado na D-80.
- Painéis de configuração sempre montados (`hidden`), para guardar edições; "Catálogo", "Doação" e "Componentes" montam só ao abrir (evita consultas desnecessárias).
- Marcadores: "Valores do jogo"/"IA" pelo texto digitado diferente do salvo e pelos erros de campo das suas chaves; "Comportamento" pelas chaves `reserveDeck`, `enemyAbilityPriorities` e `aiPlayerPriorities` no PATCH e pelos erros com esses caminhos.
- Testes alinhados ao novo layout: os de ordem (REQ-27 a REQ-47) procuram no painel "Valores do jogo"; os de "Comportamento", "IA", "Componentes", "Catálogo" e "Doação" abrem a aba pela URL ou por clique; o REQ-125 passa a conferir que as chaves ficam no painel "IA" (antes: depois das prioridades dos ajudantes).

## Arquivos
`src/lab/LabPage.tsx`, `src/lab/LabPage.css`, `src/lab/LabPage.test.tsx`, `tests/e2e/lab/lab.spec.ts`, `docs/SPEC-FRONTEND.md`.

## Verificação
- client-guard, typecheck, ESLint e Prettier limpos; unitários de `src/lab/`: 328 passaram.
- `npm run test:build`: "REQ-05 ok: o build de release não contém o laboratório."
- e2e `lab` + `editor` com `VITE_USE_MOCKS=true`: 75 passaram.

## Problemas
- O `.env.development.local` do autor tem `VITE_USE_MOCKS=false`; sem a variável no ambiente, o Playwright sobe o dev sem MSW e os e2e falham com "Servidor indisponível" (também no `main`). Rodar com `VITE_USE_MOCKS=true npx playwright test …`.

## Commit sugerido
`feat/lab tabs and fixed save bar`
