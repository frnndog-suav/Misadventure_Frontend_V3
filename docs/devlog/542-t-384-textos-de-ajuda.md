# 542 — Revisão dos textos de ajuda (fim da T-384)

2026-12-29 · T-384 · REQ-345, REQ-360, REQ-361, REQ-362 · SPEC-FRONTEND v2.201 · CONTRATO v1.179 · ROADMAP v1.150 · status: aguardando revisão

## Objetivo

Deixar os textos de ajuda de acordo com as regras que mudaram em 2026-12-28 (README B.34): Só recuperar, dicas dos objetivos, Reforço e Técnica de classe.

## O que mudou

| Onde aparece | Antes | Agora |
| --- | --- | --- |
| "?" de "Recuperar", no popover da zona (`actionCatalog.recover`) | três opções | acrescenta "ou não mexer nas cartas" |
| Campo "Dica" da Carta de Dimensão, no Editor | pedia um "texto vago" (regra AG4) | pede o tipo de zona ou perto de quê procurar, sem os nomes, com exemplo (AH4) |
| Dica do Reforço, no menu do inimigo | "o bônus de cada carta e mais o da dupla" | "o bônus de cada carta, o da quantidade e o da dupla" |
| Vigor (`termCatalog`, `resourceCatalog` e "Vigor inicial" no laboratório) | não citava a Técnica de classe | cita |
| Deck de atributos (`termCatalog`, `resourceCatalog`) | requisitos e custos | acrescenta que as cartas reforçam ataques |

## Decisões

- **Só os textos ligados à B.34 foram comparados com as regras.** Os demais já foram aprovados pelo autor e as regras deles não mudaram.
- **Sem números**, como na D-77: os valores mudam no laboratório.
- **Mantidos por estarem corretos:** os 14 valores do Reforço e da Técnica no laboratório, os quatro cartões do modal "Recuperar" e a ajuda das ações na carta de zona (`zoneActionHelp`).
- A redação é do agente e fica sujeita à revisão do autor (D-87).

## Problemas

- Fora do assistente em etapas, a ajuda de um campo do Editor é a descrição do campo, não um botão "?". O primeiro teste da "Dica" procurava o botão e foi corrigido.

## Arquivos

`src/ui/terms.ts`, `src/ui/resourceIcons.ts`, `src/ui/helpTexts.test.ts` (novo), `src/lab/configHelp.ts`, `src/lab/configHelp.test.ts`, `src/lab/editor/CardForm.tsx`, `src/lab/editor/CardForm.test.tsx`, `src/features/party/AttackBoost.tsx`, `src/features/party/CombatArena.test.tsx`, `tests/e2e/party/party-session.spec.ts`, `docs/SPEC-FRONTEND.md`, este devlog, o índice e `docs/devlog/tempo.html`.

## Como verificar

`npx vitest run src/ui/helpTexts.test.ts src/lab/configHelp.test.ts` e, com `VITE_USE_MOCKS=true npm run dev`:

- `/grupo/party-os-teimosos` → zona atual → "?" de "Recuperar"; ícone de Vigor no cabeçalho.
- `/grupo/party-combat-boost` → "Lobo Cinzento" → "Atacar" → termo "Reforço".
- `/lab/editor?colecao=fixture` → "Dimensão de Teste" → campo "Dica 1".
- `/lab/configuracoes` → "Vigor inicial".

## Checks

Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok. Unitários afetados: 1624 passaram. E2e com MSW, todas as áreas: 453 passaram.

## Backend

Nenhuma dependência nova. O contrato, o roadmap e o README não mudaram. O `paymentRestricted` (devlog 541) continua em aberto, fora desta tarefa.

## Commit sugerido

`fix/t-384 align help texts with current rules`
