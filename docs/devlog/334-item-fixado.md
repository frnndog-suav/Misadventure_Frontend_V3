# REQ-167 — Animação do item fixado

- Data 2026-12-13
- Horas da sessão `null`

O critério aprovado em `docs/SPEC-FRONTEND.md` usa a seleção existente da mesa. Em `EditorPage.css`, o fundo gira em 60 s e cobre a diagonal interna. A arte pulsa de 100% a 108% e volta em 12 s. A moldura fica parada. Sem mudança de contrato.

Em `tests/e2e/editor/card-table.spec.ts`, a falha inicial confirmou a ausência de rotação. A primeira implementação deixou o fundo menor que a diagonal e foi corrigida. Os três testes passaram em Chromium com MSW. ESLint do teste passou.

Para revisar, passe o ponteiro sobre um item com arte e clique. Só o clique inicia os efeitos. Confira os cantos durante o giro e pressione Esc para interromper ambos. Com movimento reduzido, a seleção continua disponível e a carta fica estática.
