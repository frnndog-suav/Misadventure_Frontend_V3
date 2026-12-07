# 269 — Durações por habilidade no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

**Duração do efeito N** do efeito guiado dos devlogs 261 a 268 ganhou duas opções:

- **Até usar uma habilidade** (`untilAbilityUsed`), com o campo **Elemento da habilidade do efeito N**: «Qualquer habilidade» (grava `element: null`) ou um elemento do vocabulário do contrato. Textos: «Ataque +2 até usar uma habilidade.» e «Ataque +2 até usar uma habilidade de Fogo.»
- **Habilidades usadas** (`forAbilitiesUsed`), com o campo **Habilidades usadas do efeito N** (começa em 2 e grava `count`). Textos: «Ataque +2 durante as próximas 2 habilidades usadas.» e, com 1, «durante a próxima habilidade usada.»

**Decisões.**

- Evidência: devlog 180 do backend (commit `78a8459`, 12 testes no REQ-194 de `random-event.test.ts`, 133/133), registrada no devlog 245. O CONTRATO v1.67 e a spec não mudaram.
- O uso que cria o bônus não o consome, por isso o texto diz «próximas». A ajuda do modal diz que as duas durações continuam depois do fim do combate, até serem consumidas (decisão do autor, 2026-12-07; README §13.4, diferente da B.24).
- O seletor de elemento usa a opção «Qualquer habilidade» e os elementos de `elementSchema`, com os rótulos de `elementLabels`. Escolha do autor: não cria valor novo.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, caminho e rótulo da quantidade, seletor de elemento, ajuda e comentário de evidência).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`, o teste de opções espera as onze durações. Há dois testes novos. O de `forAbilitiesUsed` cobre o campo com 2, o texto no singular e no plural, o PUT com `count: 3`, a reabertura e a troca para ciclos. O de `untilAbilityUsed` cobre o elemento vazio e o texto, a frase da ajuda, a escolha de Fogo, o PUT com `element: 'fire'`, a reabertura com Fogo e a volta a «Qualquer habilidade». Os três falharam primeiro. No e2e de teclado de `tests/e2e/editor/card-rules.spec.ts`, as setas descem até «Habilidades usadas», e a reabertura é conferida. Resultados: 149/149 no arquivo unitário e 8/8 em `card-rules.spec.ts` (`VITE_USE_MOCKS=true`). Tipos, lint e guarda limpos.

**Pendente.** Validação na API real: criar a carta com cada duração e consumir o bônus com um segundo uso de habilidade em combate.

**Commit sugerido.** `feat/t-192 add ability use durations to combat buff`
