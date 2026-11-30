# 157 — Decisão de negociação e retomada na FEAT-23

- **Data** 2026-11-29 · **Horas** `null`
- **Status** T-119 concluída com MSW · **Spec frontend** v1.14 · **Contrato** v1.24
- **Retomada** devlog 156 · REQ-123 e REQ-124

`PartySession.tsx` bloqueia as ações normais durante a oferta e permite ao humano convidado responder pelo fluxo idempotente da sessão. `TradeOffer.tsx` mostra os participantes e os dois lotes, com **Aceitar** e **Recusar** e sem prazo. O recibo associa o resultado à oferta respondida e a projeção mostra a próxima escolha. Se o aceite falhar na revalidação, a oferta permanece aberta com o motivo da recusa HTTP.

`HelperPresentation.tsx` apresenta a abertura e a resolução em ordem, com o dono da vez e a rodada do acontecimento. A apresentação reutiliza o controle por ID. A recuperação por sessão seguida pelo reenvio da ação preserva a escolha atual e exibe um único resultado do recibo.

`TradeOffer.test.tsx` usa as fixtures MSW da T-117. Os três primeiros testes novos falharam pela ausência da decisão e dos textos de negociação. O roteiro automatizado encerra a vez humana, aceita a primeira oferta e recusa a seguinte. Espera a resolução da primeira antes da abertura da segunda e a devolução da vez ao humano no fim. No caso de borda de bolsa cheia, espera a mesma oferta e a causa com o nome do membro. Também cobre aceite e recusa entre IAs, reenvio com chave e corpo originais após recuperar a sessão e reconciliação com recibo legado.

Passaram 1.251 testes em 54 arquivos de `src`, incluindo os 15 testes de interface de negociação e a regressão das FEATs 20–22. Também passaram a checagem de tipos, o build de release com a verificação REQ-05, o ESLint e o Prettier dos arquivos TypeScript alterados e o `git diff --check`. O Vite emitiu um aviso de tamanho do bundle.

A T-120 depende da API real e dos saves da matriz do CONTRATO v1.24. A atualização da spec marca a T-119 como concluída com MSW.
