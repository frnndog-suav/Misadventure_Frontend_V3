# 249 — Reabertura de habilidade legada de montaria

- **Data** 2026-12-04 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245, 247 e 248, com a implementação registrada no devlog 246.
- **Horas da sessão** `null`.

A edição guiada de cura imediata em Preparar fora de combate já estava disponível na habilidade direcionada ao próprio usuário da montaria. A etapa reforçou a regressão em `src/lab/editor/CardForm.test.tsx` e atualizou o índice do devlog.

O teste abre pelo Editor uma carta publicada com uma habilidade legada de dois efeitos. Altera somente a cura de 2 para 5 PV e confere no PUT os dois efeitos completos, incluindo o ganho de ouro na mesma ativação composta e a remoção de penalidades no segundo efeito. Após voltar à coleção, um novo GET alimenta a reabertura da carta. O modal mostra a cura de 5 PV e a descrição do segundo efeito. O teste acrescenta uma cura imediata de 4 PV à habilidade reaberta e verifica no segundo PUT que as duas entradas anteriores preservaram todos os campos e a ordem.

Com MSW, passaram 178 testes em `CardForm.test.tsx`, `cardFormValues.test.ts` e `effects.test.ts`. TypeScript, ESLint no teste alterado e `git diff --check` passaram. A execução em partida foi verificada no devlog 247. Esta etapa simulou a persistência do Editor com MSW. A T-192 segue aberta para os demais itens da auditoria do devlog 245.
