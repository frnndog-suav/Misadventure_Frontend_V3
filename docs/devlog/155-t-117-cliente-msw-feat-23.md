# 155 — Cliente HTTP e fixtures MSW da FEAT-23

- **Data** 2026-11-29 · **Horas** `null`
- **Status** T-117 concluída com MSW · **Spec frontend** v1.14 · **Contrato** v1.24
- **Retomada** devlog 154 · REQ-120 a REQ-124

Os quatro testes iniciais falharam antes da implementação pelos motivos esperados. O cliente rejeitava a ação, as recusas e os acontecimentos novos e descartava a oferta e o resultado do recibo.

- `src/api/trade.ts` e `src/api/parties.ts` tipam as três intenções, incluindo `cancelTrade`, e validam opções, oferta pendente, resultado, recusas e acontecimentos. Os campos de negociação aceitam omissão em saves e recibos históricos. O cliente aceita `Party.availableActions` conforme o contrato e mantém o vocabulário de ações já usado em `PlayerState.availableActions`.
- `src/mocks/tradeFixtures.ts` e `src/mocks/handlers.ts` expõem os cenários pelas rotas de consulta, sessão e ação. As fixtures avançam por revisão, guardam recibos por rota e chave e simulam interrupção e recuperação do avanço.
- `src/features/party/PartySession.tsx` encaminha os novos motivos ao tratamento genérico de recusas já existente. `src/api/trade.test.ts` verifica os schemas e as rotas com MSW. Os testes de inventário e cofre incluem as novas ações nas verificações do vocabulário compartilhado.

O roteiro automatizado cobre a oferta com 0 PA, o aceite e a recusa, o estado dos equipamentos, o uso da pasta extra, a bolsa no limite, os cinco bloqueios de oferta, a revalidação do aceite e o cancelamento pelo convidado. Nas pausas consecutivas, verifica o ID da oferta resolvida e o da próxima decisão, a ordem dos acontecimentos, a reabertura e a igualdade dos recibos reenviados. No caso de borda, uma chave concorrente recebe `ACTION_ADVANCE_PENDING` enquanto o avanço está incompleto. A ação original ou a sessão conclui o avanço uma vez, e a concorrente passa a receber `staleTrade`. A fixture histórica verifica a omissão dos campos no recibo antigo e preserva a revisão atual no GET.

Passaram 1.254 testes em 54 arquivos, incluindo os 20 da negociação, a checagem de tipos, o ESLint e o Prettier dos arquivos TypeScript alterados, o build de release com a verificação REQ-05 e o `git diff --check`. O Vite emitiu um aviso de tamanho do bundle durante o build.

A composição e a apresentação da oferta seguem na T-118. A decisão pendente, o histórico e a reconciliação da interface seguem na T-119. A validação com MSW desligado segue na T-120.
