# 497 — Revisão da tipografia geral

2026-12-27 · T-05 · REQ-02 · D-18 · horas: null

Com aprovação do autor, src/ui/tokens.css e src/index.css aplicam Cinzel Decorative aos títulos gerais e IM Fell English ao corpo, inclusive explicações e tooltips. Os cinco TTF e as duas licenças OFL estão em src/ui/fonts. Preservados os ZIPs em FIXES e os estilos de classe de REQ-292.

Em tests/e2e/app/visual.spec.ts o teste falhou inicialmente com zero fontes Cinzel Decorative carregadas. Após a troca passaram os cinco testes no Chromium com MSW, incluindo as cinco variantes e a página inicial sem rolagem horizontal em 1280×720 e 2560×1440. Passaram os 13 testes de tokens. Vite encerrado e porta 5173 liberada. Pendente revisão visual de textos longos em cartas e tooltips.
