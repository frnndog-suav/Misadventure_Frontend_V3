# 385 — T-265 · Laboratório e principal por cópia · 2026-12-17

FEAT-41, REQ-264 e D-145. A SPEC passa à v2.62. Em src/features/party, equipmentState.ts usa o índice da cópia na ordem publicada e o nome de termCatalog. PartySession, MarketPanel e BlacksmithPanel passam a carta para compor o texto. Os indicadores anteriores permanecem. A ficha e o painel continuam exibindo effectiveModifiers recebidos. O cálculo com principal negativo é exclusivo dos testes do backend conforme CONTRATO v1.97.

Os testes desses quatro arquivos e de src/lab/LabPage cobrem a apresentação e os controles já ligados na T-264. Antes da implementação o teste de duas cópias recebeu texto vazio. Após ajustar a interface e as expectativas antigas, passaram 96 testes selecionados de API, estado e painéis e 6 na rodada de laboratório e grupo, com sobreposição. Typecheck, ESLint dos arquivos alterados e git diff --check passaram.

## Roteiro de verificação com MSW

1. No laboratório, grupo Ferreiro, conferir ouro 50 (0–1000000) e limiar 10 (0–21). A ajuda explica sucesso automático em 0 e impossibilidade em 21. Salvar ouro 0 e limiar 21 deve manter esses extremos. Restaurar deve devolver 50 e 10. Como borda, limiar 22 deve ser recusado.
2. Na sessão party-realinhar-falha, comparar o inventário e o ferreiro. A Lâmina equipada mostra +1, Principal: Precisão, Realinhado. A reserva mostra Principal: Ataque sem Realinhado. Conferir que o refino e os demais indicadores da cópia permanecem visíveis.
3. Nos testes REQ-79 de cofre e venda, conferir Principal: Ataque junto dos indicadores anteriores. A operação de venda mantém o mesmo texto e o índice do slot.

Retomada na T-266, escolha e lote do ferreiro. Validação real na T-268. Horas em `null`.
