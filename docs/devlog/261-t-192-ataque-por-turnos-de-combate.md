# 261 — Ataque por turnos de combate próprios na arma

**2026-12-06 · T-192 · REQ-194 · Horas da sessão `null`**

O modal de habilidades de equipamento ganhou a opção **Adicionar Ataque por turnos de combate próprios**. Ela aparece só para habilidade executável direcionada, de alvo próprio e com momento de uso «Em combate», o contexto comprovado pelo devlog 172 do backend. A opção acrescenta ao fim da lista um efeito sem gatilho e sem custo, com `modifierFlat` +2 em `attack`, duração `forOwnCombatTurns` de 2 turnos e marca `buff`. O bônus e os turnos são editáveis. O texto gerado, por exemplo «Ataque +2 por 2 turnos de combate próprios.», acompanha os valores enquanto não for alterado à mão, inclusive depois da reabertura.

Em `src/lab/editor/ruleControls.tsx`, o componente `GuidedAttackFields` segue o padrão da Defesa guiada. Ele reconhece o efeito pela forma completa (sem gatilho, sem custo, uma única mudança de Ataque, `forOwnCombatTurns` e marca `buff`) e não toca nos demais efeitos. O cliente não mudou, porque `playerStatusSchema` já aceita marca, duração e `remaining`. O CONTRATO v1.67 não mudou.

**Verificação.** A regressão em `src/lab/editor/CardForm.test.tsx` falhou primeiro pela ausência do botão. Depois, com MSW, confirmou:

- a ausência da opção em forma passiva, alvo oponente e momentos «Fora de combate» e «A qualquer momento»;
- os valores iniciais 2 e 2;
- o PUT com +3 por 1 turno e o texto no singular;
- a preservação de um efeito importado com duas ativações;
- a reabertura por novo GET com os valores salvos e o texto recalculado ao mudar os turnos.

Passaram os 140 testes do arquivo, a checagem de tipos, o ESLint dos arquivos alterados, o Prettier e a guarda de `src/`. Em `tests/e2e/editor/card-rules.spec.ts`, os cinco cenários REQ-194 passaram no Chromium com MSW ligado (`VITE_USE_MOCKS=true`, porque o `.env.local` desliga o MSW). O novo cenário cria a habilidade pelo teclado, aumenta os turnos com a seta e reabre o modal.

**Validação real pendente.** No Chromium, com MSW desligado, gravar pelo modal uma arma de teste com o efeito e reabri-la. Em combate solo, conferir `statuses[].remaining` 2 → 1 → ausente depois de cada `endCombatTurn` e o Ataque efetivo base + 2 → base + 2 → base. Como caso de borda, vencer o combate antes da expiração e conferir que o status sumiu.
