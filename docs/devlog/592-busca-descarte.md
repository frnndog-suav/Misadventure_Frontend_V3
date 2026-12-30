# 592 — FEAT-57 — Busca de atributo no descarte

2026-12-29 · CONTRATO 1.190 · Horas `null`

O cliente aceita attributeNotInDiscard na resposta de ação recusada. PartySession informa que não há carta do atributo pedido no descarte. O pedido de ativação permanece o mesmo.

Passaram os 46 testes de src/api/parties.test.tsx e a checagem de tipos após incluir a recusa no segundo tratamento de erros. Lint dos arquivos modificados passou na primeira rodada. Aguardando confirmação da execução no backend e do cenário integrado com a Migalha de Sorte.

## Revisão 2026-12-30

Validado na API real (devlog 593). Correção do registro acima: ao ativar um efeito, a tela mostra só a mensagem do backend. O texto próprio de `reasonText` não é usado nesse caminho.
