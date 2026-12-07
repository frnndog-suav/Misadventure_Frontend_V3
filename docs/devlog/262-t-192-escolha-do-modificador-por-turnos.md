# 262 — Escolha do modificador no bônus por turnos de combate próprios

**2026-12-06 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado do [devlog 261](261-t-192-ataque-por-turnos-de-combate.md) deixou de ser só de Ataque. No mesmo contexto (habilidade de arma direcionada, alvo próprio, em combate), o fieldset **Modificador por turnos de combate próprios** tem o botão **Adicionar modificador por turnos de combate próprios** e, por efeito, a lista **Modificador do efeito N** com Ataque, Defesa, Precisão, Esquiva, Celeridade, Perfuração e Reflexão, além de **Bônus do efeito N** e **Turnos de combate próprios do efeito N**. O padrão de criação continua Ataque +2 por 2 turnos. Trocar o modificador mantém o formato (sem gatilho, sem custo, `modifierFlat` com uma mudança, `forOwnCombatTurns`, marca `buff`) e o texto gerado passa a ser «<Nome> +N por M turnos de combate próprios.», enquanto não for editado à mão.

**Decisões.**

- Os nomes vêm do glossário (CONTRATO §2.3) via `termCatalog`: **Precisão** e **Esquiva**, não «Acerto» e «Evasão» como dizia o pedido e o texto do 245. O pedido mandava seguir o glossário.
- Renomeados em `src/lab/editor/ruleControls.tsx`: `guidedAttackText` → `guidedBuffText` (recebe o modificador), `guidedAttack` → `guidedBuff` (aceita os 7), `syncGuidedAttackText` → `syncGuidedBuffText`, `GuidedAttackFields` → `GuidedBuffFields`; legenda, botão e o rótulo «Bônus de Ataque» → «Bônus».
- Evidência: devlog 173 do backend, commit `5c4228d`, registrada no 245. CONTRATO v1.67 sem alteração.

**Testes.** O teste REQ-194 de `src/lab/editor/CardForm.test.tsx` foi ampliado (opções na ordem do glossário, troca para Defesa, PUT com `defense` e texto «Defesa +3 por 1 turno de combate próprio.», reabertura mostrando Defesa e texto recalculado) e falhou primeiro pela falta do botão. O e2e de `tests/e2e/editor/card-rules.spec.ts` troca o modificador pela seta e confere a reabertura.

**Checks.** `npm run typecheck`, ESLint dos três arquivos, `format:check`, guarda de `src/`: limpos. `vitest related` de `ruleControls.tsx`: 329 passaram. E2E `card-rules.spec.ts` com `VITE_USE_MOCKS=true`: 8 passaram.

**Commit sugerido.** `feat/t-192 add modifier choice for combat turn buff`

## Validação no Chromium com a API isolada

Em 2026-12-06, o `GET /health` de `http://localhost:3334` retornou 200 com contrato 1.66. A v1.67 só registra no histórico e não muda nada que este recorte use. O Vite rodou com `VITE_API_URL=http://localhost:3334` e `VITE_USE_MOCKS=false` passados na linha de comando, sem alterar arquivos `.env`, e com service workers bloqueados.

No modal da Fúria da arma `t192-defense-mxamiv37.furia`, o seletor **Modificador do efeito 1** mostrava Ataque. Ele foi trocado para Defesa, com **Bônus do efeito 1** 2 e **Turnos de combate próprios do efeito 1** 2. A carta foi salva por PUT (200) com o texto «Defesa +2 por 2 turnos de combate próprios.», sem gatilho, sem custo, `modifierFlat` com `{modifier:'defense', amount:2}`, `forOwnCombatTurns` de 2 turnos e marca `buff`. A reabertura em nova página fez GET (200) e mostrou Defesa, 2 e 2. A carta continuou publicada. A borda repetiu o fluxo com Precisão: PUT 200 com `accuracy`, texto «Precisão +2 por 2 turnos de combate próprios.» e reabertura mostrando Precisão.

Cada combate usou um save solo novo de Guerreiro na Vila do Porto. O save tinha Pico inicial 1, `.furia-alvo` (Alvo de 30 PV) como única carta do deck urbano e a arma equipada em Preparar. A tabela mostra `members[0].player` na resposta de cada ação.

| Save | Sequência | Valor efetivo e status |
| --- | --- | --- |
| `aa04d222-81ce-4d81-98ce-d927189b5f1d` | Defesa: início, Fúria, 1º e 2º `endCombatTurn` | Defesa 5 sem status → 7 com `buff` e `remaining` 2 → 7 com `remaining` 1 no ciclo 2 → 5 sem status no ciclo 3, com o combate aberto. |
| `d1a565ec-1f43-4b87-b271-9c0278241f95` | Precisão: início e Fúria | Precisão 45 sem status → 47 com `buff` e `remaining` 2. |

O recorte está validado na API real. No fim, a Fúria voltou a Ataque +2 por 2 pelo mesmo modal (PUT 200, reabertura com Ataque, 2 e 2), o estado do devlog 261. O deck urbano da Costa Velha voltou ao original, conferido por GET, e o Pico inicial voltou a 10. A API isolada continuou em execução, e o Vite foi encerrado. Nenhum código mudou.

**Commit sugerido da validação.** `docs/t-192 record modifier choice real api validation`
