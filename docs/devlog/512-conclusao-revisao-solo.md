# 512 — Conclusão da revisão solo

2026-12-27 · T-348 a T-356 · REQ-321 a REQ-329 · D-180 · horas: null

Retomada de 511 em `b87e7c8`. As duas pendências de 509 foram resolvidas. Os oito pontos estão prontos para aprovação integral pelo autor.

| Ponto | Resultado da verificação |
| --- | --- |
| 1 · Build | Dicas de Força e Destreza preservaram contador, aviso e navegação em 1280×720 (506). Encaixe passou também em 900 e 1080 px de altura. |
| 2 · Modo | Fundo e zoom de Novo jogo coincidiram, inclusive com movimento reduzido. |
| 3 · Campanha | Paginação por altura e ordenação global com filtro passaram. Em 1280×720, REQ-317 encontrou Os Teimosos com q=Teimosos e voltou com a consulta completa e “Sessão encerrada.” (510). |
| 4 · Classe | Detalhes, classes e navegação couberam sem rolagem. |
| 5 · Mão | Troca estável entre cartas em 1280×720 e 2560×1440. |
| 6 · Objetivos | Painel e dicas passaram. Membros e pontos de ação permaneceram separados em 360×600 e 1280×720 (507). |
| 7 · Mapa | Arte, travessias, setas, elevação e acesso em janela estreita passaram. Com as chaves art- e body- (511), nenhum aviso de chave duplicada ao abrir zonas ou voltar de encontros. |
| 8 · Encontro e pagamento | Avatar preservado na recarga e isolado entre testes (508). Inventário, indicadores, confirmação, recusa e pagamento por cópia passaram. |

Vitest 565/565 em nove arquivos. Playwright 37/37 em Chromium com MSW e um trabalhador. Sem exceções de página. Os três avisos do MSW foram de navegação em /jogar e nas duas recargas de grupo já descritas em 509. Nenhuma API sem handler identificada. Os dois HTTP 409 correspondem às recusas simuladas.

A revisão combina as inspeções visuais de 505 a 511 com esta rodada automatizada. Permanecem as limitações de quantidade de classes, zonas e membros das fixtures de 505. A validação real da FEAT-49 segue em 498, sem nova consulta ao backend.

Cópias instrumentadas removidas. Vite PID 39472 encerrado e porta 5173 liberada. Apenas o devlog e seu índice foram alterados. FIXES preservado, sem arquivamento ou avanço de etapa.
