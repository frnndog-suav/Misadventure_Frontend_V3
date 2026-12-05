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

## Validação com API real em 2026-12-05

Chromium com MSW desligado, API em `http://localhost:3333` e `GET /health` na versão 1.66. No Editor, os dois PUTs de `t192-healing.ponei` retornaram HTTP 200 com status `published`. Cada reabertura fez um novo GET HTTP 200 e mostrou o valor salvo. O custo ficou em `abilities[0].effects[0].cost`, com cura de 2 PV e `abilities[0].cost` vazio. Como a carta já estava publicada, o botão Publicar ficou desabilitado e o catálogo confirmou cada edição após o PUT.

Na partida `4db80e65-e0d8-4d1f-b1f7-288cfde466ad`, os dois usos de Descanso do Pônei em Preparar retornaram HTTP 200. Um novo GET da partida confirmou os valores abaixo.

| Rodada | Custo do efeito | PV antes → depois | Vigor antes → depois | PA antes → depois |
| --- | --- | --- | --- | --- |
| 2 | 11 Vigor | 17 → 17 | 10 → 10 | 3 → 3 |
| 3 | 3 Vigor | 17 → 19 | 10 → 7 | 3 → 3 |

O primeiro uso consumiu a disponibilidade da habilidade na rodada mesmo sem executar a cura. Encerrar a vez liberou a habilidade na rodada 3 com os mesmos PV, Vigor e PA. O segundo uso consumiu a disponibilidade da rodada e aplicou a cura e o débito esperados. A carta ficou publicada com custo de 3 Vigor. O Vite foi encerrado e a porta 5173 ficou livre. Horas da sessão `null`.

A cobertura mais ampla da T-192 continua aberta.
