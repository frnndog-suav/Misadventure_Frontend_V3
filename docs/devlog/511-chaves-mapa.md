# 511 — Chaves do popover do mapa

2026-12-27 · REQ-34 e REQ-139 · horas: null

Retomada de 510. Resolvida a pendência de 509 em `PartyMap.tsx`. Os prefixos `art-` e `body-` distinguem ZoneArt e ZonePopoverBody mesmo quando carta e zona têm o mesmo ID. Mantidos os IDs originais, a estrutura visual e a lógica de seleção.

Vitest passou nos 27 testes selecionados de PartySession. Playwright com Chromium, MSW e um trabalhador passou em 12/12 cenários. Nenhum aviso ou erro no console do navegador nem exceção de página ao abrir zonas e retornar de encontros. Conferidos arte, travessias, foco, setas e popover em 1280×720 e 2560×1440, além do acesso em janela estreita.

Cópias instrumentadas removidas. Vite PID 17184 encerrado e porta 5173 liberada. FIXES preservado.
