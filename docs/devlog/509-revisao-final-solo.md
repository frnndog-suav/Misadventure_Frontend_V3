# 509 — Revisão final dos oito pontos solo

2026-12-27 · T-348 a T-356 · REQ-321 a REQ-329 · D-180 · horas: null

Retomada de 505 a 508 em `f32c775`. As três correções foram confirmadas. Sem nova regressão visual observada nas capturas do Chromium com MSW. Mantidas as limitações das fixtures de 505. A validação real da FEAT-49 continua registrada em 498.

| FIXES | Resultado |
| --- | --- |
| 1 · Build | Em 1280×720 as dicas de Força e Destreza preservam contador, aviso e rodapé. Encaixe aprovado também em 900 e 1080 px de altura. |
| 2 · Modo | Fundo e zoom coincidem com Novo jogo. Movimento reduzido respeitado. |
| 3 · Campanha | Duas linhas em 720 px, redimensionamento, filtro e ordenação global passaram. Há uma falha no teste de retorno descrita abaixo. |
| 4 · Classe | Detalhes, lista e navegação acessíveis sem rolagem no piso. |
| 5 · Mão | Troca de ampliação estável em 1280×720 e 2560×1440. |
| 6 · Objetivos | Painel, dicas e movimento reduzido passaram. Membros e pontos de ação separados em 360×600 e 1280×720. |
| 7 · Mapa | Setas e elevação por foco e cursor passaram, inclusive acesso em janela estreita. Persiste aviso do React. |
| 8 · Encontro e pagamento | Carta, ações, inventário paginado, indicadores, confirmação, recusa e pagamento passaram. Avatar mantido na recarga e isolado entre testes. |

## Evidências e pendências

Vitest 565/565 em nove arquivos, incluindo Continuar e Encerrar. Playwright com um trabalhador em cópias temporárias instrumentadas para console e capturas. Rodada principal 32/33 e complemento REQ-299 4/4. Os cenários de REQ-321 a REQ-329 passaram.

- REQ-317 em `tests/e2e/party/party-session.spec.ts:527` esgotou 30 s antes de clicar em Continuar. Com `sort=name&order=asc` em 1280×720, as duas primeiras linhas são de conclusão e Os Teimosos fica fora da página. A repetição com altura ampliada para 1440 px passou, preservando consulta e mensagem de sessão encerrada. Pendente tornar a seleção do grupo independente da paginação e repetir no piso.
- React em `src/features/party/PartyMap.tsx:303–304`. Ao abrir a zona, os irmãos ZoneArt e ZonePopoverBody recebem a mesma chave `fixture.gray-harbor`, pois chosen vem de cards.get(chosenId). Reproduzido no mapa e no retorno de encontros. Não houve perda visual observada, mas a identidade dos filhos é ambígua. Pendente distinguir as chaves e verificar o console.
- MSW avisou em GET de navegação para `/jogar` e recargas de `/grupo/fixture.party-with-5-helpers` e `/grupo/party-os-teimosos`. As páginas carregaram. Nenhuma chamada de API sem handler identificada. Os 400 e 409 ocorreram nos cenários de erro e recusa simulados.

Vite PIDs 39824 e 13220 encerrados, porta 5173 liberada. Revisão documental, sem alteração funcional. Aprovação integral pendente. FIXES preservado, sem arquivamento ou avanço.
