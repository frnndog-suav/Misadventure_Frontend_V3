# 167 — Campanha com IA validada e pausa obrigatória

- **Data** 2026-11-30
- **Status** T-128 concluída · REQ-128 a REQ-136 · T-104 e T-105 fechadas
- **Documentos** spec v1.24, ROADMAP v1.24 (pausa). Contrato sem mudança (v1.33).
- **Revisões** frontend `157a898` + esta entrada (só docs); backend `8329cab` ("fix/read legacy saves without ai simulation keys"); `GET /health` → `contractVersion` 1.33.

## Objetivo

Validar no Chrome, com `VITE_USE_MOCKS=false` e a API real, uma campanha com ajudantes de IA até a conclusão da dimensão, nos dois desfechos (congelado e sucessora), e entregar a versão jogável para o teste do autor antes do Momento 3.

## Ambiente

- API `http://localhost:3333`, laboratório ligado, conteúdo `fixture` (perfil "base" do preparador da FEAT-19). Conclusão na Mina Velha (`fixture.old-mine`): 3× `fixture.shard`, prêmio 100 de ouro + 1× `fixture.blade-of-dusk`, sem chefe. Sucessora `fixture-next.next-dimension` em rascunho no início.
- Frontend `npm run dev` em `http://localhost:5173` (`.env.development.local`: `VITE_API_URL=http://localhost:3333`, `VITE_USE_MOCKS=false`). Chrome 1280×720 via Playwright (`channel: 'chrome'`).
- Saves do backend (Lia, Guerreiro, 3 ajudantes): congelado `af6d5815-2c6f-4ee5-8334-bf47a22cbec2` (humano `07a1cfc6-…`), sucessora `743ce6aa-074f-46ba-acc0-44e43cb5240f` (humano `ce09f2ba-…`).

## Resultados

| Cenário | Resultado |
|---|---|
| Congelado (HTTP) | `move` → Mina Velha e `completeDimension` 200; `next: {type:"frozen"}`, `status: "frozen"`; 4 membros com `peakDelta` 25, `gold` 100 e 1× Lâmina do Crepúsculo no inventário; `completionItems` vazio. `POST …/session` → 409 `PARTY_FROZEN`. |
| Menu de saves | 1ª tentativa: `GET /parties` → 500 (saves antigos sem as chaves da FEAT-24; corrigido no backend `8329cab`). Depois: 200, "T-128 congelado · Congelado · aguardando a próxima dimensão" (`01-menu-congelado.png`). Grupo congelado mostra o recibo (`02-grupo-congelado.png`). |
| Descongelar | `POST /lab/content/cards/fixture-next.next-dimension/publish` → 200; lista mostra o save "Pausado" (`03-menu-descongelado.png`); `POST …/session` → 200 na Segunda Dimensão, `next.type: "nextDimension"`, avanço da IA até uma oferta de negociação. |
| Sucessora (Chrome) | Lia levada à Mina Velha por HTTP; clique em "Concluir dimensão (1 PA)" na tela → diálogo "Dimensão concluída: Dimensão de Teste" com prêmio e Pico +25 de cada membro e "Próxima dimensão: Segunda Dimensão" (`04-sucessora-*.png`). API: `dimension.dimensionCardId` `fixture-next.next-dimension`, todos em `fixture-next.city`, Pico 35, ouro 110, mão da Lia 7, nova ordem com IA primeiro. |
| Vez da IA na sucessora | A IA 1 abriu `pendingTrade` (Lâmina por 22 de ouro); só `respondToTrade` para a Lia (FEAT-23). "Recusar" na tela → avanço até "Vez de Lia", rodada 1, 3 PA (`05-sucessora-vez-lia.png`); revisão 8. |

Capturas em `test-results/t128-chrome/` (não versionado). Script de condução: BFS pelas travessias, recusa de convites e ofertas, `endTurn` quando sem PA (scratchpad da sessão, não versionado).

## T-104 e T-105

- T-104 (devlog 136) ficou aberta por "versão da API divergente". Hoje o health informa 1.33 e a FEAT-20 está `validado` (contrato v1.10); os fluxos de ajudantes foram exercitados de novo aqui.
- T-105 (devlog 142) ficou verificada com MSW; a validação integrada da FEAT-21 foi feita na T-108 (devlog 145). Caixas fechadas sem mudar código.

## Roteiro da campanha com IA (para o autor)

Pré-requisitos: backend no ar com `LAB_ENABLED=true` e o conteúdo `fixture`; na raiz do frontend, `.env.development.local` com `VITE_API_URL=<url da API>` e `VITE_USE_MOCKS=false`; `npm run dev`; Chrome em `http://localhost:5173`.

1. Menu inicial → botão "Novo jogo". Preencha o nome do grupo, o personagem, a classe Guerreiro e 3 ajudantes; crie. Deve abrir a tela do grupo com 4 membros na "Ordem dos jogadores".
2. Na tela do grupo, abra a sessão ("Continuar"). Se a IA vier primeiro, as vezes dela são apresentadas em sequência (pode pular); termina em "Vez de <seu personagem>".
3. Jogue algumas vezes: Movimentar, Iniciar evento, Encerrar a vez. Ao receber convite de combate ou oferta de negociação da IA, aceite ou recuse; o jogo só segue depois da resposta.
4. Doe os 3 Fragmentos: `POST /lab/parties/<partyId>/members/<memberId>/grants` com `{"type":"card","cardId":"fixture.shard","quantity":3}` (os IDs estão na URL do grupo e na API). Recarregue: "Itens de conclusão" mostra 3× Fragmento.
5. Leve o personagem à Mina Velha e clique em "Concluir dimensão (1 PA)". Com a sucessora em rascunho: diálogo com o prêmio e "O save ficou congelado…"; o menu mostra "Congelado · aguardando a próxima dimensão" e "Continuar" é recusado com a mensagem do save congelado.
6. Publique `fixture-next.next-dimension` (editor do laboratório ou `POST /lab/content/cards/fixture-next.next-dimension/publish`). O save passa a "Pausado"; "Continuar" abre a Segunda Dimensão.
7. Caso de borda: com a sucessora publicada desde o início, a conclusão leva direto à Segunda Dimensão, com todos na cidade inicial nova e a mão de 7 cartas. Recarregue: o recibo e a dimensão se mantêm.

## Checks

Só docs (spec, roadmap, devlog). Nenhum código mudou; nenhum teste afetado. `npm run format` não se aplica a `docs/` (D-12).

## Dependência do backend

Pausa nos dois repositórios: o backend recebe o ROADMAP v1.24.

## Commit sugerido

`docs/t-128 ai campaign validation and mandatory pause`
