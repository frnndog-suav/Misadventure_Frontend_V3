# 258 — Autoria guiada da cura reativa a Fogo com ouro opcional

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245, 252, 253 e 257.
- **Horas da sessão** `null`.

O modal oferece **Adicionar cura ao receber dano de Fogo** nas habilidades passivas de equipamento com alvo Próprio usuário e disponíveis em combate. A opção acrescenta uma entrada com gatilho `onElementDamageTaken` para `fire`, cura imediata de 1 PV, marca nula e custo vazio. O autor pode ajustar os PV e acrescentar, editar ou remover um custo `payGold` no próprio efeito. Com custo, a resolução fica a critério do jogador. A autoria de cura de Água da montaria continua disponível.

`CardForm.tsx` informa ao editor a origem da habilidade. `ruleControls.tsx` reutiliza o editor de quantidade de cura e os campos de custo. A edição guiada do custo de Fogo se aplica à cura simples imediata sem marca e com zero ou um custo de ouro. A criação acrescenta uma entrada e preserva os efeitos legados, inclusive os que combinam ativações.

O recorte usa o CONTRATO v1.67 §2.16 e a seção «Escolha de efeitos disparados» da FEAT-13. A evidência de execução é o cenário REQ-119 do backend em `random-event.test.ts`, «escolha de efeito disparado pausa e retoma o turno inimigo». Nenhuma mudança de contrato foi necessária.

**Verificação com MSW.** O teste em `CardForm.test.tsx` falhou primeiro pela ausência da opção. Depois confirmou os filtros de forma, alvo e momento de uso, a inclusão e remoção do custo, o PUT e a reabertura via novo GET, com o efeito legado de duas ativações preservado integralmente. Passaram 235 testes em quatro suítes afetadas. Typecheck, ESLint direcionado, Prettier e `git diff --check` passaram.

No Chromium com MSW, passaram os dois cenários REQ-194 de `card-rules.spec.ts`. O novo cenário verificou Tab, Enter, a edição de PV e ouro por teclado e o corpo do PUT. O mock padrão da Espada Curta devolve a fixture original no GET. Por isso, a reabertura foi verificada pelo handler persistente da suíte do formulário. A instância Vite usada nos testes foi encerrada e a porta 5173 ficou livre.

## Validação pendente na API real

No Chromium, com MSW desligado, salvar e reabrir uma carta de equipamento de teste com a passiva criada pelo modal. Conferir no GET o custo no efeito, o gatilho de Fogo, a cura imediata sem marca e o efeito legado idêntico. Publicar a carta caso ainda esteja em rascunho.

Preparar saves solo independentes com o equipamento em uso, 20 PV, 10 de ouro e um inimigo rápido que acerte uma habilidade de Fogo por 2 PV e, na continuação, um ataque básico por 2 PV, como no REQ-119. Configurar a cura em 1 PV e o custo em 1 ouro. Ao entrar no turno inimigo, conferir a pausa após o dano inicial, em 18 PV e 10 de ouro, com `triggeredEffectChoice` e apenas `resolveTriggeredEffect` disponível. Recarregar e conferir os mesmos IDs e valores. Após pagar, esperar 17 PV e 9 de ouro, escolha consumida e turno do jogador. No save de recusa, esperar 16 PV e 10 de ouro, escolha consumida e turno do jogador.

No caso de borda, repetir com zero ouro. A escolha deve indicar `canPay: false`, permitir recusar e retomar o turno sem cura ou débito. Em uma variante sem custo, esperar cura automática e nenhuma pausa se for o único efeito elegível. Com dano de outro elemento, a passiva de Fogo não deve disparar.

A cobertura mais ampla da T-192 continua aberta.
