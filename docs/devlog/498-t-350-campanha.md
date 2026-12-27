# 498 — Campanha com paginação por altura

2026-12-27 · T-350 · REQ-323 · D-180 · FEAT-49 · horas: null

Campaign.tsx e play.css reutilizam o fundo de Modo de jogo e compactam a composição de FIXES/ponto3.png. SavedGames.tsx estima de 1 a 10 jogos pela altura, reduz o tamanho se o conteúdo ultrapassar a janela e conserva acesso por rolagem quando nem uma linha cabe. A inicial mantém 10/25/50. Na campanha, nove cabeçalhos ordenam pela API desde a página 1 com os filtros atuais. Ações permanece sem botão de ordenação.

parties.ts aceita os tamanhos e chaves do CONTRATO v1.163. handlers.ts e partyFixtures.ts usam sequências prontas para o MSW (D-156). O cenário q=ordem representa S1 a S6 com S6 excluído. Combinações de filtros sem fixture continuam fora da simulação.

Falhas iniciais em parties.test.tsx e Campaign.test.tsx para as consultas novas e os cinco botões ausentes. Depois passaram 96 testes incluindo SavedGames.test.tsx, ordens ascendente, implícita e descendente em três páginas de dois, empates, ausências, tamanhos 1/9 e erros 0/11 e collection. TypeScript e ESLint passaram.

Chromium com MSW, três testes de campaign.spec.ts passaram. Em 1280×720, duas linhas para q=ordem. Da segunda página, Rodada retorna à primeira com Ordem 3 e inverte para Ordem 2. Sem rolagem vertical nas alturas 720, 900 e 1080 com largura 1280. Vite encerrado e porta 5173 liberada.

Retorno da T-245 recebido. CONTRATO v1.164 e ROADMAP v1.132 copiados do backend e conferidos por SHA-256. Cenários inalterados. GET /health em localhost:3333 confirmou ok e 1.164. Apenas leituras, sem alterar saves.

Com q=ordem e intervalo UTC [10:01, 10:05) de 27/12/2026, as nove chaves passaram nas três páginas de dois (total 5) em asc, desc e sem order. As cinco sequências novas coincidiram com a FEAT-49, inclusive S4 antes de S5 e dimensões ausentes no fim. Tamanhos de 1 a 10, 25 e 50 aceitos, padrão 10. Para 0, 11 e sort=collection, HTTP 400 com PARTY_QUERY_INVALID e campo correto.

Chromium sem MSW, filtro de grupo e dia local de 27/12. Confirmados os cinco novos cabeçalhos nos dois sentidos, filtros preservados e retorno à primeira página. Dimensões concluídas desc trouxe 1/4, 5/2 e 3. Ao voltar de 1080 para 720, uma medição antiga substituía a capacidade de 2 por 4. Reproduzido duas vezes. SavedGames.tsx agora descarta a redução obsoleta. Após a correção, 2, 4, 5 e 2 linhas em 1280×720, 1440×900, 1920×1080 e 1280×720, sem rolagem. Regressão em campaign.spec.ts. Integração aprovada. Preservar FIXES até validar os oito pontos.

Encerramento em 27/12/2026 · horas da sincronização: null

CONTRATO v1.165 e ROADMAP v1.133 copiados integralmente do backend e conferidos por SHA-256. FEAT-49 validada nos dois lados sem divergências. T-244, T-245 e T-350 concluídas. A validação integrada anterior permanece válida. Mantida a pausa obrigatória do ROADMAP §3 antes do Momento 3, inclusive para trabalho preparatório, até autorização explícita do autor.
