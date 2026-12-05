# 260 — Defesa de passiva inimiga por histórico elemental

**2026-12-05 · T-192 · REQ-194 · Horas da sessão `null`**

O modal de habilidades de inimigo ganhou a opção **Adicionar Defesa por histórico elemental** para passivas de alvo próprio em combate. Ela acrescenta +4 de Defesa, com bônus editável, e explica que a condição começa no primeiro uso elemental do próprio inimigo e deixa de valer se o histórico do combate incluir um uso sem elemento ou de outro elemento.

Em `src/lab/editor/ruleControls.tsx`, a autoria reaproveita o controle da Defesa por contagem de vivos. O efeito usa `whileUsedAbilitiesSameElement`, custo vazio, um `modifierFlat` em `defense`, duração `immediate` e marca nula, conforme o CONTRATO v1.67 §2.16 e a evidência de domínio do devlog 056 do backend.

`src/lab/editor/CardForm.test.tsx` confirmou com MSW os PUTs com +4 e +5, novo GET e reabertura com o valor editado, preservando integralmente um efeito importado com duas ativações. A regressão de contagem de vivos também passou. Em `tests/e2e/editor/card-rules.spec.ts`, passaram os dois cenários de teclado no Chromium com MSW ligado, incluindo foco por Tab, criação por Enter, ajuste por seta e reabertura do modal. Typecheck e ESLint dos arquivos de código alterados passaram.

Pendência na API real: criar a carta pelo modal e conferir Defesa efetiva 4 depois de um uso próprio de Fogo e 0 no controle com uso sem elemento. Como caso de borda, conferir a queda de 4 para 0 se o mesmo inimigo usar outro elemento no mesmo combate.
