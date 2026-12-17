# 391 — T-270 · Correções de leitura da carta de equipamento · 2026-12-17

REQ-268, D-147. Spec v2.68. README: AB3 (vulnerabilidade a elemento no jogador). Contrato sem mudança de forma.

Pedido do autor com 10 prints, guardados em [`docs/images/correcoes-carta-equipamento-2026-12-17/`](../images/correcoes-carta-equipamento-2026-12-17/) (`ponto001.png` a `ponto010.png`).

## O que mudou

- **Ponto 1:** ordem das caixas: classes, habilidades, Encantamento, Efeitos, Refino, flavor (`src/ui/CardFrame.tsx`).
- **Ponto 2:** o valor do modificador fica na frente do glifo (`z-index`), maior, em negrito e com contorno (`src/ui/CardFrame.css`).
- **Ponto 8:** o glifo de Esquiva é alto e estreito; a classe `modifier-icon__glyph--{modificador}` (`src/ui/ModifierIcon.tsx`) permite reduzi-lo a 55% só na coluna lateral.
- **Ponto 10:** "Bloqueia escudo" vira "Não pode ser usado junto com um escudo." na face e no popover.
- **Ponto 7:** a linha do título da habilidade mostra "Alvo: Você / Aliado / 1 oponente / Todos os oponentes", pelo `target` do contrato.
- **Ponto 5:** "N% a mais", "N% mais" e "N% menos" ganham a cor do `mark` (buff/debuff), como os números com sinal.
- **Pontos 3, 4, 5, 9:** termos novos em `src/ui/terms.ts`: `combatTurn`, `combatCycle`, os 17 elementos (descrição de README 16.2), `elementVulnerability` e `areaHalfDamage` ("metade do dano"). "usuário" saiu dos tooltips de Recarga e Alvo.
- **Pontos 3, 4, 6, 7 (textos do banco):** dados do backend. Foi gerado um pedido de reescrita para o backend, e `docs/PROMPT-GERACAO-DE-CARTAS.md` passa a pedir o sujeito pelo alvo, o número da cura, "metade do dano" com a base e "enquanto equipado".

## Como foi verificado

- Vitest: suíte inteira, 2071 verdes. A única falha, `src/lab/editor/EditorPage.css.test.ts` (REQ-236), já falhava antes desta tarefa (conferido com `git stash`).
- E2E `tests/e2e/editor/card-form.spec.ts` (REQ-263, 267, 268): 6 verdes, com `VITE_USE_MOCKS=true` na variável de ambiente, porque o `.env.development.local` do autor desliga o MSW.
- typecheck, lint, client-guard, format:check e test:build ok.
- Vitest no Windows: rodar a partir de `D:\` (maiúsculo). Com `d:\` o Vitest carrega duas vezes e nenhum teste roda ("failed to find the current suite").

## Pendente

- Reescrita dos textos no banco (Aviso de backend da FEAT da coleção) e `mark` nos efeitos passivos de equipamento.

## Commit sugerido

`fix/t-270 equipment card readability fixes`

Horas em `null`.
