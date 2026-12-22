# 451 — Revisão da partida na Costa Velha

2026-12-22 · FEAT-30 · T-316 a T-321 · planejamento aprovado · D-164 · SPEC 2.118 · CONTRATO 1.132 · horas: null

## Objetivo e evidências

Organizar os nove relatos do teste de navegador do Momento 2. Gravação de 15h23min08s e captura do desfecho são de grupos diferentes.

| Ordem | Relato | Evidência e verificação pendente |
|---|---|---|
| T-316 | 6 | Vídeo de 0 a 12,9 s com 1 PA. O autor confirma que ainda não agiu. A captura com 0 PA após fuga é outro caso. PartySession lê turn.actionPoints. README §11.1 e CONTRATO FEAT-03/08 preveem 3 por padrão, configuráveis de 1 a 10 e copiados na criação. A configuração de hoje isoladamente não prova o valor inicial. Registrar configuração antes de criar um grupo de controle e resposta inicial antes de gastar PA. |
| T-317 | 1 | Aos 10 s, Caldeira de Cinza tem ilustração e Vila do Porto mostra madeira. PartyMap busca imageUrl pelo zoneId. RemoteImage usa o mesmo fallback para URL ausente e falha. Cruzar cadastro, ID, resposta da carta, carga e decodificação da imagem e visibilidade no navegador. Título carregado não comprova imagem carregada. |
| T-318 | 7 | A captura mostra “Fuga bem-sucedida”. PartySession monta RandomEventResult dentro de PartyMap com lastRandomEvent. Distinguir o desfecho recém-recebido do registro antigo. O autor escolheu retorno explícito. |
| T-319 | 2, 3, 4 | Seleção azul aos 1,4 s e 10 s. MapCamera controla o arrasto e a folha de estilos reserva duas colunas mesmo em repouso. Com carta de resultado elas ficam iguais. Testar arrasto sobre texto, clique, cancelamento e abertura e fechamento dos painéis. |
| T-320 | 5, 9 | Entre 4,3 e 7,1 s alternam as ampliações. A vaga mede 8 × 6 rem com recorte e a carta passa a 16 rem em posição absoluta. Conferir repouso, ampliação, foco, bordas, atributo básico com e sem arte e movimento reduzido. |
| T-321 | 8 | O botão atual abre DimensionCompletion da dimensão corrente. O autor quer ocultar as futuras. FEAT-19 define passagem por releaseOrder, que sozinho não comprova etapas cumpridas. Conferir condições obrigatórias, histórico do save e retomada antes de propor campos. |

## Verificação e retomada

Revisão do vídeo, captura, implementação, testes existentes e documentos por busca dirigida. Alterados SPEC-FRONTEND.md, este registro e o índice do devlog. Sem mudança de contrato ou código, testes automatizados e API real pendentes. O autor aprovou a fila e os critérios em 2026-12-22. As seis tarefas estão abertas. Iniciar pela T-316. Para mudanças de comportamento, primeiro reproduzir a falha com o ID do requisito. Validar a composição nas duas resoluções da suíte de navegador e devolver para revisão visual do autor.
