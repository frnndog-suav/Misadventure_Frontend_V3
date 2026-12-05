# 247 — Cura imediata em partida com a API real

- **Data** 2026-12-04 · **T-192** · **FEAT-37** · **REQ-194**
- **Retomada** Devlog 246 e os três saves preparados pelo backend.
- **Horas da sessão** `null`.

Frontend em Chromium com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false`. O `GET /health` anunciou a versão 1.62. Todos os saves abriram com Lia em 15/22 PV. Os três POSTs de ação saíram da interface para a API real e voltaram com HTTP 200, sem interceptação por service worker.

| Save | Ação | Esperado | Observado na interface |
| --- | --- | --- | --- |
| `4db80e65-e0d8-4d1f-b1f7-288cfde466ad` | **Usar habilidade** em Preparar fora de combate | 17/22 PV e 3 PA | 17/22 PV e 3 PA preservados. O painel mostrou o nome `Descanso do P?nei`, grafia também devolvida pelo catálogo para a habilidade `descanso`. |
| `44296dc7-7812-4865-b72a-751adf320928` | **Resolver evento** na Fonte da T-192, com mínimo de 1 Vigor atendido | Êxito e 18/22 PV | **Êxito**, “A fonte recupera 3 PV.” e 18/22 PV. |
| `4e01475f-5968-4dea-8d1f-ef690e1d8c47` | **Desistir** e **Confirmar desistência** na Fonte da T-192 | Revés e 16/22 PV | Na reabertura, **Revés por desistência**, “A fonte recupera 1 PV.” e 16/21 PV. O GET persistido confirmou 16 PV, máximo 21, vida base 20 e Pico 9. |

A desistência reduziu o Pico de 10 para 9, conforme o README §14.3. O máximo de vida passa de 22 para 21 pela fórmula do README §7.4, que arredonda 20 × 1,09 para baixo. A cura de 1 PV foi confirmada e o denominador do cenário de revés deve ser 21. O teste registrou o POST original e conferiu o resultado visual do revés na reabertura, sem repetir a ação.

A primeira instância do Vite, na porta 5182, recebeu bloqueio de CORS. A validação foi feita na porta 5173, origem autorizada pela API. As instâncias iniciadas para esta etapa foram encerradas e ambas as portas ficaram sem processos escutando. Somente este registro e o índice do devlog foram alterados. A T-192 permanece aberta para as combinações sem evidência de execução ou expiração listadas no devlog 245.
