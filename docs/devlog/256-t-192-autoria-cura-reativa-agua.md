# 256 — Autoria guiada da cura reativa a Água

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245, 253, 254 e 255 e CONTRATO v1.66 §2.16.
- **Horas da sessão** `null`.

O devlog 253 comprova a cura da passiva própria de uma montaria ao receber dano de Água em combate. Os casos com a API real mostram a cura integral, a cura limitada à vida máxima e a ausência de disparo com dano de Fogo. O devlog 254 registra a edição da quantidade em efeitos existentes e o 255 fecha o recorte de ganho de ouro em Preparar.

Em `ruleControls.tsx`, a opção **Adicionar cura ao receber dano de Água** aparece em passivas próprias de montaria disponíveis em combate. O botão acrescenta ao fim um efeito com gatilho de dano de Água, cura imediata inicial de 1 PV, custo vazio e sem marca. Os controles existentes permitem ajustar a quantidade e editar o gatilho. A ajuda explica quando a cura ocorre e seu limite.

Em `CardForm.test.tsx`, a regressão falhou primeiro pela ausência do botão. Com MSW, o formulário acrescentou a cura, alterou a quantidade para 4 PV, salvou por PUT e reabriu por GET. A verificação cobre a ausência do botão fora de combate e a preservação de um efeito importado com duas ativações na posição original.

**Verificação.** Os 135 testes do formulário passaram. ESLint e Prettier dos arquivos de código alterados passaram. O build passou com aviso de tamanho de chunk.

**Cenário e caso de borda.** Em uma passiva própria de montaria com um efeito importado, acrescente a cura reativa, ajuste os PV, salve e reabra. O efeito acrescentado deve aparecer no fim, com Água e a quantidade gravada. Em combate, dano de Água deve disparar a cura até o máximo de PV e dano de Fogo deve deixar os PV no valor após o dano. A gravação e execução da carta criada pelo novo botão seguem pendentes na API real. A T-192 continua aberta para as demais variantes.
