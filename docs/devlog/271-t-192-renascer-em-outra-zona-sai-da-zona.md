# 271 — Renascer em outra zona conta como sair da zona

**2026-12-07 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O devlog 182 do backend (commit `df09262`) mostrou que o renascimento do nocaute numa zona diferente mantém `untilLeaveZone`. O backend disse que isso não é proposital: o filtro do renascimento veio da T-194 só para `whileInThisZone`. O autor decidiu que **renascer em outra zona conta como sair da zona**.

**Decisões.**

- Regra do jogo, então começa no README. O §20.2 (item 1) passou a dizer que o respawn em outra zona encerra os efeitos «até sair desta zona» e «enquanto estiver nesta zona». A decisão foi registrada como B.25 (Z1). Revisão do documento: 2026-12-07.
- Spec 1.78 (linha no histórico). Sem mudança de contrato (v1.67).
- Frontend: nenhum código alterado. `untilLeaveZone` continua fora do modal até o backend ajustar o renascimento e provar o comportamento (REQ-194). `infinite` e `untilPartyEnd` já foram liberadas pelo devlog 182 do backend e seguem para a autoria com MSW.
- Mudança pedida ao backend: no nocaute com respawn em outra zona, remover também `untilLeaveZone` (hoje só remove `whileInThisZone`), com o teste do cenário. O renascimento na mesma zona continua mantendo o status.

**Testes.** Nenhum executado: só documentação. O devlog 245 recebeu a nota da decisão.

**Commit sugerido.** `docs/t-192 respawn in another zone leaves the zone`

## Volta do backend (2026-12-07)

O devlog 183 do backend aplicou a B.25 no nocaute (ver o devlog 245). `untilLeaveZone` entra no modal junto com `infinite` e `untilPartyEnd`.
