# 532 — Ataque e tipografia das cartas de evento

2026-12-28 · REQ-117, REQ-245, REQ-252, REQ-338 e REQ-339 · Horas da sessão `null`

Em `PartySession.tsx`, o envio de `combatAttack` não escreve no rodapé, inclusive com ajudantes. O botão fica bloqueado até a resposta. O turno, o ciclo e as recusas continuam visíveis.

Em `RandomEventFace.css`, os eventos aleatórios e de combate usam IM Fell English regular na ambientação. O corpo passou de 10–16 px para 11–17 px. Em `index.css`, o detalhe ampliado passou de 9,2 para 10 px.

O cenário REQ-117 de `party-session.spec.ts` falhou com a mensagem de confirmação e passou no Chromium com MSW após a correção. A recusa manteve os participantes e liberou nova tentativa. Passaram 64 testes da arena e das duas faces. O Chromium confirmou a família e o estilo regular em uma amostra CSS. A composição com a carta do vídeo não foi revista na API real.
