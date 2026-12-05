# 255 — Autoria guiada do ganho de ouro em Preparar

- **Data** 2026-12-05 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlogs 245 e 254 e CONTRATO §2.16.
- **Horas da sessão** `null`.

O devlog 254 confirma a execução de `gainGold` com a API real v1.66. Descanso, habilidade de montaria com alvo próprio usada em Preparar, aumentou o saldo de 10 para 11. O REQ-194 cobre a autoria guiada dessa variante no contexto comprovado.

Em `ruleControls.tsx`, o grupo Ativações em Preparar oferece ajuda contextual e um campo de quantidade. A opção acrescenta um efeito imediato sem marca ao fim da lista. É possível alterar a quantidade de uma ativação direta importada no mesmo contexto.

Em `CardForm.test.tsx`, a regressão do REQ-194 falhou inicialmente pela ausência do campo de ouro. Com MSW, o PUT e a reabertura confirmaram a edição de 1 para 2 moedas em um efeito combinado com cura e a inclusão de um efeito separado de 3 moedas. O teste conferiu a preservação da cura e da ordem das entradas, além da ausência da opção ao mudar o alvo para oponente. Os 135 testes do formulário passaram e o build concluiu com aviso de tamanho de chunk.

## Validação com API real em 2026-12-05

Chromium com MSW desligado, API em `http://localhost:3333` e contrato v1.66. No Editor, somente o ganho de ouro de Descanso foi alterado de 1 para 2. O PUT de `t192-healing.ponei-ativacoes` retornou HTTP 200. Em uma nova página, o GET retornou HTTP 200 sem service worker. A carta continuou publicada, o formulário mostrou 2 de ouro e 3 PV de cura, e o GET confirmou o efeito separado de conserto.

No save `8ff1b68e-4a8a-4804-9b7b-c455bd704a07`, Descanso estava indisponível na rodada 3, na vez da Lia, fora de combate. Após encerrar a vez, a habilidade apareceu em Preparar na rodada 4. O POST de uso retornou HTTP 200. O GET e a interface confirmaram 11 → 13 de ouro e 18/22 → 21/22 PV. Com 4 PV faltando antes do uso, a cura de 3 PV coube integralmente no máximo de 22.

O cenário correspondeu ao esperado. O nome vindo do catálogo apareceu como “Descanso do P?nei”, grafia já registrada no devlog 254. O Vite foi encerrado, a porta 5173 foi liberada e o backend e o PostgreSQL permaneceram ligados. A T-192 continua aberta para as demais variantes.
