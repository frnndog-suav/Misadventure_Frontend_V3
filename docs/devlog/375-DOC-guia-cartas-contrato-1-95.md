# DOC — Guia de geração de cartas: contrato 1.95, "vezes suas" e "Limiar de fuga"

- Data: 2026-12-16
- Status: aguardando revisão
- Spec 2.55 (sem mudança) · Contrato 1.95 (sem mudança)
- REQ-258, D-140 (termo "vez sua"/"vezes suas")

## Objetivo

Conferir se `docs/PROMPT-GERACAO-DE-CARTAS.md` acompanha os últimos commits e corrigir o que ficou para trás.

## Decisões

- O conteúdo do nocaute e dos desfechos opcionais (contrato 1.92 a 1.95, commit `6a24f8c`) e o texto de `drawCards` da T-260 (commit `b2746ae`) já estavam no guia: nada a mudar.
- As versões 1.93 a 1.95 do contrato não mudam o formato, então só a referência de versão foi atualizada.
- A tabela de durações da §5.1 passa a citar "durante N vezes suas". O guia pede que se escreva sempre "vezes suas" ou "vez sua", porque o jogo só destaca essas formas (REQ-258, D-140). Pedido do autor.
- As fichas trocam "Valor de fuga" por "Limiar de fuga", o nome do glossário do contrato 1.91 (`escapeThreshold`). Pedido do autor.

## Passos e comandos

- `git log -- docs/PROMPT-GERACAO-DE-CARTAS.md` e `git log -25`: comparar com o histórico de versões do contrato (`docs/CONTRATO.md`, 1.86 a 1.95) e com a spec 2.51.
- Edição com `sed` de cinco linhas do guia.

## Arquivos

- Alterado: `docs/PROMPT-GERACAO-DE-CARTAS.md`
  - linha 4: a linha "Base" passa de v1.92 para v1.95;
  - §5.1, linha 281: a duração ganha "durante N vezes suas";
  - §8.4, linha 733: o título passa de "contrato v1.86" para "contrato v1.95".
  - §6.2 e §6.3, linhas 372 e 379: "Valor de fuga" vira "Limiar de fuga".

## Como verificar

- `git diff docs/PROMPT-GERACAO-DE-CARTAS.md`: cinco linhas mudam.

## Problemas

- Nenhum.

## Checks

- Só documentação: nenhum teste foi rodado.

## Backend

- Nenhuma dependência. O guia só existe no frontend.

## Commit sugerido

`docs/card generation guide contract 1.95 and turn term`
