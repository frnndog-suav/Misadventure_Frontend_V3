# DOC — Revisão do guia de geração de cartas

2026-12-18 · horas: 0.50 · sem REQ · aguardando revisão · spec sem alteração · contrato 1.106 (só citado, sem alteração)

## Objetivo

O autor pediu uma revisão de `docs/PROMPT-GERACAO-DE-CARTAS.md`, o guia que outras IAs usam para gerar cartas (ficha, prompt de imagem e JSON importável no Editor). A revisão procurou o que faltava, inconsistências internas e divergências em relação ao `CONTRATO.md`. Depois, o autor autorizou aplicar todas as correções, com miniatura 256 × 384 e um dossiê mínimo no exemplo da §9.

## Decisões

- **Contrato v1.106:** o guia citava a v1.95. O tipo `amplify` ainda dizia que a FEAT-42 estava `proposto` e que a importação recusava o campo. A FEAT-42 está `validado` (CONTRATO, FEAT-42). Entraram também os ajustes da v1.103: `amplify` opcional (ausente = `null`); `amount` fixo em `donateLife` e `payGold` do `unitCost`; `effectsPerUnit` com `trigger: null` e `cost: []`.
- **Miniatura 256 × 384:** o guia dizia 258 × 384. O contrato (FEAT-40) fixa no máximo 384 px no lado maior, e para 2:3 isso dá 256 × 384. O autor confirmou o valor.
- **Ordem do exemplo JSON (§8.3):** a missão `recado` vinha antes da zona `cidade`, que ela cita. Isso contrariava a ordem que o próprio guia manda (§2 passo 5, §8.1). A zona passou para antes da missão.
- **Regra de Pegar missão:** zona com missões no `questDeck` precisa ter `takeQuest` em `zoneActions`. Nenhuma seção dizia isso. A regra entrou na §6.1 e na §8.
- **Fichas:** entrou Flavor text em Atributo, Equipamento, Item, Montaria e Dimensão (o JSON tem `flavorText`, e a §5.2 manda a ambientação para ele). O chefe final ganhou título, flavor text e limiar de fuga (`FinalBoss`). Os inimigos ganharam flavor text e regras de combate opcionais (`Enemy.flavorText`, `combatRules`).
- **Exemplo da §9:** ganhou um dossiê mínimo (vale vulcânico, Templo da Forja) e a linha Âncora. Antes ele contrariava a regra de ouro 7 e o §7. Ganhou também o flavor text, o texto e o Amplificar da habilidade, a Ferramenta de coleta e um prompt com a frase de zona e a frase de tema. O Amplificar (até 3×, descarte 1 carta de Força: +6 de Poder) foi sugestão do agente, dentro da faixa da §5.3 para uma carta Rara.
- **Referências cruzadas:** "Como ler" passou a apontar a §6 para as fichas, e o §1 passou a apontar a §7 para a validação do mapa.
- **Detalhes menores:**
  - O passo 1 da §2 avisa para criar os materiais antes do equipamento refinável.
  - O §7 explica a contagem do lote: inimigos impressos e habilidades não contam.
  - Uma nota na §3.5 diz que o retrato "Feiticeira" corresponde à classe Feiticeiro (`sorcerer`).

## Passos e comandos

1. Leitura integral do guia e conferência no contrato:

```
grep -n "Versão do contrato" docs/CONTRATO.md
grep -n "FEAT-42" docs/CONTRATO.md
grep -n "thumbnailUrl" docs/CONTRATO.md
```

2. Edições pontuais no guia, conforme as decisões acima.
3. Conferência dos blocos JSON do guia (parse de todos os blocos de código `json`):

```
node -e "const t=require('fs').readFileSync('docs/PROMPT-GERACAO-DE-CARTAS.md','utf8');[...t.matchAll(/```json\n([\s\S]*?)```/g)].forEach(m=>{const j=JSON.parse(m[1]);console.log('ok',(j.cards||[]).map(c=>c.slug||c.card.id).join(','))})"
```

## Arquivos

- Alterado: `docs/PROMPT-GERACAO-DE-CARTAS.md` (já em commit do autor: `9cef9ef docs/refine card generation guide and align with contract v1.106`).

## Como verificar

- Abra o guia e confira:
  - o cabeçalho e a §8.4 com a v1.106;
  - a §3.1 com miniaturas de 256 × 384;
  - na §8.3, a zona `cidade` antes da missão `recado`;
  - a §9 com o dossiê mínimo e a linha Âncora.
- Rode o comando de parse acima. A saída esperada é `ok vale-exemplo.forca` e `ok forca,foice,faca,poni,ponte-bamba,lobos,cidade,recado,vale`.

## Problemas

Nenhum.

## Checks

- Parse dos 2 blocos JSON do guia: ambos válidos.
- Não há código alterado, então não rodaram testes, lint nem build.

## Backend

Nenhuma dependência. O guia só acompanha o contrato v1.106, que já foi acordado e validado.

## Commit sugerido

`docs/devlog entry for card generation guide review`
