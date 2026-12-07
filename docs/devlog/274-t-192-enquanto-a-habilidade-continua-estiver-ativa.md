# 274 — «Enquanto esta habilidade contínua estiver ativa» no modificador temporário

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

**Duração do efeito N** do efeito guiado dos devlogs 261 a 272 ganhou uma opção condicional, `whileAbilityActive`, depois de «Habilidades usadas». Texto gerado: «Ataque +2 enquanto a habilidade contínua estiver ativa.»

**Decisões (autor, 2026-12-07, devlog 245).**

- Só o modal filtra: a opção aparece quando a habilidade em edição (Direcionada, própria, em combate, de equipamento) **não** é a Contínua e **outra** habilidade da mesma carta tem a forma Contínua. Sem Contínua na carta, a lista segue com as dezenove durações.
- A opção grava `cardId` = id da própria carta (`context.cardId`, ou `coleção.slug` numa carta nova). Não há campo novo.
- Se o efeito já tem `whileAbilityActive` (carta reaberta), a opção continua na lista mesmo que a Contínua tenha sido removida, para não perder o valor.
- `whileSourceActive` segue fora do modal (o backend a recusa, devlog 273). O backend não muda; sem mudança de contrato nem de spec.
- A ajuda do modal ganhou a frase: vale enquanto a Contínua estiver ativa e termina com o combate.

**Código.** `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration` com `cardId`, `guidedBuffText`, filtro das opções, prop `abilityActiveCardId` em `AbilityControls` e `GuidedBuffFields`) e `src/lab/editor/CardForm.tsx` (`AbilityFields` calcula se há outra Contínua pelo índice do caminho; `EquipmentFields` recebe `cardId`).

**Testes.** Em `src/lab/editor/CardForm.test.tsx`: grava com `cardId` da carta, preserva a Contínua e reabre; e não oferece sem Contínua. O primeiro falhou antes (opção ausente). E2E de teclado em `tests/e2e/editor/card-rules.spec.ts` (cria Contínua e Direcionada, desce até a opção, reabre). Resultados: 159/159 em `CardForm.test.tsx`; 9/9 em `card-rules.spec.ts` (`VITE_USE_MOCKS=true`). Tipos, lint, guarda e formatação limpos.

**Limite conhecido.** Numa carta nova, trocar o identificador depois de escolher a opção deixa o `cardId` com o identificador antigo até reescolher a duração.

**Validação real.** Pendente: arma com Contínua e uma habilidade não contínua com `whileAbilityActive` (arranjo do devlog 184 do backend) criada pelo modal, gravada na API e jogada em combate.

**Commit sugerido.** `feat/t-192 add while ability active duration to combat buff`
