# 459 — T-321: objetivos validados contra o backend real

2026-12-22 · FEAT-19 · T-321 · REQ-301 · SPEC 2.127 · CONTRATO 1.135 · ROADMAP 1.100

## Objetivo

Percorrer os cenários do aditivo "Objetivos da coleção" sem MSW, com persistência após recarregar.

## Decisões

A seção do contrato continua `implementado (BE)`: o cenário "Com chefe" não rodou, porque o perfil do backend não tem chefe final. `CONTRATO.md` e `ROADMAP.md` são a cópia do backend, sem mudança daqui.

## Passos

1. `VITE_USE_MOCKS=false VITE_API_URL=http://localhost:3000 npx vite --port 5173 --strictPort` (o CORS do backend só aceita a porta 5173).
2. Respostas da API comparadas com o contrato; popover aberto no Chromium em cada grupo, antes e depois de recarregar. O `playwright.config.ts` força o MSW, então a validação usou um script avulso, não a suíte.
3. Ordem: concluir "T-237 Congelar", recarregar congelado, publicar `fixture-next.next-dimension`, retomar "Congelar" e concluir "T-237 Passagem".

## Resultados

| Cenário | Grupo | Resultado |
|---|---|---|
| Início | T-237 Inicio | passou |
| Parcial | T-237 Parcial | passou |
| Requisito cumprido | T-237 Congelar e Passagem, antes de concluir | passou |
| Itens divididos | T-237 Divididos | passou |
| Concluir e congelar | T-237 Congelar | passou; ao retomar, sucessora em `current` e o mesmo `completedAt` |
| Concluir com próxima | T-237 Passagem | passou |
| Sem conclusão | "Segunda Dimensão" (`steps: []`) | passou |
| Grupo inexistente | `GET /parties/nope` | passou (404 `PARTY_NOT_FOUND`) |
| Com chefe | — | **não rodou**: exige dimensão com `finalBoss` |

`completedAt` é igual ao de `lastDimensionCompletion` em Congelar, Passagem e Historico.

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md`, `docs/devlog/`. Nenhum código.

## Como verificar

Com o app como no passo 1, abrir "Objetivos" em `/grupo/63d0030f-d19d-44be-9c3d-14c561087db0`: "Dimensão de Teste Concluído" e "Segunda Dimensão Atual", também depois de recarregar.

## Problemas

- O save congelado não abre a sessão (409), então o popover não aparece nele. O histórico do congelado foi conferido pela API e, depois da retomada, na tela. "Nenhuma dimensão em andamento." só foi vista no MSW.
- Defeito do frontend, fora da T-321 e não corrigido: ao concluir com próxima dimensão, o painel da zona antiga (`PartyMap.tsx`) fica aberto no canto superior esquerdo, com título "…" e "Travessias com: nenhuma", atrás do resumo da conclusão. Some ao recarregar.

## Checks

Formatação: ok. `npx vitest run src/lab` (lê o índice do devlog): uma falha em `EditorPage.test.tsx` e o worker do `CardForm.test.tsx` cortado pelo limite de 100 s; rodados à parte, ambos passam (56 e 229 testes). Sem código alterado, o resto da suíte não foi repetido.

## Backend

Aviso de backend dado: um grupo de teste com `finalBoss`, para fechar o aditivo.

## Commit sugerido

`docs/t-321 objectives validated against real backend except boss`

## Revisão 2026-12-22 — cenário "Com chefe"

SPEC 2.128 · CONTRATO 1.136 · ROADMAP 1.101. Mesmo roteiro, com `VITE_API_URL=http://localhost:3001` (perfil com chefe final). API e popover conferidos antes e depois de recarregar.

| Grupo | Resultado |
|---|---|
| T-237 Chefe 2 de 3 (`9463c671-e4b9-4764-8c5a-45494e41788d`) | passou: "tem 2, falta 1"; o chefe não aparece |
| T-237 Chefe 3 de 3 (`5de5b4d7-db4e-4690-9e78-1d986bc102e6`) | passou: "Concluir a dimensão em Mina Velha" e "Chefe final: Guardião da Mina Velha · Sem fuga" |

Com isso são 9 de 9 cenários, sem divergência: o aditivo passa a `validado`. O combate com o chefe não foi iniciado. O defeito do painel de zona órfão continua aberto. Nenhum código mudou.

Backend: levar `CONTRATO.md` v1.136 e `ROADMAP.md` v1.101.

Commit sugerido: `docs/t-321 collection objectives validated`
