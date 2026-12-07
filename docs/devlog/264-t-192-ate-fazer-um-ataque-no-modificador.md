# 264 — «Até fazer um ataque» no modificador temporário

**2026-12-06 · T-192 · REQ-194 · FEAT-37 · Horas da sessão `null`**

O efeito guiado dos devlogs 261 a 263 ganhou a quarta opção da lista **Duração do efeito N**: **Até fazer um ataque** (`untilAttackMade`), sem campo de quantidade. O texto gerado, enquanto não editado à mão, fica «Ataque +2 até fazer um ataque.». Ao trocar dela para ciclos ou turnos, a quantidade volta a 2.

**Decisões.**

- Evidência: devlog 175 do backend, registrada no 245. CONTRATO v1.67 sem alteração. O ataque que consome o status usa o bônus; erro e vitória também consomem.
- A ajuda deixou de afirmar «Sempre termina junto com o combate»: o backend só provou isso para as três durações anteriores. Agora diz que, com as três primeiras, termina junto com o combate.
- `untilAttackMissed` e `untilDamageTaken` seguem fora do modal até a decisão do autor sobre a divergência do 245.
- Código: `src/lab/editor/ruleControls.tsx` (`GuidedBuffDuration`, `guidedBuffDurations`, `guidedBuffCount`, `guidedBuffDuration`, `guidedBuffText`, ajuda).

**Testes.** Novo REQ-194 em `src/lab/editor/CardForm.test.tsx` («grava a duração até fazer um ataque sem quantidade e reabre»): sem campo de quantidade, texto gerado, PUT com `{kind:'untilAttackMade'}`, reabertura e volta a ciclos com 2. O teste do 263 passou a esperar as quatro opções. Ambos falharam primeiro pela opção ausente. O e2e de teclado de `tests/e2e/editor/card-rules.spec.ts` desce até a nova opção e confere a reabertura.

**Validação real.** Concluída em 2026-12-06 no Chromium com a API isolada (seção abaixo).

**Commit sugerido.** `feat/t-192 add until attack made duration to combat buff`

## Validação no Chromium com a API isolada

Em 2026-12-06, `GET /health` de `http://localhost:3334` retornou 200 com contrato 1.66 (a v1.67 só registra histórico). O Vite rodou com `VITE_API_URL=http://localhost:3334` e `VITE_USE_MOCKS=false` na linha de comando, com service workers bloqueados.

As cartas `.furia`, `.furia-alvo` (30 PV) e `.furia-borda` (1 PV) da coleção `t192-defense-mxamiv37` não existiam mais. Por decisão do autor, foram recriadas e publicadas com os mesmos dados dos devlogs 261 a 263 (Fúria sem efeitos; inimigos copiados de `.controle` sem habilidades) e ficam na coleção.

**Modal.** Na Fúria, **Adicionar modificador por turnos de combate próprios**, Ataque, **Bônus do efeito 1** 2 e **Duração do efeito 1** «Até fazer um ataque»: PUT 200 com `duration` `{kind:'untilAttackMade'}`, marca `buff` e texto «Ataque +2 até fazer um ataque.». A reabertura em nova página (GET 200) mostrou Ataque, 2 e essa duração, sem campo de turnos nem de ciclos.

**Combates.** Save solo novo de Guerreiro na Vila do Porto, Pico inicial 1, a carta de combate como única do deck urbano e a arma equipada em Preparar. Valores de `members[0].player` na resposta de cada ação:

| Save | Sequência | Ataque efetivo e status |
| --- | --- | --- |
| `4e8da96b-d04f-4b5e-bc18-e2d9d75c635d` | `.furia-alvo`: Fúria, ataque básico, `endCombatTurn` | 6 sem status → 8 com `buff`, `untilAttackMade` e `remaining` null → ataque: inimigo de 30 para 22 PV (bônus usado), Ataque 6 sem status, combate aberto → 6 sem status no ciclo 3. |
| `d0d1f6a5-f4de-4885-91bc-d4367de80ccf` | `.furia-borda`: Fúria e ataque básico | 8 com o status → combate fechado, Ataque 6 e sem status. |

O recorte está validado na API real. A Fúria ficou com «Ataque +2 até fazer um ataque.». O deck urbano da Costa Velha voltou ao original, conferido por GET, e o Pico inicial voltou a 10. O Vite foi encerrado e a porta 5173 ficou sem escuta; a API continuou no ar.

**Commit sugerido da validação.** `docs/t-192 record attack made real api validation`
