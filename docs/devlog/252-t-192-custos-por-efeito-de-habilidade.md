# 252 — Edição guiada dos custos por efeito de habilidade

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlog 245 e CONTRATO v1.67, §2.16 e FEATs 11, 13, 17 e 18.
- **Horas da sessão** `null`.

Na configuração de habilidades de equipamentos, encantamentos e montarias, o editor permite acrescentar, editar e remover custos guiados em cada efeito sem gatilho elegível para execução direta. A ajuda informa que o custo da habilidade é pago primeiro e que a falha no pagamento de um efeito omite aquele efeito.

| Opções guiadas | Evidência de execução |
| --- | --- |
| Gastar vigor, pagar ouro, doar vida e reduzir Pico | `payAbility` delega a `payEffectCosts`, que resolve quantidades fixas e fórmulas e atualiza o recurso correspondente. A redução de Pico usa o valor fixo quando presente e a porcentagem nos demais casos. |
| Descartar cartas aleatórias, descartar toda a mão ou descartar até um limite | `payAbility` seleciona as cartas elegíveis sem escolha manual e aplica os mínimos e filtros do custo. |
| Abdicar de equipamento aleatório | `payAbility` sorteia entre os espaços elegíveis conforme as inclusões e exclusões configuradas. |
| Descartar do topo ou do fundo e reembaralhar o descarte ou a mão | `payAbility` resolve a origem e o mínimo e move as cartas nesses quatro modos sem seleção manual. |

A inspeção de `Party.prepareAbilityEffects` confirmou o pagamento sequencial com `payment` indefinido, em Preparar e em combate, inclusive na liberação de uma habilidade canalizada. As formas passivas, os efeitos com gatilho e as habilidades inimigas ficam fora desse fluxo. Também ficam fora da autoria guiada o descarte e a abdicação manuais, a oferta de recursos e os dois modos que pedem escolher cartas para mover da mão. `consumeSelf` procura a carta de origem no inventário, enquanto a origem da habilidade direta é resolvida no equipamento em uso ou na montaria. Essas entradas importadas permanecem no payload.

`ruleControls.tsx` reutiliza os campos estruturados de custo e atualiza a lista do efeito selecionado. `CardForm.tsx` identifica o contexto de autoria e repassa os caminhos de validação. `CardForm.test.tsx` cobre a edição, adição e remoção no modal, a restrição de modos automáticos, o PUT e a reabertura via novo GET com MSW. O teste compara a habilidade completa, incluindo o custo da habilidade, o custo importado, a ativação e o efeito disparado.

**Verificação.** O teste do REQ-194 falhou inicialmente pela ausência da seção de custos por efeito. Passaram 232 testes em `CardForm.test.tsx`, `cardFormValues.test.ts`, `EditorPage.test.tsx` e `effects.test.ts`, além da checagem de tipos, do ESLint e do Prettier nos arquivos TypeScript alterados e de `git diff --check`.

**Cenário e caso de borda.** Em uma montaria de teste com habilidade própria em Preparar, configure um custo fixo de ouro na habilidade e um custo de vigor no primeiro efeito, que recupera vida. Mantenha um segundo efeito direto sem custo. Salve e reabra. O custo de ouro e o segundo efeito devem permanecer iguais. Em partida, com ouro e vigor suficientes, ambos os efeitos são processados. Com ouro suficiente e vigor insuficiente, o ouro é pago, a cura é omitida e o segundo efeito ainda é processado.

**Pendências.** O cenário de execução e reabertura com a API real permanece pendente. A cobertura mais ampla da T-192 continua aberta.
