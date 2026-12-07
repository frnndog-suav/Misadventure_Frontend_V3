# 276 — T-192 — Duração da habilidade Contínua no editor

**Data:** 2026-12-07 · **FEAT:** FEAT-13 / FEAT-37 (aditivo) · **REQ:** REQ-194 · **Contrato:** v1.75 (sem mudança) · **Horas da sessão** `null`

## Objetivo
Fechar o achado do devlog 274: o editor não criava a Contínua sozinho, porque não tinha campo de duração e gravava `duration: null`, recusado pela API. Segue o alinhamento acordado no CONTRATO v1.73 e validado na v1.75 (devlog 275).

## Decisões
- O recorte foi escolhido entre as lacunas abertas do devlog 245. É o único com formato já validado na API real e que destrava a criação de conteúdo que hoje só entra por PUT direto.
- Ao escolher a forma Contínua, a habilidade recebe `{ kind: 'forOwnCombatTurns', turns: 1 }`. Ao trocar para outra forma, `duration` passa a `null`.
- A lista «Duração da habilidade» tem só «Por N turnos seus» e «Por N ciclos de combate». O número é inteiro, no mínimo 1, e fica no campo «Turnos seus da habilidade» ou «Ciclos de combate da habilidade».

## Código
`src/lab/editor/ruleControls.tsx`: `ContinuousDurationFields`, mostrado quando a forma é Contínua; a troca de forma em `AbilityControls` define a duração.

## Testes
- `src/lab/editor/CardForm.test.tsx`: cria a Contínua, troca para ciclos 2, faz o PUT com `{kind:'forCombatCycles', cycles:2}`, reabre e confere; depois troca para Direcionada e faz o PUT com `duration: null`. O teste falhou antes, porque o campo não existia.
- `tests/e2e/editor/card-rules.spec.ts`: a mesma configuração só pelo teclado, com reabertura.

## Checks
Tipos, lint, guarda, formatação e `test:build` limpos. Os testes ligados a `ruleControls.tsx` passaram: 349 de 349 em 8 arquivos. O e2e de `card-rules.spec.ts` passou 10 de 10, com `VITE_USE_MOCKS=true` (o `.env.development.local` desta máquina aponta para a API real).

## API real
Não foi conferida nesta etapa, porque `http://localhost:3333` estava fora do ar. O formato gravado é o mesmo validado no devlog 275: 201 para as duas durações e 400 para `null` na Contínua.

## Dependência do backend
Nenhuma.

## Commit sugerido
`feat/t-192 add continuous ability duration to editor`
