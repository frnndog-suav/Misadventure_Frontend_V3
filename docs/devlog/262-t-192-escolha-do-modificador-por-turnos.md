# 262 — Escolha do modificador no bônus por turnos de combate próprios

**2026-12-06 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado do [devlog 261](261-t-192-ataque-por-turnos-de-combate.md) deixou de ser só de Ataque. No mesmo contexto (habilidade de arma direcionada, alvo próprio, em combate), o fieldset **Modificador por turnos de combate próprios** tem o botão **Adicionar modificador por turnos de combate próprios** e, por efeito, a lista **Modificador do efeito N** com Ataque, Defesa, Precisão, Esquiva, Celeridade, Perfuração e Reflexão, além de **Bônus do efeito N** e **Turnos de combate próprios do efeito N**. O padrão de criação continua Ataque +2 por 2 turnos. Trocar o modificador mantém o formato (sem gatilho, sem custo, `modifierFlat` com uma mudança, `forOwnCombatTurns`, marca `buff`) e o texto gerado passa a ser «<Nome> +N por M turnos de combate próprios.», enquanto não for editado à mão.

**Decisões.**

- Os nomes vêm do glossário (CONTRATO §2.3) via `termCatalog`: **Precisão** e **Esquiva**, não «Acerto» e «Evasão» como dizia o pedido e o texto do 245. O pedido mandava seguir o glossário.
- Renomeados em `src/lab/editor/ruleControls.tsx`: `guidedAttackText` → `guidedBuffText` (recebe o modificador), `guidedAttack` → `guidedBuff` (aceita os 7), `syncGuidedAttackText` → `syncGuidedBuffText`, `GuidedAttackFields` → `GuidedBuffFields`; legenda, botão e o rótulo «Bônus de Ataque» → «Bônus».
- Evidência: devlog 173 do backend, commit `5c4228d`, registrada no 245. CONTRATO v1.67 sem alteração.

**Testes.** O teste REQ-194 de `src/lab/editor/CardForm.test.tsx` foi ampliado (opções na ordem do glossário, troca para Defesa, PUT com `defense` e texto «Defesa +3 por 1 turno de combate próprio.», reabertura mostrando Defesa e texto recalculado) e falhou primeiro pela falta do botão. O e2e de `tests/e2e/editor/card-rules.spec.ts` troca o modificador pela seta e confere a reabertura.

**Checks.** `npm run typecheck`, ESLint dos três arquivos, `format:check`, guarda de `src/`: limpos. `vitest related` de `ruleControls.tsx`: 329 passaram. E2E `card-rules.spec.ts` com `VITE_USE_MOCKS=true`: 8 passaram.

**Validação real.** Não feita nesta etapa (opcional, API isolada em `http://localhost:3334`).

**Commit sugerido.** `feat/t-192 add modifier choice for combat turn buff`
