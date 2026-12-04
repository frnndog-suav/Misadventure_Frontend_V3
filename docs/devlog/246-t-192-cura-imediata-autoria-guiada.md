# 246 — Cura imediata na autoria guiada

- **Data** 2026-12-04 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlog 245, com a revisão do backend registrada no devlog 171.
- **Horas da sessão** `null`.

`CardForm.tsx` habilita o controle de cura para habilidades de montaria. Em `ruleControls.tsx`, a habilidade Direcionada, com alvo Próprio usuário e momento Fora de combate, permite adicionar um efeito `heal` com duração `immediate`, sem marca, gatilho ou custo próprio. Alterar os PV de uma cura importada preserva as outras ativações e os demais efeitos da habilidade.

Em `eventRuleControls.tsx`, os passos de êxito e revés de evento aleatório oferecem Curar quando a duração é imediata e a marca é nula. Com uma cura nessa configuração, a duração e a marca ficam fixas e a ajuda explica quando ela se aplica. A edição de desfechos de combate continua em JSON, inclusive para curas importadas em vitória e derrota.

## Verificação

Os dois testes iniciais do REQ-194 falharam pela ausência do controle de montaria e pela duração ainda editável no evento. Após a implementação, passaram 178 testes em `CardForm.test.tsx`, `cardFormValues.test.ts` e `effects.test.ts`. TypeScript, ESLint e Prettier passaram nos escopos verificados.

Os cenários de autoria com MSW cobrem o PUT e a reabertura das cartas. Na montaria, a cura importada passa de 2 para 5 PV, preservando o ganho de ouro no mesmo efeito e a remoção de penalidades no efeito seguinte. Uma nova cura de 4 PV também reaparece. No evento aleatório, a cura importada de 2 PV passa a 6 PV e preserva o ganho de ouro, enquanto os novos passos de êxito e revés reaparecem com 3 PV, duração imediata e marca nula. Em combate, a alteração do título conserva os passos importados de vitória e derrota.

A verificação desta etapa foi de autoria e persistência simulada. A execução em partida e a validação contra a API real não foram repetidas. As combinações sem evidência de execução ou expiração, incluindo a expiração de `untilEventPhaseEnd` e `untilEventEnd` em desfechos de combate, seguem pendentes no devlog 245. A T-192 permanece aberta.
