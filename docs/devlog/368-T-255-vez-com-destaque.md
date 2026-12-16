# T-255 — "Vez" com destaque

- Data: 2026-12-16
- Horas: null
- REQ-258, D-140 (spec 2.51)

## O que mudou

- **Catálogo de termos (`src/ui/terms.ts`):** entrada `turn` (glossário do contrato §2.1, Vez = `turn`) com nome "Vezes suas" e as formas "Vez sua", "vez sua" e "vezes suas". Não há o nome solto "Vez", para não marcar "duas vezes" ou "na vez dele" (D-140). Tooltip aprovado pelo autor: "Conta as vezes de jogar de quem recebeu o efeito: ele dura esse número de vezes dessa pessoa."
- **Popover de informações (`src/ui/cards/parts.tsx`):** a coisa boa e a coisa ruim dos eventos eram texto puro no `RuleBlock` e não destacavam nenhum termo. O `RuleBlock` ganhou a opção `terms`, usada só pelos desfechos (`EventOutcomes`). Os outros `RuleBlock` continuam iguais. Consequência: "Rodada" e os demais termos do catálogo também passam a ser destacados nos desfechos do popover, como já eram na carta.
- O visualizador e a prévia do Editor já usavam `TermText` (`OutcomeBlock`) e passam a destacar "vezes suas" sem outra mudança.

## Testes

- Unitários: `TermText.test.tsx` (dois REQ-258: frase da captura do autor e casos sem destaque), `Term.test.tsx` (lista de ids do catálogo com `turn`).
- E2E `tests/e2e/editor/card-form.spec.ts`: REQ-258 com a coisa ruim de um evento de combate novo, conferindo o destaque e o tooltip na prévia e no popover "Ver informações da carta".

## Problemas

- Como na T-254, `.env.development.local` tem `VITE_USE_MOCKS=false`. O e2e foi rodado com `VITE_USE_MOCKS=true` no ambiente do comando, sem alterar o arquivo.
- Na primeira versão, o e2e pegou a falta do destaque no popover (o `RuleBlock` não usava `TermText`). Corrigido nesta tarefa.

## Commit sugerido

`feat/t-255 highlight turn term in card texts`
