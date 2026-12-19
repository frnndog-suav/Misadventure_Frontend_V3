# T-283 — Página da habilidade

2026-12-19 · FEAT-43 · REQ-274, REQ-276 · D-152 · horas: null

EditorPage abre AbilityEditorPage em /lab/editor/habilidades/nova e /lab/editor/habilidades/:abilityId. A página reúne descrição, titular, uso, números e custo, efeitos e restrições. Reutiliza ruleControls, a prévia de AbilityBlockView, useUnsavedGuard e o cliente da T-281. Mostra cartas em uso e as afetadas por CONTENT_INVALID. AbilityRestrictions consulta resumos de todas as coleções e detalhes das classes pelas opções de consulta de api/editor. A face e o popover exibem as especializações de uso. O filtro de equipamento fica no editor.

CardForm e GuidedList mostram os campos da habilidade juntos, sem navegação por etapas. A edição de habilidades embutidas em cartas permanece até a migração para referências. O seletor local atende à página. T-284 não iniciada.

## Verificação

Os e2e novos falharam inicialmente pela ausência do nome e de Ver cartas. O teste de face falhou sem o texto da especialização. Com MSW, o Chromium cobriu criação, rascunho, edição e publicação, prévia, troca para Inimigo, saída com alterações, classes e especializações, e recusa de alteração com Cartas afetadas. Ao desmarcar Cavaleiro após marcar Guerreiro no equipamento, a classe ficou em estado misto e Campeão continuou marcado. A restrição do equipamento não apareceu na prévia.

Em abilities, ability-page, card-form e card-rules, 58 de 59 passaram na rodada ampla com MSW. Após delimitar a ajuda de Elemento ao gatilho, passaram os sete cenários repetidos, incluindo a falha. Os três de lista e página passaram novamente após o ajuste de acessibilidade. Vitest passou em 344 de 345 na rodada conjunta. O teste de criação de coleção encontrou o formulário ainda aberto e passou ao repetir EditorPage inteiro (56 de 56). Também passaram typecheck, ESLint, Prettier e git diff --check. Vite encerrado e porta 5173 liberada.

## Impacto na fixture

A primeira execução usou a configuração de .env.development.local com MSW desligado. Antes da identificação do problema, os e2e de lista e página e parte dos testes de carta atingiram localhost:3333, contrato v1.111. Os testes publicaram rajada e fixture.forca e salvaram fixture.forca-sorte em rascunho. A rodada ampla foi interrompida. As leituras confirmaram esses registros, mas não permitem inventariar outras mudanças sem uma cópia anterior. Não houve restauração nem limpeza posterior dos dados reais. As recusas de cartas com habilidades embutidas são esperadas antes da migração para abilityIds.

Playwright agora solicita MSW e URL relativa ao iniciar o próprio Vite. Se reutilizar um servidor já aberto, vale a configuração daquela instância. Nas repetições foi conferido o MSW ativo com a API apontando para uma porta sem serviço. A validação integrada da FEAT-43 continua na T-287 e requer a fixture em estado conhecido.
