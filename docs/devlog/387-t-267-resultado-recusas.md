# 387 — T-267 · Resultado e recusas · 2026-12-17

FEAT-41, REQ-266 e D-145. A SPEC passa à v2.64. Em src/features/party/BlacksmithPanel.tsx o resultado de Realinhar identifica o equipamento e o modificador por cardId e modifierIndex. Sucesso: "Realinhou {nome}: novo principal {modificador} por {ouro} de ouro" com ", Automático" quando não há rolagem, ou ", D20 {x} contra {limiar}". Falha: "Falhou ao realinhar {nome} para {modificador}: {ouro} de ouro perdidos, D20 …". skipped tem prioridade: "Realinhar {nome} para {modificador}: Ignorada (a operação anterior falhou), 0 de ouro.". Em PartySession.tsx, blacksmithReasonText ganhou os textos de realignNotAvailable, notRealignable, alreadyRealigned e modifierIndexInvalid. A cópia é atualizada pelo grupo devolvido, sem mudança de código.

Nove testes novos de unidade (REQ-266) falharam antes pela ausência dos textos e passaram depois. Dois e2e em tests/e2e/party/party-session.spec.ts (resultado do sucesso automático e operação ignorada). Passaram 1074 testes em src/features/party e src/api, typecheck, ESLint, format:check, o guarda do cliente e os 6 e2e do bloco de ferreiro (com VITE_USE_MOCKS=true).

Decisão: a UI não reabre o ferreiro após a falha da fixture (grupo sem pontos de ação), então "nova tentativa" fica coberta pelo teste de API (oferta no estado devolvido), não pela UI.

## Roteiro de verificação com MSW

1. VITE_USE_MOCKS=true npm run dev, abrir /grupo/party-realinhar, Mapa, zona atual, "Ir ao Ferreiro". Clicar "Realinhar Lâmina do Crepúsculo" e "Confirmar (todos os pontos de ação)". Em "Resultado do ferreiro": "Realinhou Lâmina do Crepúsculo: novo principal Precisão por 50 de ouro, Automático.".
2. Em /grupo/party-realinhar-quebra, acrescentar Refinar e depois Realinhar e confirmar: a segunda linha é "Realinhar … para Precisão: Ignorada (a operação anterior falhou), 0 de ouro.".

Validação real na T-268. Horas em `null`.
