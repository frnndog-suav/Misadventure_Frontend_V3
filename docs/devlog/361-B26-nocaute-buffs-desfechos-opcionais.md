# B.26 — Nocaute encerra buffs temporários e desfechos opcionais no combate

- ID: README B.26 (AA1, AA2); spec REQ-255, REQ-256, D-137, D-138, T-252, T-253
- FEAT: FEAT-13, FEAT-20 (aditivo de contrato)
- Data: 2026-12-16
- Status: implementado (BE) (CONTRATO 1.94, 2026-12-16); validação parcial, T-252 liberada
- Spec: v2.47 · Contrato: v1.92 (aditivo `proposto`) · README: B.26

## Objetivo

A coisa ruim "Remova seus efeitos positivos" era ambígua: o texto lembrava a polaridade de efeitos de zona, e a regra (README 13.6) não dizia se os passivos de equipamento eram afetados nem até quando. O autor decidiu tornar isso regra do nocaute e liberar a coisa ruim para outros efeitos.

## Decisões

- Todo nocaute, de qualquer origem, encerra os buffs temporários (status `buff`). Ficam debuffs, passivos de cartas em jogo, efeitos de classe e especialização, de zona e de dimensão e estados de regra. Ordem: depois das penalidades da coisa que nocauteou, antes da perda de Pico (README 20.2, item 4). *(Autor: todo nocaute, só buffs, só temporários; ordem deixada ao agente.)*
- Coisa boa e coisa ruim do evento de combate ficam opcionais (README 14.1). Forma "sem desfecho": `text: ""` e `steps: []`. Evento aleatório não muda.
- Ícones compostos do canto da carta de combate: selo sobreposto (D-138). Planejado em T-253.

## Arquivos

- `docs/README.md` (13.6, 14.1, 20.2, Apêndice B.26, cabeçalho de revisão)
- `docs/CONTRATO.md` (v1.92, aditivo FEAT-13 / FEAT-20, histórico)
- `docs/SPEC-FRONTEND.md` (v2.47, REQ-255, REQ-256, D-137, D-138, T-252, T-253)
- `docs/PROMPT-GERACAO-DE-CARTAS.md` (base v1.92, §6.3 e regras de desfecho)
- `02_eventos_combate.json`: 33 coisas ruins sem o passo `removeBuffs` e sem o trecho "Remova seus efeitos positivos."; 20 ficaram vazias.

## Como verificar

- `grep -c "removeBuffs\|positivos" 02_eventos_combate.json` → 0.
- README 20.2 tem 5 itens; o quadro do solo cita os itens 1, 3, 4 e 5.

## Backend

Precisa do aditivo da CONTRATO 1.92: remover `statuses` `buff` em todo nocaute e aceitar desfechos vazios no combate. Até lá, importar `02_eventos_combate.json` falha nas 20 cartas com coisa ruim vazia. T-252 depende disso; T-253 não.

## Commit sugerido

`docs/knockout clears temporary buffs and optional combat outcomes`

Retorno 2026-12-16: o backend marcou o aditivo como `acordado` na v1.93, sem mudar o formato e sem migração (`content/base` e `test/fixtures/content` não têm `removeBuffs` na coisa ruim de combate). A T-252 segue bloqueada até o `implementado (BE)`.

Retorno 2026-12-16 (CONTRATO 1.94, `implementado (BE)`, SPEC-BACKEND T-195): conferências HTTP contra o backend real (`http://localhost:3333`, coleções temporárias `b26-val` e `b26-imp`, apagadas no fim):

- `combatEvent` com `badOutcome: { "text": "" }` → `201`; publicar → `200`. Com os dois desfechos `{ "text": "", "steps": [] }` → `201`. O export devolve `{"text":""}`.
- `badOutcome` com `text` vazio e passos → `400 CONTENT_INVALID`, `badOutcome.text`, «Texto obrigatório quando há passos.»; o mesmo em `goodOutcome.text`.
- Import com desfecho vazio → `201` (`cardCount: 2`); import com `text` vazio e passos → `400`, `cards.0.card.badOutcome.text`.
- `GET /health` responde `contractVersion: "1.89"`, não 1.94.

Não rodado: os cenários de nocaute (buff no combate, `loseLife` de evento, grupo), que pedem uma partida conduzida até o nocaute, e os de tela (bloco vazio escondido, erro no campo), que são da T-252, ainda não feita. A seção não está `validado`; a validação fecha na T-252.
