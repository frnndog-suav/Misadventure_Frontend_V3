# 264 — «Até fazer um ataque» no modificador temporário

**2026-12-06 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado dos devlogs 261 a 263 ganhou a quarta opção da lista **Duração do efeito N**: **Até fazer um ataque** (`untilAttackMade`), sem campo de quantidade. O texto gerado, enquanto não editado à mão, fica «Ataque +2 até fazer um ataque.». Ao trocar dela para ciclos ou turnos, a quantidade volta a 2.

**Decisões.**

- Evidência: devlog 175 do backend, registrada no 245. CONTRATO v1.67 sem alteração. O ataque que consome o status usa o bônus; erro e vitória também consomem.
- A ajuda deixou de afirmar «Sempre termina junto com o combate»: o backend só provou isso para as três durações anteriores. Agora diz que, com as três primeiras, termina junto com o combate.
- `untilAttackMissed` e `untilDamageTaken` seguem fora do modal até a decisão do autor sobre a divergência do 245.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, ajuda).

**Testes.** Novo REQ-194 em `src/lab/editor/CardForm.test.tsx` («grava a duração até fazer um ataque sem quantidade e reabre»): sem campo de quantidade, texto gerado, PUT com `{kind:'untilAttackMade'}`, reabertura e volta a ciclos com 2. O teste do 263 passou a esperar as quatro opções. Ambos falharam primeiro pela opção ausente. O e2e de teclado de `tests/e2e/editor/card-rules.spec.ts` desce até a nova opção e confere a reabertura.

**Validação real.** Pendente: gravar pelo modal e conferir, em combate solo, Ataque base + 2 com `remaining` nulo depois de `useAbility` e base sem status depois do ataque básico.

**Commit sugerido.** `feat/t-192 add until attack made duration to combat buff`
