# 488 — Contrato da FEAT-48 acordado

2026-12-26 · FEAT-48 · T-341 · SPEC 2.158 → 2.159 · CONTRATO 1.158 → 1.159 · ROADMAP 1.125 → 1.126 · status: aguardando revisão

## Objetivo

Conferir a resposta do backend sobre a FEAT-48 e fechar o acordo.

## Decisões

- **Aceito sem mudança de formato.** Rotas, tipos e os doze cenários são os da v1.158. O backend corrigiu um texto: `PartySummary` ganha dois campos, não quatro.
- **O `active` espera a abertura da sessão (REQ-318).** Todo `POST /session` aceito apaga a marca de tempo. A tela da partida abre a sessão ao entrar e pode reabri-la no meio (`openSession` em `src/features/party/PartySession.tsx`). Um aviso enviado antes da resposta seria perdido.
- Os outros esclarecimentos não mudam a spec. Os avisos já param em `404` e `409` (REQ-318), e `playTimeSeconds: null` já esconde a linha da conclusão (REQ-319).

## Passos

1. Comparação dos três arquivos trazidos com os daqui: o README é idêntico; no CONTRATO e no ROADMAP só mudou o que o backend descreveu.
2. Cópia do CONTRATO e do ROADMAP.
3. Spec: T-341 concluída e REQ-318 com a ordem entre abertura e aviso.

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md` e `docs/devlog/`.

## Como verificar

Em `docs/CONTRATO.md`, a seção FEAT-48 está `acordado` e termina com "Esclarecimentos (v1.159, BE)". Nada muda no produto.

## Problemas

Nenhum. `src/` ainda não tem tipos nem fixtures da FEAT-48; eles entram na T-343.

## Checks

A suíte não rodou: só documentos mudaram.

## Backend

Nenhum aviso agora. O backend ainda vai implementar a FEAT-48; a T-347 espera a entrega dele.

## Commit sugerido

`docs/t-341 feat-48 contract agreed`
