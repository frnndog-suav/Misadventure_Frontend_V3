# 396 — T-274 · Amplificar no editor

2026-12-17 · FEAT-42 · REQ-271 · D-95 e D-148 · Horas em `null`.

O autor aprovou usar “Números e custo” no fluxo de quatro etapas do REQ-231. A spec 2.74 atualiza o REQ-271 e a T-274. Em `ruleControls.tsx`, habilidades executáveis de equipamento e montaria podem combinar até três custos por unidade e configurar Poder, efeitos e texto. A seção reutiliza os controles de efeitos diretos, sem gatilho nem custo próprio. Desligar Amplificar ou mudar a habilidade amplificada para Passiva limpa a configuração.

`cardFormValues.ts` inicia habilidades novas com `amplify: null` e preserva a ausência do campo em conteúdo legado intacto. `CardForm.tsx` valida os limites antes de avançar. A prévia usa o caminho já implementado no REQ-269.

## Verificação

- O teste inicial falhou pela ausência de Amplificar. `CardForm.test.tsx` cobre montaria, inimigo, Passiva, limite de três custos, ganho obrigatório e máximo de unidades. Seis unidades bloqueiam o avanço e cinco permitem continuar com ganho válido. Na recusa simulada, reabrir a habilidade associa a mensagem de `abilities.0.amplify.maxUnits` ao campo.
- Em `tests/e2e/editor/card-rules.spec.ts`, o Machado Rúnico recebe custo de um ouro, limite de duas unidades e +3 de Poder por unidade. O teste confere a prévia, o corpo do PUT e a confirmação de salvamento. A primeira execução encontrou o servidor indisponível com os mocks desligados. A verificação do editor foi refeita com MSW.
- Passaram 325 testes de CardForm, cardFormValues, cardFace e CardFrame e 58 e2e no Chromium com MSW (card-form, card-rules, amplify-face e party/amplify). O relatório do Playwright confirmou sucesso sem falhas, apesar do código 1 do pipeline do PowerShell. TypeScript, ESLint, Prettier e git diff --check passaram. Vite encerrado e porta 5173 liberada.

Validação real pendente na T-275, conforme CONTRATO v1.105 §FEAT-42. A revisão do conteúdo fica para a T-276.
