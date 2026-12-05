# 256 — Autoria guiada da cura reativa a Água

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245, 253, 254 e 255 e CONTRATO v1.66 §2.16.
- **Horas da sessão** `null`.

O devlog 253 comprova a cura da passiva própria de uma montaria ao receber dano de Água em combate. Os casos com a API real mostram a cura integral, a cura limitada à vida máxima e a ausência de disparo com dano de Fogo. O devlog 254 registra a edição da quantidade em efeitos existentes e o 255 fecha o recorte de ganho de ouro em Preparar.

Em `ruleControls.tsx`, a opção **Adicionar cura ao receber dano de Água** aparece em passivas próprias de montaria disponíveis em combate. O botão acrescenta ao fim um efeito com gatilho de dano de Água, cura imediata inicial de 1 PV, custo vazio e sem marca. Os controles existentes permitem ajustar a quantidade e editar o gatilho. A ajuda explica quando a cura ocorre e seu limite.

Em `CardForm.test.tsx`, a regressão falhou primeiro pela ausência do botão. Com MSW, o formulário acrescentou a cura, alterou a quantidade para 4 PV, salvou por PUT e reabriu por GET. A verificação cobre a ausência do botão fora de combate e a preservação de um efeito importado com duas ativações na posição original.

**Verificação.** Os 135 testes do formulário passaram. ESLint e Prettier dos arquivos de código alterados passaram. O build passou com aviso de tamanho de chunk.

**Cenário e caso de borda.** Em uma passiva própria de montaria com um efeito importado, acrescente a cura reativa, ajuste os PV, salve e reabra. O efeito acrescentado deve aparecer no fim, com Água e a quantidade gravada. Em combate, dano de Água deve disparar a cura até o máximo de PV e dano de Fogo deve deixar os PV no valor após o dano.

## Salvamento e reabertura com API real em 2026-12-05

No Chromium com MSW desligado, a API em `http://localhost:3333` respondeu ao `GET /health` com HTTP 200 e contrato 1.66. Para preservar a montaria publicada e equipada nos saves, o Editor duplicou `t192-healing.ponei-cura-agua` para o rascunho `t192-healing.ponei-cura-agua-copia`. O botão **Adicionar cura ao receber dano de Água** acrescentou um segundo efeito à passiva com 1 PV de cura. A quantidade foi ajustada para 4 PV e **Salvar rascunho** retornou HTTP 200 no PUT, com “Carta salva.”.

Em nova página, o GET retornou HTTP 200 sem service worker. O modal reabriu com **Ao receber dano elemental**, **Água** e **4 PV** no segundo efeito. O JSON confirmou cura imediata, custo vazio, ausência de marca e o primeiro efeito íntegro. O rascunho ficou gravado na API.

Os GETs dos três saves do devlog 253 retornaram HTTP 200, todos no turno 2 com a montaria original equipada e PV atuais de 14, 22 e 12, respectivamente. Esses estados são compatíveis com a execução já observada no devlog 253. Nesta rodada, os saves foram apenas consultados e a execução em combate do efeito acrescentado pelo botão segue pendente. A T-192 continua aberta. O Vite foi encerrado, a porta 5173 foi liberada e o backend permaneceu disponível. Horas da sessão `null`.
## Montaria isolada publicada em 2026-12-05

No Chromium, com MSW desligado e API em `http://localhost:3333`, foi criada no Editor a montaria `t192-healing.ponei-cura-agua-botao-2pv`. A passiva própria de combate começou com a lista de efeitos vazia. O botão **Adicionar cura ao receber dano de Água** criou a cura de 1 PV, ajustada para 2 PV antes de aplicar. O salvamento do rascunho retornou HTTP 201 e a publicação retornou HTTP 200.

Os GETs do Editor e do catálogo retornaram HTTP 200 e confirmaram a publicação, a lista de efeitos da carta vazia e uma única passiva com um único efeito. O efeito tem gatilho `onElementDamageTaken` para `water`, uma ativação `heal` de 2 PV, duração imediata, custo vazio e marca nula.

Os JSONs da montaria original e dos três saves do devlog 253 foram idênticos antes e depois. A etapa de publicação terminou na conferência por GET. Horas da sessão `null`.

## Validação em combate pela interface em 2026-12-05

No Chromium com MSW desligado, a API em `http://localhost:3333` informou contrato 1.66. Os três saves tinham `t192-healing.ponei-cura-agua-botao-2pv` equipada. Em cada save, foi usado **Encerrar turno de combate** uma vez, na fase **Preparar**. Os três POSTs retornaram HTTP 200. O relatório mostrou o Pulso elemental pelo identificador `pulso`, o dano e, nos dois casos de Água, a ativação vinculada ao ID da montaria e à passiva `cura-da-agua`. O painel de combate mostrou os PV finais e um novo GET confirmou a persistência.

| Save | Pulso elemental | PV inicial → após dano → final | Reação da montaria |
| --- | --- | --- | --- |
| `2c1b7cff-d9d1-47e9-b316-7c2fb4c58d5c` | Água, 4 PV | 16/22 → 12/22 → 14/22 | +2 PV |
| `45f4ec48-251a-4bcb-9366-af6035338a10` | Água, 1 PV | 22/22 → 21/22 → 22/22 | +1 PV, limitada pelo máximo |
| `e1833749-64f6-4f8a-92cd-433712f65aaa` | Fogo, 4 PV | 16/22 → 12/22 → 12/22 | Sem ativação |

Os três cenários corresponderam ao esperado. O recorte da cura reativa criada pelo botão está validado na interface. A cobertura mais ampla da T-192 permanece aberta conforme a spec. O Vite foi encerrado e o backend e o PostgreSQL permaneceram disponíveis. Horas da sessão `null`.
