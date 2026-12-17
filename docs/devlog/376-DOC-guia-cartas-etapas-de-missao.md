# DOC — Guia de geração de cartas: etapas de missão

- Data: 2026-12-16
- Status: concluída
- Spec 2.55 (sem mudança) · Contrato 1.95 (sem mudança)

## Objetivo

O autor tentou importar 9 missões de zona da coleção `123-123-123` geradas com o guia, e as 9 foram recusadas com `CONTENT_INVALID`. O gerador inventou `steps`, `kind`, `location.value`, `cardSlug`, `flavorText` e `originZone`, porque o guia só tinha exemplo de etapa `interaction`.

## Decisões

- O guia passa a descrever os campos de cada tipo de etapa (§8.2, regra "Missão"). A missão `recado` da §8.3 ganha uma etapa de cada tipo: `randomEvent`, `objectives` e `combatEvent`.
- A regra deixa claro que a etapa de combate leva os inimigos dentro dela e não aponta para uma carta de evento de combate. Para "vencer um combate qualquer", usa-se `objectives`.
- No JSON do autor, as 11 etapas de combate viraram `objectives` com `combatVictories: 1`, a pedido do autor. O arquivo corrigido não é versionado.

## Arquivos

- Alterado: `docs/PROMPT-GERACAO-DE-CARTAS.md` (regra de Missão na §8.2 e missão `recado` na §8.3).

## Como verificar

- `git diff docs/PROMPT-GERACAO-DE-CARTAS.md`.
- Importar o JSON corrigido no Editor.

## Checks

- `npx prettier --check docs/PROMPT-GERACAO-DE-CARTAS.md`: ok. Só documentação: nenhum teste foi rodado.

## Backend

- Nenhuma dependência.

## Commit sugerido

`docs/card generation guide quest stage examples`
