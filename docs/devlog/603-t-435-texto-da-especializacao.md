# 603 — T-435: texto da especialização nas fichas e na provação

**Data:** 2026-12-30 · SPEC 2.249 · CONTRATO v1.196 · ROADMAP v1.169 · aguardando revisão

## Objetivo

Mostrar o `description` da especialização na escolha da provação, no resumo do host, na ficha do host e na ficha do ajudante (REQ-370).

## O que mudou

- **`src/features/party/cardNames.ts`:** `specializationOf` acha a especialização no catálogo de classes. As quatro telas e `effectSourceName` usam a mesma busca.
- **`QuestPanel`:** o texto fica abaixo do botão "Aceitar provação".
- **`HostSummary`:** o texto fica na seção "Travas", abaixo da situação da trava.
- **`MemberState` (`PartySession.tsx`) e `HelperSheet`:** o texto fica logo abaixo da linha "Especialização:".
- Com `description: null`, nenhum elemento é criado.
- O texto aparece simples, sem termos destacados, como na etapa Classe do Novo jogo.

## Problemas

- **Ficha do ajudante:** em 1280 × 720, o texto do Espadachim jogava os recursos para outra linha e encolhia os equipamentos, cortando "Acessório". Em `HelperSheet.css`, a coluna de identidade agora cede largura e o texto quebra nela.

## Como verificar

- `npx vitest run src/features/party/specializationText.test.tsx --reporter=dot` (com `D:` maiúsculo no Windows).
- `npx playwright test tests/e2e/party/sheets.spec.ts --reporter=line --fully-parallel --workers=3`.
- Com o MSW, abrir `/grupo/fixture.quest-progress` e a ficha de Lia: o texto do Cavaleiro aparece abaixo de "Aceitar provação".

## Checks

Guarda, tipos, lint e build de release verdes. Unitários afetados: 434. E2E afetados: 7.

## Backend

Falta validar os oito cenários da FEAT-60 na API real (T-436), depois que o backend publicar os textos e os efeitos.
