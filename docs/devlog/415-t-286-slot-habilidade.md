# 415 — T-286 · FEAT-43 · 2026-12-20

REQ-278 e REQ-275, README §25.3, CONTRATO v1.115. CardForm compartilha os três tipos entre slot e oferta e explica a compatibilidade na ajuda. A zona mantém a lista da T-285 com fitHolder=player. EquipmentCard, ZoneCard e BlacksmithPanel usam o termo Habilidade com tooltip. A face em CardFrame já usava TermText. As opções continuam vindo de enchantOptions.

Os testes novos falharam antes da implementação. Passaram 93 testes selecionados do Vitest, 12 e2e Chromium com MSW, typecheck, ESLint e Prettier. Vite PID 27568 encerrado e porta 5173 liberada.

O e2e da Espada Curta confere a ajuda e a troca para Habilidade mantendo refino +2. Em Porto Cinzento, mudar para Efeito remove o seletor de habilidade e mostra a lista de efeitos. No ferreiro, a fixture oferece Corte Flamejante como encantamento extra por 100 de ouro. O teste confere o tooltip e a inclusão no lote. A filtragem e a aplicação na API real permanecem para a validação integrada da FEAT-43.

Horas da sessão — `null`.
