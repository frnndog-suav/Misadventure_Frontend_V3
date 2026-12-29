# 541 — FEAT-53 contra a API real

2026-12-29 · T-384 (parte da FEAT-53) · REQ-362 · SPEC-FRONTEND v2.200 · CONTRATO v1.179 · ROADMAP v1.150 · status: aguardando revisão

## Objetivo

Aplicar a entrega do backend (T-256, CONTRATO v1.178, ROADMAP v1.149) e validar os seis cenários da Técnica de classe com o MSW desligado e a API em `http://localhost:3333` (health 1.178), nos sete grupos "FEAT-53".

## Resultado

| # | Observado | Onde foi visto | Resultado |
| --- | --- | --- | --- |
| 1 | Guerreiro com Técnica de Força e de Resistência; Ladino com Técnica de Destreza | API e tela (etapa Classe) | passou |
| 2 | `endurance` → Técnica de Resistência; sem o campo → `strength`; `luck` → `400` `PARTY_INVALID`, `techniqueAttribute`, `notEssential` | tela, com o grupo relido na API; `luck` pela API | passou |
| 3 | Mão 7 → 6, deck 53 → 52, descarte 0 → 2, Vigor 10 → 9, 3 pontos de ação antes e depois, "Já usada nesta vez." | tela, com o grupo relido na API (`ready`) | passou |
| 4 | Pagar 1 carta (mão 6), usar a Técnica com outras 2 (mão 5, Vigor 9), desistir (mão 6): só a carta paga é reposta | tela, com o grupo relido na API (`encounter`) | passou |
| 5 | "Indisponível em combate.", "Falta 1 de Vigor.", "Precisa de 2 cartas na mão.", "A classe não está ativa." e "Sem carta básica de Força no deck."; nos cinco, `409` `techniqueUnavailable` e grupo idêntico depois | motivo na tela, sem botão de uso; recusa pela API | passou |
| 6 | Depois de "Encerrar a vez", rodada 2 e Técnica disponível | tela, com o grupo relido na API (`ready`) | passou |

Também conferido:

- Recusas no `ready`, com o grupo idêntico depois: uma carta → `400` `wrongCardCount`; carta repetida → `400` `duplicateCard` em `discardCopyIds.1`; cópia fora da mão → `409` `notInHand`; segundo uso na mesma vez → `409` `techniqueUnavailable`.
- `techniqueAttribute: 7` → `400` `notString`.
- Durante um encontro, a Técnica só muda `eligibleHandCopyIds`, que acompanha a mão. Medido em sete encontros de grupos próprios.

Nada foi corrigido.

## Achado fora dos cenários

O motivo `paymentRestricted` de `ACTION_NOT_ALLOWED` não está em `actionNotAllowedDetails` (`src/api/parties.ts`). Uma recusa com ele cai no erro genérico, e a tela mostraria "Servidor indisponível. Tente novamente." no lugar da mensagem do backend. A lacuna é anterior: o motivo vem do complemento "Restrições de pagamento" (T-194) e vale para qualquer ação. Visto na leitura do código, não reproduzido na tela. Fica para o autor decidir.

## Limites

- Não exercitados: `paymentRestricted`, a recusa na vez de outro (os grupos são solo) e `Idempotency-Key`.
- `ready`, `encounter` e `combat` foram consumidos. Os outros quatro só tiveram a sessão aberta e recusas.
- Os 11 grupos criados na validação foram apagados.

## Como verificar

Peça grupos novos ao backend, rode `VITE_USE_MOCKS=false VITE_API_URL=http://localhost:3333 npm run dev` e abra `/grupo/<id>`. O avatar de Lia abre o resumo, com a Técnica.

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md`, este devlog, o índice (539 passa a concluída) e `docs/devlog/tempo.html`. Nenhum arquivo de `src/` mudou.

## Checks

Testes, lint e build não rodaram: só documentos mudaram.

## Backend

Falta o backend copiar o CONTRATO v1.179 e o ROADMAP v1.150 (Aviso de backend dado). A T-384 continua aberta só pela revisão dos textos de ajuda.

## Commit sugerido

`docs/validate feat-53 against real api`
