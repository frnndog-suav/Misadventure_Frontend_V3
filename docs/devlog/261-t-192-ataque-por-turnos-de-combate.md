# 261 — Ataque por turnos de combate próprios na arma

**2026-12-06 · T-192 · REQ-194 · Horas da sessão `null`**

O modal de habilidades de equipamento ganhou a opção **Adicionar Ataque por turnos de combate próprios**. Ela aparece só para habilidade executável direcionada, de alvo próprio e com momento de uso «Em combate», o contexto comprovado pelo devlog 172 do backend. A opção acrescenta ao fim da lista um efeito sem gatilho e sem custo, com `modifierFlat` +2 em `attack`, duração `forOwnCombatTurns` de 2 turnos e marca `buff`. O bônus e os turnos são editáveis. O texto gerado, por exemplo «Ataque +2 por 2 turnos de combate próprios.», acompanha os valores enquanto não for alterado à mão, inclusive depois da reabertura.

Em `src/lab/editor/ruleControls.tsx`, o componente `GuidedAttackFields` segue o padrão da Defesa guiada. Ele reconhece o efeito pela forma completa (sem gatilho, sem custo, uma única mudança de Ataque, `forOwnCombatTurns` e marca `buff`) e não toca nos demais efeitos. O cliente não mudou, porque `playerStatusSchema` já aceita marca, duração e `remaining`. O CONTRATO v1.67 não mudou.

**Verificação.** A regressão em `src/lab/editor/CardForm.test.tsx` falhou primeiro pela ausência do botão. Depois, com MSW, confirmou:

- a ausência da opção em forma passiva, alvo oponente e momentos «Fora de combate» e «A qualquer momento»;
- os valores iniciais 2 e 2;
- o PUT com +3 por 1 turno e o texto no singular;
- a preservação de um efeito importado com duas ativações;
- a reabertura por novo GET com os valores salvos e o texto recalculado ao mudar os turnos.

Passaram os 140 testes do arquivo, a checagem de tipos, o ESLint dos arquivos alterados, o Prettier e a guarda de `src/`. Em `tests/e2e/editor/card-rules.spec.ts`, os cinco cenários REQ-194 passaram no Chromium com MSW ligado (`VITE_USE_MOCKS=true`, porque o `.env.local` desliga o MSW). O novo cenário cria a habilidade pelo teclado, aumenta os turnos com a seta e reabre o modal.

**Validação real pendente.** No Chromium, com MSW desligado, gravar pelo modal uma arma de teste com o efeito e reabri-la. Em combate solo, conferir `statuses[].remaining` 2 → 1 → ausente depois de cada `endCombatTurn` e o Ataque efetivo base + 2 → base + 2 → base. Como caso de borda, vencer o combate antes da expiração e conferir que o status sumiu.


## Validação no Chromium com a API isolada

Em 2026-12-06, o `GET /health` de `http://localhost:3334` retornou 200 com contrato 1.66. A v1.67 só registra no histórico e não muda nada que este recorte use. Na coleção de teste `t192-defense-mxamiv37`, foram publicadas a arma `.furia` e dois combates com um Alvo neutro sem habilidades. Em `.furia-alvo` ele tem 30 PV; em `.furia-borda`, 1 PV.

A arma tem a habilidade Fúria (direcionada, alvo próprio, em combate, sem efeitos) e o Golpe de teste. Com MSW desligado e service workers bloqueados, a Fúria recebeu o efeito pelo botão **Adicionar Ataque por turnos de combate próprios** com os valores iniciais 2 e 2. A carta foi salva por PUT (200), com texto «Ataque +2 por 2 turnos de combate próprios.», sem gatilho, sem custo, `modifierFlat` +2 em `attack`, `forOwnCombatTurns` de 2 turnos e marca `buff`. A reabertura em nova página fez GET (200) e mostrou 2 e 2. A carta continuou publicada.

Cada combate usou um save solo novo de Guerreiro na Vila do Porto. O save tinha Pico inicial 1, a carta do combate como única no deck urbano e a arma equipada em Preparar depois da doação do laboratório. A tabela mostra `members[0].player` na resposta de cada ação.

| Save | Sequência | Ataque efetivo e status |
| --- | --- | --- |
| `e5905155-e65f-4d84-b88c-c80e7b949d44` | Início, Fúria, 1º e 2º `endCombatTurn` | 6 sem status → 8 com `buff` e `remaining` 2 → 8 com `remaining` 1 no ciclo 2 → 6 sem status no ciclo 3, com o combate aberto. |
| `49f92232-3a80-44a3-8099-4b73244704d3` | Fúria e ataque básico contra o inimigo de 1 PV | 8 com `remaining` 2 → combate fechado em `victory` (`enemiesDefeated`), Ataque 6 e sem status. |

No save `4edd5624-9ce0-417c-bf3b-fcefc8da5423`, parado logo depois da Fúria, a barra de atributos da tela do grupo mostrou Ataque 8, como a API. O recorte está validado na API real. O deck urbano da Costa Velha voltou ao original, conferido por GET, e o Pico inicial voltou a 10. A API isolada continuou em execução, e o Vite foi encerrado. A cobertura mais ampla da T-192 segue aberta. Horas da sessão `null`.
