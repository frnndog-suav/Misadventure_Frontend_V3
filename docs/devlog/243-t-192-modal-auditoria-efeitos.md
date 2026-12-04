# 243 — Modal e auditoria dos efeitos

- **Data** 2026-12-04 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 237 e 242.
- **Horas da sessão** `null`.

O modal de efeitos ocupa até 56 rem e limita sua largura à janela. O foco vai ao texto na primeira etapa e ao gatilho na configuração. Esc cancela o rascunho do modal e devolve o foco ao botão de origem. Cada entrada de custo ou ativação é atualizada pelo seu índice. Entradas importadas fora das opções guiadas conservam o objeto original enquanto o autor edita as demais.

## Auditoria do README §§13.1–13.4

| Parte | Ausências no editor anterior e evidência de execução | Variantes estruturadas sem execução geral comprovada |
| --- | --- | --- |
| Gatilho | Uso de habilidade, uso elemental, tentativa de fuga, derrota por contagem ou categoria, dano elemental, vantagem elemental e ataque por comportamento. Correspondência em `combat/abilities.ts` e em `resolveCombatReactions` e `resolveAbilityTriggers` da entidade Party. | Entrada e filtros de zona, histórico de ações e missões, classes, inventário e limiares do jogador ainda dependem de um executor específico. `onEnterThisZone` aparecia no seletor anterior e segue preservado em arquivos. |
| Custo | Ouro, vida, Pico e descarte da mão completam a lista de `EXECUTABLE_COSTS` de `effect-payment/index.ts`. Seleção de mão, consumo, vigor e vida têm cenário HTTP na FEAT-11, REQ-104. As fórmulas seguem `quantityOf`; `perEnemy` depende de contexto de combate. | Abandono de equipamento, oferta de recursos, mão inteira ou até limite e manipulação de cartas possuem estrutura, com execução em outros fluxos dependendo da operação. A presença no schema de efeitos não os habilita em Preparar. |
| Ativação | `applyActivations` e `activatable-effects` sustentam ouro, vida, Vigor, Pico, compra de cartas e remoção de status próprios. Modificadores fixos e percentuais e preservação de Pico são consumidos pelos cálculos de modificadores e nocaute. Alvo de fuga e ajuste do dado são lidos na resolução da fuga. Perda de montaria consta na FEAT-18; `forbidTrade` depende de zona passiva na FEAT-23. Restrição de pagamento usa o complemento FEAT-11/37 e cenário HTTP REQ-195. | Manipulações de pilhas, supressões, regras, elementos, combate e movimento têm formas no contrato; várias são restritas a efeitos de habilidade e não há paridade geral com o modal de efeitos de carta. Remoção de status de aliado ou inimigo não passa no executor de Preparar. |
| Duração | Lista de status de `activatable-effects`, decremento no cenário HTTP REQ-103 e expiração de zona no REQ-195. O passivo com a origem ativa é aplicado pelos modificadores de equipamento e montaria. Fim de evento ou fase depende de evento corrente. | Limiares e condições de carta, inventário, atributo, classe e efeitos encadeados permanecem dados de catálogo quando o executor correspondente não os consome. |

O contrato §2.16 e as uniões da FEAT-11 distinguem os dados aceitos das opções ativáveis. A especificação do README usa categorias abertas e exemplos, sem enumerar combinações por origem, gatilho e duração. Exemplos como intervalo combinado de fases e equipamento de outro jogador exigem confirmação de semântica e de suporte no contexto antes de ampliação. O editor segue os schemas locais em `src/api/effects.ts`; a auditoria leu `effect-schemas.ts`, `effect-rules/index.ts` e os cenários existentes do backend. A matriz completa para efeitos embutidos em habilidades e desfechos permanece pendente.

## Verificação

- Alterados `CardForm`, `GuidedList`, estilos do Editor, controles de regras e testes de formulário e Chromium.
- 175 testes nas três suítes afetadas passaram. O caso REQ-194 passou isoladamente após ampliar a reedição. Dois cenários no Chromium com MSW passaram, incluindo largura de 360 px, avanço com Enter e retorno de foco com Esc. Typecheck e ESLint direcionado passaram.
- No Chromium, reabrir o Tônico de Força, avançar pelo teclado e conferir o foco no gatilho. Em janela estreita, Esc fecha o modal e restaura o foco em Editar. Para uma carta com efeito composto, alterar a segunda ativação e conferir que a primeira mantém seus dados ao salvar.
- A revisão integrada com API real segue na T-193. Nenhum teste de backend foi executado nesta etapa.
