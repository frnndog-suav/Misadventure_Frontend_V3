# 508 — Isolamento do avatar

2026-12-27 · REQ-16 e REQ-152 · horas: null

Retomada de 505. Antes da correção, os cinco casos de REQ-16 passaram isolados em `src/api/parties.test.tsx`. Com o filtro `REQ-1[56]`, 11 passaram e dois falharam. Continuar e Encerrar receberam `test-avatar-b` em vez de `null`. A criação de grupo em REQ-152 gravou o avatar em `msw.partyAvatar.party-os-teimosos`. Recriar o QueryClient e restaurar os handlers mantinha esse valor no sessionStorage.

O beforeEach do arquivo agora limpa o sessionStorage antes de cada caso. A persistência dentro do mesmo teste e o comportamento da aplicação permanecem intactos. O mesmo recorte passou nos 13 casos. Os filtros de 505 passaram nos 565 testes dos nove arquivos, sem outras falhas de isolamento observadas.

FIXES preservado. A correção encerra apenas a pendência dos testes de avatar da revisão 505.
