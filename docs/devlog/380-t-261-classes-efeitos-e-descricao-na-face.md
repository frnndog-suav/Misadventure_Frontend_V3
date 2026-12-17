# T-261 — Classes, efeitos e descrição na face

- Data: 2026-12-17
- Horas: null
- REQ-263, D-144 (spec 2.56 → 2.57)

## Objetivo

Tornar a face das cartas mais legível: uma frase clara para a restrição de classe, efeitos sem "[Buff]/[Debuff]" com o valor colorido e a descrição da habilidade de volta.

## Decisões (com o autor, 2026-12-17)

- O refino continua dando bônus só ao modificador principal (README 25.2). Não há mudança de regra.
- Frase de classes no singular ou no plural. Sem restrição, a frase não aparece.
- Efeitos com `mark` (buff ou debuff): o rótulo sai e cada número com sinal fica verde no buff e vermelho no debuff, em todas as cartas.
- A descrição da habilidade volta em todas as cartas com habilidade.
- Correções no texto do REQ-263 feitas durante a tarefa (spec 2.57):
  - "[Buff]/[Debuff]" vem do `mark` do efeito da carta. A polaridade "[Positivo]/[Negativo]" dos efeitos de zona não muda (era o combinado; o texto do REQ citava "polaridade" por engano).
  - Os nomes das classes não são termos do glossário: só "classe/classes" ganha destaque.

## O que mudou

- `src/ui/cards/cardFace.ts`:
  - novo campo `effects` (`FaceEffect`: texto + tom) para equipamento, item e montaria;
  - `effectText` fica com as demais linhas (bloqueio de escudo, coleta);
  - `classRestrictionText` monta a frase de classes;
  - zona e dimensão seguem com `effectLine`.
- `src/ui/CardFrame.tsx`:
  - `FaceEffectLines` pinta os números com sinal (`.ma-effect-value--buff` / `--debuff`);
  - `AbilityBlockView` mostra `p.ma-ability-text` abaixo do título.
- `src/ui/CardFrame.css`: cores do valor (verde `#7ee08a`, vermelho `#ff8a7a`) e o parágrafo da descrição.
- Testes:
  - novos em `cardFace.test.ts` e `CardFrame.test.tsx`, e e2e em `tests/e2e/editor/card-form.spec.ts`;
  - alinhados ao REQ-263 (antes exigiam a descrição fora da face, pelo REQ-243): `CardFrame.test.tsx` e `TermText.test.tsx`.

## Como verificar

- `npx vitest related --run src/ui/CardFrame.tsx src/ui/cards/cardFace.ts`: 1218 passaram.
- E2E do editor com MSW: 128 passaram.

## Problemas

- O servidor do autor na porta 5173 roda sem MSW, e o Playwright o reaproveita. Os e2e rodaram num servidor separado na porta 5174, com `VITE_USE_MOCKS=true`, usando uma configuração temporária fora do repositório.
- Numa das três rodadas dos unitários, um teste falhou uma vez e não se repetiu (intermitente; o nome não ficou registrado).
- Para a T-263: o e2e "REQ-232: a tabela de materiais se ajusta ao conteúdo, sem esticar" contradiz o novo critério (tabela na largura toda) e será alinhado lá.

## Backend

- Nenhuma dependência.

## Commit sugerido

`feat/t-261 class sentence colored effect values and ability text`
