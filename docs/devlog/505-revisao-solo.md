# 505 — Revisão dos oito pontos solo

2026-12-27 · T-348 a T-356 · REQ-321 a REQ-329 · D-180 · horas: null

Retomada de 494 a 504. Comparação em Chromium com MSW, com capturas a 1280×720 e quadros locais dos três vídeos de FIXES. Os dados de teste têm menos classes, zonas e membros que as referências. A comparação considera disposição e interação. A integração da FEAT-49 permanece registrada em 498, sem nova consulta à API real.

| FIXES | Resultado observado |
| --- | --- |
| 1 · build | O círculo, ajuda, painel, modificadores e rodapé cabem sem a rolagem do vídeo em 720, 900 e 1080 px de altura. **Divergência em 1280×720**. No Guerreiro, manter o cursor em Força e clicar atualiza o total para 61, mas a dica cobre o contador e o aviso verde. Aos 150 ms, o aviso ocupa x 766–830, y 349–376 e a dica x 767–1055, y 302–505. No Ladino, Enter duas vezes e Delete duas vezes em Destreza deram 41, 42, 41, 40 com sinais e cores corretos. A dica de Destreza sobrepõe parte de Criar grupo. |
| 2 · modo | A composição com modos e ordem da campanha ganhou o fundo de Novo jogo. Imagem e animação coincidem e o zoom para com movimento reduzido. |
| 3 · campanha | A lista antes cortada mostra duas linhas, paginação e Voltar em 720 px. Passaram redimensionamento, ordem global e preservação do filtro. |
| 4 · classe | Guerreiro e Ladino cabem com seleção à direita e navegação visível. Em 520 px de altura, Voltar ao topo funciona. A lista extensa da referência não está na fixture. |
| 5 · mão | Em vez de duas ampliações simultâneas como no vídeo a 1,3 s, uma carta por vez na sequência 3, 4, 3, 2, 3. Estável em 1280×720 e 2560×1440, inclusive com movimento reduzido. |
| 6 · objetivos | Lia aparece uma vez, antes do progresso do grupo. Painel monoespaçado com dica, transição e Escape. Em 360×600 o painel cabe, mas Membros se sobrepõe aos pontos de ação no cabeçalho da mesa. A verificação com dois membros foi automatizada. |
| 7 · mapa | Setas nos intervalos, madeira com sombra e elevação de 5 px por foco ou cursor sem mover as setas. Movimento reduzido desliga a elevação. Passou o cenário de janela estreita. |
| 8 · encontro e pagamento | O vídeo alternava formulário e carta entre 0, 3,6 e 5,5 s. Carroça na estrada mostra ambos simultaneamente, com equipamentos e inventário laterais. Passaram paginação, indicadores, retorno, recarga do avatar, confirmação de Força Aprimorada com custo e Sim/Não, recusa e pagamento de h2 com uma paga e uma restante. Há falha de isolamento do avatar no Vitest. |

## Verificações e pendências

Playwright com um trabalhador. Cópias temporárias dos cenários com capturas passaram em 15 de 16 casos. O seletor temporário de Força perdeu a cedilha na gravação do script. Corrigido o seletor, o relatório ampliado registrou 31 de 31, incluindo a build. O PowerShell sinalizou saída de erro no aviso de NO_COLOR. Persistiram avisos de navegação sem handler MSW e chaves duplicadas. Vite PID 30052 encerrado e porta 5173 liberada.

Vitest com filtros NewGame, Campaign, GameMode, SavedGames, PartySession, EffectsPanel, parties e Popover (.test) registrou 563 de 565. Em src/api/parties.test.tsx os cinco casos REQ-16 passam isolados. Incluindo antes o REQ-152 de escolha do avatar, Continuar e Encerrar recebem test-avatar-b onde esperavam null. O handler recupera o avatar por grupo do sessionStorage e o teste recria apenas o cliente de consultas. A reprodução aponta para estado compartilhado nos testes. Não houve falha equivalente no fluxo de recarga do navegador.

Sem alterações funcionais. Aprovação integral pendente pelas sobreposições e pelas duas falhas. Retomar pela visibilidade do contador e dos avisos da T-348. FIXES preservado, sem arquivamento ou avanço de etapa.
