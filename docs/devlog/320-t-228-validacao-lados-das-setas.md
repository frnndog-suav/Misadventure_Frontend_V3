# 320 — T-228: validação dos lados das setas contra o backend real

**Data:** 2026-12-09 · **FEAT:** aditivo FEAT-06 / FEAT-31 · **Contrato:** v1.85 → v1.86 (`validado`) · **Roadmap:** v1.61

## Objetivo
Rodar os cenários do aditivo `ZoneCard.arrowSides` contra o backend real (`http://localhost:3333`, `test/fixtures/content`, health 1.85).

## Resultado (chamadas HTTP, script temporário no scratch)
- `fixture.stone-bend` 2/corner/[north,east]; `whispering-grove` straight/[north,south]; `old-mine` 1/null/[north]; `gray-harbor` null/4 lados.
- Criar zona `["east","west"]` + `straight` → 201; leitura igual.
- `["east","south"]` + `straight`, e `null` com 2 lados (D-196 h do backend) → 400 `arrowSides`, «A forma das setas não combina com os lados marcados.»
- 3 setas com 2 lados → «Marque um lado para cada seta.»; repetidos e fora de ordem → «Use norte, leste, sul e oeste, sem repetir e nessa ordem.»; Urbana com 3 → «Zona Urbana tem setas nos quatro lados.» (junto com o erro de `connectionArrows`).
- Sem `arrowSides` → 400 em `arrowSides` (a mensagem vem do validador genérico do backend, em texto técnico; não bloqueia: o editor sempre envia o campo).
- Export traz `arrowSides`; import de zona antiga `corner` sem o campo → `["north","east"]`.
- Coleções temporárias `t228-val` e `t228-imp` apagadas (204).

## Não rodado
Telas do editor com MSW desligado (os e2e passaram com MSW na entrada 319).

## Commit sugerido
`docs/t-228 arrow sides validated`
