# 162 — Validação da FEAT-24 com API real

- **Data** 2026-11-30 · **Horas** `null`
- **Status** T-123 concluída · FEAT-24 `validado` · REQ-125 a REQ-127
- **Revisões** FE `370ee7b` · BE `b6ea1d1` (checkout local)
- **Documentos** CONTRATO v1.32 e ROADMAP v1.21 copiados integralmente do backend (a cópia anunciada ainda não estava aqui); depois CONTRATO v1.33, ROADMAP v1.22, spec v1.18.

Backend em `http://localhost:3333` (`CONTENT_DIR=test/fixtures/content LAB_ENABLED=true`), `/health` 200 com `contractVersion: "1.32"`. Vite em `http://localhost:5173` com `VITE_API_URL=http://localhost:3333` e `VITE_USE_MOCKS=false`.

A configuração encontrada não estava no padrão (`aiSimulationMaxRuns: 100`, `aiSimulationMaxRounds: 300`, sobra da medição do backend). Fiz `POST /lab/config/reset` antes dos cenários e de novo ao final.

## Cenários do contrato (HTTP direto)

| Cenário | Resultado |
| --- | --- |
| `GET /lab/config` | `defaults` 20 / 200 / 10 / 60; `limits` 1–100, 1–300, 0–100, 1–1000. Após o reset, `values = defaults`. |
| `PATCH { aiSimulationMaxRuns: 0 }` | 400 `LAB_CONFIG_INVALID`, `[{ aiSimulationMaxRuns, outOfRange }]`. |
| `POST` `fixture.test-dimension`, 2 IAs, 3 execuções, semente 42 | 200; `index` 0–2, `seed` 42–44, `maxRounds: 200`; as três com `completed: false`, `rounds: 200`, `knockouts: 0`; `completionRate: 0`, `meanRoundsToComplete: null`, nocautes 0; metas `{10, 0, true}` e `{60, null, false}`. Coerente com as fórmulas. |
| Mesmo pedido repetido | Corpo byte a byte idêntico (`cmp`). |
| `aiSimulationMaxRounds: 1` e mesmo pedido | 200; toda execução com `rounds: 1`, `meanRoundsToComplete: null`, `roundsToComplete = {60, null, false}`. |
| `aiCount 0, runs 21, seed 1.5, foo` | 400 `AI_SIMULATION_INVALID`, corpo igual ao do contrato. |
| `{}` | 400 com `required` para `dimensionCardId`, `aiCount`, `runs`, `seed`, nessa ordem. |
| `fixture.nope` | 404 `CARD_NOT_FOUND`, "Carta não encontrada." |
| `GET /parties` antes e depois | Mesmo hash MD5: nada gravado. |
| Laboratório desligado → 404 | Rodado depois, com o backend reiniciado com `LAB_ENABLED=false` (`/health` 200, `contractVersion: "1.33"`): `POST /lab/ai-simulations` e `GET /lab/config` → 404 `NOT_FOUND`, "Recurso não encontrado." |

## Tela (Chromium, roteiro descartável)

Seção "Métricas da IA": Dimensão de Teste, 2 IAs, 3 execuções, semente 42 → pedido, "Limite de rodadas: 200", "Taxa de conclusão: 0%", "Nenhuma execução concluída", metas "Atingida"/"Não atingida" e a tabela com 42/43/44, "Não", 200, 0, 0, iguais ao corpo HTTP. Com 0 IAs: status "Simulação do laboratório inválida." e "Use um valor entre 1 e 6." no campo, com o relatório anterior mantido.

Os e2e de `tests/e2e/lab/` com MSW desligado: 13 passaram, 8 falharam por números e cartas das fixtures do MSW (testes marcados "(MSW)", ex.: "Taxa de conclusão: 67%"). Não é defeito do produto; esses testes valem com o MSW ligado.

## Tempo de resposta

| Pedido | Tempo |
| --- | --- |
| 2 IAs × 3 × 200 | 0,40 s (repetição 0,27 s) |
| 6 IAs × 20 × 200 (padrões) | 5,5 s por HTTP; 4,9 s até a tabela na tela |
| 6 IAs × 100 × 300 (limites máximos) | 34,1 s |

`src/api/` não aplica timeout nem `AbortSignal`, então o pior caso não é cortado pelo cliente.

## Observações

- Com o conteúdo `fixture`, nenhuma execução conclui e nenhum membro sofre nocaute (nem nos 100 × 300). A exibição de "Sim", da média de rodadas e de nocautes diferentes de zero só está coberta pelos testes com MSW.
- Nenhum código alterado.
