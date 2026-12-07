# 265 — «Até errar» e «até receber dano» terminam com o combate

**2026-12-06 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O devlog 245 registrou a divergência: no backend, a vitória não remove `untilAttackMissed` nem `untilDamageTaken` (`combatStatusesAfterEnd` não as inclui) e o status atravessa para o combate seguinte. O autor decidiu que as duas **terminam com o combate**.

**Decisões.**

- Regra do jogo, então começa no README: §17.2 item 6 passou a listar as três durações («até receber dano, até atacar ou até errar um ataque») e nasceu a decisão B.24 (Y1). Revisão do documento 2026-12-06.
- Spec 1.77 (linha no histórico). Sem mudança de contrato (v1.67).
- Frontend: nenhum código alterado. O modal continua sem as duas opções até o backend provar o comportamento (regra: só opções com execução comprovada, REQ-194). Depois entram como `untilAttackMissed` e `untilDamageTaken`, sem quantidade, no molde do devlog 264.
- Evidência pedida ao backend: vitória (e derrota, se aplicável) com o status ativo remove o status; o ataque que erra e o golpe que causa dano continuam removendo com o combate aberto.

**Testes.** Nenhum executado: só documentação. O 245 recebeu a nota da decisão.

**Commit sugerido.** `docs/t-192 until attack missed and damage taken end with combat`
