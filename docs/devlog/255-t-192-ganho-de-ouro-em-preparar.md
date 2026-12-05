# 255 — Autoria guiada do ganho de ouro em Preparar

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245 e 254 e CONTRATO §2.16.
- **Horas da sessão** `null`.

O devlog 254 confirma a execução de `gainGold` com a API real v1.66. Descanso, habilidade de montaria com alvo próprio usada em Preparar, aumentou o saldo de 10 para 11. O REQ-194 cobre a autoria guiada dessa variante no contexto comprovado.

Em `ruleControls.tsx`, o grupo Ativações em Preparar oferece ajuda contextual e um campo de quantidade. A opção acrescenta um efeito imediato sem marca ao fim da lista. É possível alterar a quantidade de uma ativação direta importada no mesmo contexto.

Em `CardForm.test.tsx`, a regressão do REQ-194 falhou inicialmente pela ausência do campo de ouro. Com MSW, o PUT e a reabertura confirmaram a edição de 1 para 2 moedas em um efeito combinado com cura e a inclusão de um efeito separado de 3 moedas. O teste conferiu a preservação da cura e da ordem das entradas, além da ausência da opção ao mudar o alvo para oponente. Os 135 testes do formulário passaram e o build concluiu com aviso de tamanho de chunk.

Para verificar o caso de borda com a API real, edite apenas a quantidade de ouro no efeito misto de Descanso, salve e reabra. A quantidade deve reaparecer no campo e a cura deve manter seu valor. Ao usar a habilidade em Preparar, o saldo deve subir pela nova quantidade. A validação deste novo fluxo de autoria na API real segue pendente. A T-192 continua aberta para as demais variantes.
