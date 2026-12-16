# T-259 — Estabilizar o e2e do carrossel de inimigos

- Data: 2026-12-16
- Horas: null
- REQ-254 (spec 2.53)

## O que mudou

- Só teste: `tests/e2e/editor/combat-card.spec.ts`, "REQ-254: carrossel de inimigos… Vigor alinhado". Nenhum código de produção mudou.
- **Causa confirmada:** com o arquivo inteiro, 2 falhas em 10 repetições, sempre em `vigorIcon.x - defenseIcon.x` (2 e 3px), depois de o `expect.poll` já ter passado. A espera passava no meio do deslize do carrossel, e as medidas lidas depois dela pegavam os ícones ainda se movendo.
- **Correção:** uma função `measure` lê Defesa, Vigor e a linha do Vigor numa só passagem (`getBoundingClientRect`); o `poll` espera duas leituras seguidas iguais, e todas as verificações usam essa leitura estável. A tolerância de 1px ficou igual.

## Testes

- Arquivo inteiro com `--repeat-each=10`, duas vezes: 110/110 e 110/110.
- Prova de que o teste ainda pega o erro: com `margin-left: 3px` temporário no Vigor do inimigo (`CombatEventFace.css`, revertido), o teste falha na verificação de `x`.

## Checks

format, lint do arquivo e e2e de `editor/combat-card.spec.ts` verdes.

## Commit sugerido

`test/t-259 stabilize enemy carousel e2e measurement`
