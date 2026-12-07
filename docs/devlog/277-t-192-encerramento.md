# 277 — T-192 — Encerramento

**Data:** 2026-12-07 · **FEAT:** FEAT-37 · **REQ:** REQ-194 · **Spec:** v1.79 · **Contrato:** v1.75 (sem mudança) · **Status:** concluída · **Horas da sessão** `null`

## Objetivo
Decidir o fim da T-192 depois de 33 recortes (devlogs 243 a 276).

## Decisão
O autor escolheu encerrar (alternativa recomendada). Vantagem: fecha uma tarefa longa e deixa a spec coerente. Custo: as lacunas passam a depender de nova tarefa.

## Pendências do REQ-194
Sem evidência de execução no backend, o REQ não permite oferecê-las no modal:
1. outros modificadores condicionais em passivas inimigas;
2. edição geral de durações embutidas (`Ability.duration`, `effects[].duration`) fora do modificador temporário;
3. custos manuais;
4. demais famílias de gatilhos (zona, inventário, classe; devlog 243).

Cada uma vira T-xx pelo `/mudar-spec` quando o backend trouxer evidência. O inventário completo continua no devlog 245.

## Arquivos
`docs/SPEC-FRONTEND.md` (T-192 `[x]`, v1.79, histórico), `docs/devlog/README.md`, este registro. Nenhum código.

## Checks
Só documentação; nenhum teste executado. O último código (devlog 276) passou nos checks registrados lá.

## Dependência do backend
Nenhuma.

## Commit sugerido
`docs/t-192 close effects audit task`
