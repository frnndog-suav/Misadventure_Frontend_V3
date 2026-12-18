# 395 — T-273 · Usar habilidade amplificada

2026-12-17 · FEAT-42 · REQ-270 · D-148 · Horas em `null`.

`ProjectedAction` em `CombatPanel.tsx` usa a oferta do servidor nos dois fluxos. A escolha começa em zero e mudar as unidades limpa as cópias extras. O pagamento normal tem prioridade. A recusa mantém o formulário. `PartySession.tsx` fornece os membros ao relatório, que resolve a habilidade pelo equipamento ou montaria e usa `combatUpdateText.ts` para mostrar as unidades. Se a carta estiver indisponível, o registro conserva o ID.

## Verificação

- Falha inicial confirmada pela ausência do seletor. Passaram 11 testes selecionados de `CombatPanel.test.tsx` e `PartySession.test.tsx`, incluindo recusa, retorno a zero, cópia reservada e limite pagável zero com uso normal habilitado.
- Chromium com MSW, `tests/e2e/party/amplify.spec.ts` — em `party-combat-amplify`, duas unidades exigem s1 e s2 e o relatório mostra “Golpe Rúnico amplificada 2×”. Em `party-combat-prepare`, a oferta automática de `combatFixtures.ts` envia uma unidade sem pagamento extra no pedido e preserva os custos normais.
- TypeScript e ESLint dos arquivos afetados passaram. Validação real da FEAT-42 pendente. Retomada em T-274.
