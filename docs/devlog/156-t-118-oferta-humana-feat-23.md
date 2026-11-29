# 156 — Oferta do humano na FEAT-23

- **Data** 2026-11-29 · **Horas** `null`
- **Status** T-118 concluída com MSW · **Spec frontend** v1.14 · **Contrato** v1.24
- **Retomada** devlog 155 · REQ-120 a REQ-122

- `PartySession.tsx` oferece **Negociar** nas ações de zona conforme `Party.availableActions` e os destinatários da projeção, inclusive com 0 PA. O envio usa o fluxo existente de ações e recibos da sessão. A projeção recebida atualiza os bens e o resultado exibido vem do `tradeResult` do recibo.
- `TradeOffer.tsx` seleciona o destinatário e apresenta os dois lotes com origens, máximos e estados de equipamento. A confirmação envia quantidades válidas e a revisão consultada. A API avalia posse e capacidade.
- Em `staleTradeRevision`, a sessão atualiza a projeção e descarta o rascunho baseado na revisão anterior. O jogador precisa compor e revisar de novo. Se a consulta falhar, pode tentar atualizá-la novamente. Em `tradeOfferUnavailable`, a sessão exibe o membro afetado e a causa.
- `TradeOffer.test.tsx` usa as fixtures MSW da T-117. Na primeira execução, os quatro cenários de oferta falharam pela ausência da ação **Negociar**. O cenário de combate também exigiu ajuste no marcador usado para esperar a sessão.

O roteiro automatizado verifica os cinco bloqueios da ação, a oferta bilateral com 0 PA, o estado padrão e o refino do equipamento, a origem indexada e a pasta extra. Espera confirmação explícita, payload com a revisão e resultado no mesmo recibo. No aceite, espera a projeção com o novo saldo. Na recusa, espera o saldo original. Nos dois casos, os PA permanecem em zero. No caso de borda da revisão vencida entre consulta e envio, espera uma nova conferência e usa a revisão atualizada no próximo POST. Na recusa por bolsa cheia, espera o nome do membro e a causa.

Passaram 1.245 testes em 54 arquivos do frontend, incluindo os 29 testes de negociação. Também passaram a checagem de tipos e a verificação REQ-05 no build de release, o ESLint e o Prettier dos arquivos TypeScript alterados e o `git diff --check`. O Vite emitiu um aviso de tamanho do bundle.

A decisão pendente da IA, os acontecimentos e a reconciliação da interface seguem na T-119. A validação com API real segue na T-120.
