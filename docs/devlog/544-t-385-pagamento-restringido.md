# 544 — Recusa por pagamento restringido

2026-12-29 · T-385 · REQ-195 · SPEC-FRONTEND v2.202 · CONTRATO v1.181 · status: aguardando revisão

## Objetivo

Mostrar a mensagem do backend quando ele recusa uma ação com `ACTION_NOT_ALLOWED` e motivo `paymentRestricted`. Achado da validação da FEAT-53 (devlog 541), aprovado pelo autor como tarefa.

## Causa

O motivo está no contrato desde o complemento "Restrições de pagamento" (T-194), mas faltava em `actionNotAllowedDetails` (`src/api/parties.ts`). Os detalhes eram dados como fora do contrato, o erro virava genérico e a tela mostrava "Servidor indisponível. Tente novamente.". Reproduzido pelo teste do resumo do jogador antes da correção.

## O que mudou

- `src/api/parties.ts`: `paymentRestricted` entra nos motivos conhecidos.
- `src/features/party/PartySession.tsx`: o motivo entra no grupo sem texto próprio de `reasonText` e `vaultReasonText`. No grupo que devolve `error.message`, a mensagem sairia repetida.

## Decisões

- **Só o motivo é lido.** `costKinds` e `attributes` dos detalhes são ignorados, porque nenhuma tela os usa. Vantagem: um tipo de custo novo não derruba a mensagem. Desvantagem: uma resposta sem essas listas, fora do contrato, passa sem aviso. Se uma tela destacar os bloqueios, os campos entram no schema.
- **Sem texto do frontend:** a mensagem do backend já explica o bloqueio.

## Efeito a mais

Em grupos com ajudantes, o erro genérico não contava como recusa (`actionWasRefused`), e a ação ficava pendente para reenvio. Agora conta. Visto na leitura do código, sem teste próprio.

## Problemas

- Unitários afetados: 642 s, com os e2e e a revisão rodando em parte do tempo.
- Na rodada completa dos e2e, "REQ-258: vezes suas" (Editor) passou do limite de 30 s ao abrir a página, com outras suítes rodando. Isolado, passou 5 de 5. Causa provável: carga da máquina, não confirmada.

## Arquivos

`src/api/parties.ts`, `src/api/parties.test.tsx`, `src/features/party/PartySession.tsx`, `src/features/party/PartySession.test.tsx`, `src/features/party/HostSummary.test.tsx`, `tests/e2e/party/host-summary.spec.ts`, `docs/SPEC-FRONTEND.md`, este devlog, o índice (542 passa a concluída, já em commit) e `docs/devlog/tempo.html`.

## Como verificar

`npx vitest run src/api/parties.test.tsx src/features/party/HostSummary.test.tsx src/features/party/PartySession.test.tsx -t "REQ-195"` e, com `VITE_USE_MOCKS=true`, `npx playwright test tests/e2e/party/host-summary.spec.ts`.

## Checks

Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok. Unitários afetados: 1896 passaram (62 arquivos). E2e com MSW, todas as áreas: 453 passaram e 1 falhou por tempo (acima). Repetição dele e dos e2e do resumo: 20 de 20. Revisão do `spec-reviewer`: aprovada, sem bloqueantes.

Não testados com esse motivo: evento, combate, mercado, ferreiro e montaria (conferidos só na leitura do código). Não validado contra a API real.

## Backend

Nenhuma dependência nova. O contrato não mudou.

## Commit sugerido

`fix/t-385 show backend message for restricted payments`
