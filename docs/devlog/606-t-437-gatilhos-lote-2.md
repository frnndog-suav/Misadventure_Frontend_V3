# 606 — T-437 — Gatilhos do lote 2 das especializações

2026-12-30 · aguardando revisão · SPEC-FRONTEND 2.252 · CONTRATO 1.201 · ROADMAP 1.172 · Horas `null`

## Entrega

- CONTRATO 1.201 recebido na íntegra. Com `targetId`, a prévia do Reforço inclui o bônus pelo tipo do alvo em `attack` e `boostedAttack`. Sem alvo, o bônus fica de fora. BoostStrip já exibe os valores recebidos.
- REQ-369 e D-210. Em `src/api/effects.ts`, `whileTargetEnemyType` aceita de 1 a 11 tipos do vocabulário e `onElementAbilityDamage` exige um elemento válido. Os dois têm nomes em português em `src/lab/editor/effectOptionHelp.ts` e continuam editáveis pelo JSON. As combinações permitidas ficam a cargo do backend.
- Em `src/mocks/classFixtures.ts`, catálogo separado com Clérigo, Mago, Monge e Feiticeiro. A resposta de teste mantém quatro especializações por classe e traz os cinco textos e sete efeitos do lote. O catálogo padrão de duas classes permanece igual.

## Verificação com mocks

Antes da implementação, cinco testes falharam por falta dos gatilhos, rótulos e catálogo. Depois, 112 testes passaram em seis arquivos (effects, newGame, attackBoost, specializationEffects, cardFormValues e specializationText). O cliente leu o catálogo via MSW. Os formulários de carta e classe preservaram os efeitos, inclusive os passivos `fleeTargetModifier` e `elementalAdvantageOverride`.

Em `tests/e2e/party/new-game.spec.ts`, dois testes REQ-324 passaram no Chromium. O cenário do lote substitui a resposta de classes no navegador. Em 1280 × 720, avançar de Identidade para Classe e selecionar as quatro classes. Conferir os cinco textos completos e Próximo sem rolagem. Para o erro, passar uma lista vazia de tipos ou elemento desconhecido ao cliente e conferir a recusa.

Lint, tipos e build de release com verificação de ausência do laboratório passaram. O build avisou sobre tamanho dos pacotes e tempo dos plugins. Sem suíte completa.

## Retorno

Cliente pronto para receber o conteúdo do lote 2. T-438 pendente da entrega do backend e da validação real. Sem acesso à API real nesta etapa.
