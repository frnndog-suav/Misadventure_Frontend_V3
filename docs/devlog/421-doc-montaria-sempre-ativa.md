# Guia de geração de cartas: montaria sempre ativa

2026-12-21 · DOC · README 26 · horas: null

## Objetivo

Impedir que cartas de montaria geradas por IA tragam condições como "enquanto montada". O jogo não tem estado de montar e desmontar.

## Decisão

- O README 26 define a montaria como um recurso com slot próprio, ativo enquanto o jogador a tem, dentro e fora de combate. Não existe ação nem estado de montar.
- Várias montarias da coleção `123-123-123` traziam efeitos com "enquanto montada" (ex.: Tartaruga de Muralha, "+3 de Defesa e +2 de Reflexão enquanto montada.").
- O autor decidiu (2026-12-21) **não** implementar montar e desmontar agora. Motivos discutidos:
  - É uma mudança de regra (README e Apêndice B), de contrato e de backend.
  - Sem custo ou desvantagem, montar não gera escolha.
- Ficou decidido corrigir a redação no guia de geração.

## Mudança

- `docs/PROMPT-GERACAO-DE-CARTAS.md` §6.7 (Montaria), em **Regras**: diz que não existe montar nem desmontar e que a montaria está sempre ativa. Proíbe "enquanto montada", "ao montar" e condições parecidas, com o exemplo "+3 de Defesa e +2 de Reflexão.".

Sem mudança de README, spec, contrato ou código.

## Pendente (autor)

Corrigir pelo Editor o texto das montarias já criadas na coleção `123-123-123` que usam "enquanto montada".

## Como verificar

- Abra `docs/PROMPT-GERACAO-DE-CARTAS.md` §6.7 e confira a regra nova.
- Formatação:

```
npx prettier --check docs/PROMPT-GERACAO-DE-CARTAS.md
```

## Backend

Nenhuma dependência: o guia só existe no frontend, e a regra (README 26) não mudou.

A mudança no guia já está no commit `e9dada3` (`docs/remove mount state wording from card generation guide`).

Commit sugerido para esta entrada: `docs/devlog 421 mount always active`
