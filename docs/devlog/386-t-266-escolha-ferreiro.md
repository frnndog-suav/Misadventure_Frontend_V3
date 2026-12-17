# 386 — T-266 · Escolha e lote do ferreiro · 2026-12-17

FEAT-41, REQ-265 e D-145. A SPEC passa à v2.63. Em src/features/party/BlacksmithPanel.tsx entra o componente RealignEntry, exibido só no Ferreiro quando a cópia traz a oferta de Realinhar. Mostra materiais, ouro e limiar (0 aparece como Automático), o seletor Novo principal e o botão Realinhar. As opções vêm só de modifierIndexes, na ordem recebida, com nome e valor do modificador da carta; a primeira começa selecionada. Oferta nula e Oficina não mostram os controles. Alvo quebrado mantém a escolha e avisa "Inclua Consertar antes de Realinhar.". A lista do lote identifica alvo e novo principal, o total inclui o ouro e o índice original da carta é enviado, inclusive após reordenar. Ordem e elegibilidade continuam validadas pelo backend.

Seis testes novos de unidade (REQ-265) falharam antes pela ausência dos controles e passaram depois. Um e2e novo em tests/e2e/party/party-session.spec.ts usa a sessão party-realinhar. Passaram 47 testes do painel, 1065 em src/features/party e src/api, typecheck, ESLint, format:check e o guarda do cliente, além dos 5 e2e do bloco de ferreiro.

Observação: .env.development.local define VITE_USE_MOCKS=false (validação contra o backend real). Com ele, os e2e com MSW falham com "Servidor indisponível". Rodar com `VITE_USE_MOCKS=true npx playwright test ...`.

## Roteiro de verificação com MSW

1. Rodar `VITE_USE_MOCKS=true npm run dev`, abrir /grupo/party-realinhar, clicar na zona atual no Mapa e em "Ir ao Ferreiro". A Lâmina mostra "Realinhar — materiais, 50 de ouro" e o campo "Novo principal" com opções da oferta.
2. Escolher outra opção e clicar em "Realinhar Lâmina do Crepúsculo". A lista Operações mostra "Realinhar Lâmina do Crepúsculo: novo principal …" e o total previsto inclui 50 de ouro.
3. Borda: com uma cópia quebrada, o aviso "Inclua Consertar antes de Realinhar." aparece e a escolha se mantém. Na Oficina (Artífice) os controles não aparecem.

Retomada na T-267, resultado e recusas. Validação real na T-268. Horas em `null`.
