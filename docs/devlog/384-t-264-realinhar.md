# 384 — T-264 · Contrato e MSW de Realinhar · 2026-12-17

O autor aprovou a SPEC-FRONTEND v2.60. A T-264 implementa a parte de contrato dos REQ-264 a REQ-266 (D-145, CONTRATO v1.97). A spec passa à v2.61.

Em `src/api`, blacksmith, labConfig e parties recebem os campos da cópia (legado 0 e false), oferta anulável, operação, resultado, parâmetros e quatro motivos de recusa. Em `src/mocks`, blacksmithFixtures e handlers usam as armas existentes e grupos independentes. O grupo `party-realinhar` oferece a Lâmina e deixa a Espada Curta sem oferta. Os sufixos `-sucesso`, `-falha` e `-quebra` representam a vez seguinte, a segunda cópia e a quebra seguida de operação ignorada. O PATCH do laboratório valida os dois limites.

Os tipos compartilhados exigiram atualizar partyFixtures, tradeFixtures, os testes de equipmentState, MarketPanel e PartySession, os rótulos e ajuda em LabPage e configHelp e os switches de BlacksmithPanel e PartySession. A descrição do resultado ainda é básica.

Sete testes novos em blacksmith.test.tsx falharam antes das respectivas mudanças e passaram depois. O caso de borda do PATCH com limiar 22 retorna 400 outOfRange. Passaram 51 testes de API e estado (ferreiro, negociação, equipmentState) e 165 de interface selecionados por REQ em BlacksmithPanel, MarketPanel, PartySession e LabPage. Typecheck, ESLint dos arquivos alterados e git diff --check passaram.

Retomar na T-265 com o laboratório e a apresentação por cópia. Seleção e resultados completos ficam nas T-266 e T-267. Validação real pendente na T-268. Horas em `null`.
