# 510 — Retorno à campanha independente da paginação

2026-12-27 · T-345 · REQ-317 · horas: null

No cenário de retorno de `tests/e2e/party/party-session.spec.ts`, o filtro existente `q=Teimosos` localiza Os Teimosos mesmo quando só cabem duas linhas e a primeira página sem filtro exibe dois grupos de conclusão (509). O teste mantém `sort=name&order=asc` e exige a mesma URL completa ao encerrar a sessão.

Playwright com Chromium, MSW e um trabalhador, 10/10 execuções aprovadas. Em 1280×720 e 1280×1440, Continuar abriu `/grupo/party-os-teimosos` e Encerrar sessão voltou à campanha com filtro, ordenação e “Sessão encerrada.” na área de status. Também passaram o retorno à inicial (REQ-16) e os cenários de `campaign.spec.ts`, incluindo os tamanhos próprios dos testes de colunas e ordenação global com filtro. Prettier e git diff --check passaram.

Configuração temporária removida. Vite PID 19208 encerrado e porta 5173 liberada. Aplicação e FIXES intactos. As chaves duplicadas do mapa seguem pendentes.
