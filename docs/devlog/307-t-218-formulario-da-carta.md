# 307 — T-218: formulário da carta

**Data:** 2026-12-09 · **Spec:** v2.08 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-224: formulário da carta em coluna única, com a "Arte" dentro dele, prévia fixa ao vivo à direita, campos gerais do equipamento juntos (Encantamento por último) e "?" com README e exemplo.

## O que foi feito
- `src/lab/editor/CardPreview.tsx` e `CardPreview.css`: prévia (`aside` "Prévia da carta", `position: sticky`) com `toInput` + `inputToCard` + `cardSchema` e `FramedCard`; incompleto, mostra um aviso.
- `src/lab/editor/CardForm.tsx`: layout `lab-card-detail` com a seção "Carta" e a prévia lado a lado (a prévia fica fora da região "Carta"); a "Arte" entrou no `<form>` antes dos campos do tipo; equipamento reordenado (geral → Habilidades → Efeitos → Refino → Encantamento); "?" em Pico mínimo, Restrição de classe, Bloqueia escudo, rascunho e publicação.
- `src/lab/editor/cardFormValues.ts`: `inputToCard` devolve `Record<string, unknown>` (precisa de objeto para o spread).
- `src/lab/editor/EditorPage.css`: formulário e fieldsets internos em coluna única; prévia ao lado a partir de 60rem.
- `vitest.config.ts`: processa `CardPreview.css` (o teste lê a regra `sticky`).
- e2e: `card-form-review.spec.ts` (REQ-192 agora confere a arte na coluna do formulário e a prévia sticky ao lado/abaixo) e novo teste em `card-form.spec.ts`.

## Decisões
D-113.

## Testes
`CardForm.test.tsx` (6 testes REQ-224); e2e `card-form-review.spec.ts`, `card-form.spec.ts`.

## Problemas
- Sem Python na máquina; edições com Edit e Node. Os arquivos estão em CRLF, então `replace` de várias linhas no Node não casa: usar o Edit.
- O `.env.development.local` do autor tem `VITE_USE_MOCKS=false`; os e2e rodaram com `VITE_USE_MOCKS=true` na linha de comando.
- `Ajuda: Salvar rascunho` / `Ajuda: Publicar` quebravam ~30 e2e (nome parcial do Playwright acha dois botões); os "?" se chamam "Ajuda: rascunho" e "Ajuda: publicação".
- `card-enlarge.spec.ts` (REQ-168) já falhava antes desta tarefa; não foi tocado.
- Primeiros testes de cada rodada do Playwright às vezes falham por partida a frio do MSW; repetidos, passam.

## Checks
format, lint, guarda, typecheck, unitários afetados (9 arquivos, 392 testes), e2e `tests/e2e/editor` (51 de 53 nas especificações tocadas, restante instável/preexistente como acima).

## Commit sugerido
`feat/t-218 card form column with live preview and help`
