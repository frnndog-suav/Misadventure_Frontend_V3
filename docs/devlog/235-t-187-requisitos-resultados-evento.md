# 235 — T-187 — Requisitos e resultados de evento

- **Data** 2026-12-04 · **Spec** v1.75, REQ-190 · **Contrato** v1.58, §3, FEAT-12 (validada).
- **Retomada** Devlog 234 e planejamento 230.
- **Horas da sessão** `null`.

## Implementação

- `CardForm.tsx` explica como incluir, editar e reordenar requisitos descritivos. A conversão explícita para regras executáveis mantém os textos para o autor completar cada regra.
- `eventRuleControls.tsx` usa os esquemas do contrato para exibir os tipos de requisito, campos condicionais e passos ordenáveis de Coisa boa e Coisa ruim. Os passos podem aplicar efeitos, comprar, buscar ou conceder recompensas. Os efeitos oferecem controles de ativação, duração e marcação.
- `randomEvents.ts` expõe o esquema de requisitos por tipo. `cardFormValues.ts` mantém os dados executáveis estruturados no formulário e valida a lista antes de gravar. O formato descritivo, a ordem das regras, os desfechos executáveis vazios, o limiar de fuga e a escolha Sem fuga são preservados na ida e volta.

## Verificação

- Os dois primeiros testes de REQ-190 em `CardForm.test.tsx` falharam pela ausência de ajuda descritiva e de controles para regras executáveis. Depois da implementação, passaram os testes de orientação, composição com reordenação e gravação de uma carta executável recebida.
- Passaram 239 testes em cinco suítes do editor, da API do frontend e da apresentação de eventos. Dois cenários de evento passaram no Chromium com MSW. A instância do Vite foi encerrada e a porta 5173 ficou livre.
- TypeScript, ESLint e Prettier dos arquivos alterados e `git diff --check` passaram. As verificações desta etapa usaram MSW, sobre o contrato vigente.
- Caso de borda coberto. Abra Carroça na estrada e altere somente o título. Ao salvar, devem permanecer o requisito de duas Forças, as duas listas executáveis de passos vazias e o limiar de fuga padrão.
