# 260 — Defesa de passiva inimiga por histórico elemental

**2026-12-05 · T-192 · REQ-194 · Horas da sessão `null`**

O modal de habilidades de inimigo ganhou a opção **Adicionar Defesa por histórico elemental** para passivas de alvo próprio em combate. Ela acrescenta +4 de Defesa, com bônus editável, e explica que a condição começa no primeiro uso elemental do próprio inimigo e deixa de valer se o histórico do combate incluir um uso sem elemento ou de outro elemento.

Em `src/lab/editor/ruleControls.tsx`, a autoria reaproveita o controle da Defesa por contagem de vivos. O efeito usa `whileUsedAbilitiesSameElement`, custo vazio, um `modifierFlat` em `defense`, duração `immediate` e marca nula, conforme o CONTRATO v1.67 §2.16 e a evidência de domínio do devlog 056 do backend.

`src/lab/editor/CardForm.test.tsx` confirmou com MSW os PUTs com +4 e +5, novo GET e reabertura com o valor editado, preservando integralmente um efeito importado com duas ativações. A regressão de contagem de vivos também passou. Em `tests/e2e/editor/card-rules.spec.ts`, passaram os dois cenários de teclado no Chromium com MSW ligado, incluindo foco por Tab, criação por Enter, ajuste por seta e reabertura do modal. Typecheck e ESLint dos arquivos de código alterados passaram.

Pendência na API real: criar a carta pelo modal e conferir Defesa efetiva 4 depois de um uso próprio de Fogo e 0 no controle com uso sem elemento. Como caso de borda, conferir a queda de 4 para 0 se o mesmo inimigo usar outro elemento no mesmo combate.

## Validação no Chromium com a API isolada

Em 2026-12-06, o `GET /health` de `http://localhost:3334` retornou 200 com contrato 1.66. A v1.67 só registra no histórico e não muda o §2.16. Na coleção de teste `t192-defense-mxamiv37`, foram publicadas as variantes `.hist`, `.hist-controle` e `.hist-troca`. Todas têm o mesmo Alvo neutro de 30 PV, Defesa base 0 e comportamento Agressivo.

- `.hist`: habilidade Chama, de Fogo.
- `.hist-controle`: habilidade Golpe, sem elemento, com a passiva completa.
- `.hist-troca`: Chama de Fogo, com Poder 2 e recarga 2, e Maré de Água, com Poder 1. Pela IA Agressiva (README 19.6), o inimigo usa Chama no primeiro turno e Maré no seguinte.

No Chromium, com MSW desligado e service workers bloqueados, a passiva de `.hist` tinha só o efeito legado de reação a Fogo. Ela recebeu o efeito pelo botão **Adicionar Defesa por histórico elemental** com o valor inicial +4 e foi salva por PUT (200). O corpo enviado tinha `whileUsedAbilitiesSameElement`, custo vazio, `modifierFlat` +4 em `defense`, duração imediata e marca nula. A reabertura em nova página fez GET (200), mostrou Defesa 4 e a ajuda sobre usos sem elemento ou de outro elemento. O GET confirmou o efeito legado íntegro, e a carta continuou publicada.

Cada combate usou um save solo novo de Guerreiro na Vila do Porto. O save tinha Pico inicial 1, a carta da variante como única no deck urbano e a arma de teste equipada em Preparar depois da doação do laboratório. O jogador encerrou o primeiro turno sem atacar e, depois do turno do inimigo, usou o Golpe de teste, sem elemento e de alvo único.

| Variante | Save | Resultado na projeção e na tela |
| --- | --- | --- |
| Uso próprio de Fogo | `0baf617d-a5f9-446b-88f5-d57cb7c9b8e3` | Defesa efetiva 0 no início e 4 depois do uso de Chama. O Golpe causou 18 de dano e deixou 12/30 PV. |
| Controle com uso sem elemento | `b067211c-6fd8-48ac-8fc9-72f1f624f01b` | Defesa efetiva 0 depois do uso de Golpe. O Golpe causou 22 de dano e deixou 8/30 PV. |
| Fogo e depois Água | `ea241536-bd8f-4d4c-8506-5790ed7bc468` | Defesa efetiva 4 depois de Chama, com o golpe deixando 12/30 PV. Depois de Maré, no ciclo 3, caiu para 0. |

Os usos do inimigo foram confirmados por `abilityStates` (`usesRemaining` 0 na habilidade do turno). A tela do grupo mostrou os mesmos PV da projeção. O recorte da Defesa por histórico elemental está validado na API real. O deck urbano da Costa Velha voltou ao original, conferido por GET, e o Pico inicial voltou a 10. A API isolada continuou em execução, e o Vite foi encerrado. A cobertura mais ampla da T-192 segue aberta. Horas da sessão `null`.
