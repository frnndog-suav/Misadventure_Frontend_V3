# 392 — FEAT-42 · Planejamento: Amplificar e efeitos que olham a mão · 2026-12-17

Status: aguardando revisão. FEAT-42. Spec v2.69 (REQ-269 a REQ-271, D-148, T-271 a T-276). Contrato v1.101 (FEAT-42 `proposto`). README B.28 (AC1 a AC6). ROADMAP v1.66 (P-03 a P-06).

## Objetivo

As cartas de atributo da mão quase só serviam para resolver eventos aleatórios. O autor pediu mais usos para elas.

## Decisões

- Opções avaliadas: (A) Amplificar; (B) efeitos que olham a mão; (C) pagar Vigor com cartas como regra; (D) converter cartas em Vigor como ação universal. O autor escolheu **A e B** (D-148).
- Rejeitada a D: com o Recuperar (compra até 7 cartas, repetível, README 12.5), virava Vigor sem limite. Rejeitada a C: esvazia o Bruxo (README 8).
- Amplificar (README 17.2, regra 8; AC1): custo opcional pago em unidades (de 0 até o máximo, entre 1 e 5). Cada unidade custa cartas da mão, vida ou ouro e dá Poder e/ou efeitos. Só habilidades de jogador, nunca as Passivas.
- Efeitos que olham a mão (AC2): já existem no contrato (`whileHandAttributeCount` e semelhantes), então são só conteúdo.
- Pendências (ROADMAP §4), **aprovadas pelo autor em 2026-12-17** (README AC3 a AC6, CONTRATO v1.102, spec v2.70, ROADMAP v1.67): P-03 (os ajudantes de IA não amplificam), P-04 (os efeitos de cada unidade seguem o acúmulo normal), P-05 (as reduções de custo não atingem o Amplificar), P-06 (a Canalizada amplifica no uso final; a Contínua, na ativação).

## Arquivos alterados

- `docs/README.md`: glossário, 17.1 (linha Amplificar), 17.2 (regra 8), B.28 e cabeçalho.
- `docs/CONTRATO.md`: glossário, seção FEAT-42 e histórico v1.101.
- `docs/SPEC-FRONTEND.md`: REQ-269 a REQ-271, D-148, T-271 a T-276 e histórico v2.69.
- `docs/ROADMAP.md`: FEAT-42, P-03 a P-06 e histórico v1.66.
- `docs/PROMPT-GERACAO-DE-CARTAS.md`: §5.2 (campo e escrita do Amplificar), §5.2.1 (cartas da mão como recurso), §5.3 (escalas sugeridas) e §8.4 (`amplify`).

## Prompt para o backend (T-276, última tarefa da FEAT-42)

Só vale depois que a FEAT-42 estiver implementada no backend (o campo `amplify` existir na importação). O autor cola o texto abaixo na sessão do backend:

```
Revisão de conteúdo dos equipamentos publicados (FEAT-42, README B.28 AC1 e AC2, CONTRATO §FEAT-42, docs/PROMPT-GERACAO-DE-CARTAS.md §5.2, §5.2.1 e §5.3).

Objetivo: dar mais uso às cartas de atributo da mão nos equipamentos que já existem, sem mudar o restante das cartas.

1. Liste todas as cartas de equipamento e montaria das coleções publicadas, com as habilidades executáveis e os efeitos passivos. Não altere zonas, eventos, inimigos, itens nem cartas de atributo.
2. Proponha Amplificar (`amplify`) para as habilidades ativas em que ele faça sentido pelo tema (nunca em Passivas nem em inimigos):
   - o custo de 1 unidade usa o atributo que combina com a habilidade (§5.2): Força/Resistência em golpes físicos e de defesa, Destreza em arcos e lâminas leves, Espírito/Sabedoria/Sanidade em habilidades mágicas e elementais, Carisma em apoio, Sorte em dados; vida ou ouro só quando o tema pedir;
   - os valores seguem as escalas da §5.3 pela raridade da carta; `powerPerUnit` > 0 só se a habilidade tiver `power`;
   - o `text` segue o modelo "Amplificar (até N×): {custo de 1 unidade}: {ganho de 1 unidade}.", com os números.
3. Proponha efeitos que olham a mão (`whileHandAttributeCount`, `whileHandDistinctAttributes`, `whileHandCount`, `whileAttributeInHand`) só onde combinar com o tema, sem substituir os efeitos atuais. O texto diz a condição e o número ("Enquanto equipado, com 3 ou mais cartas de Destreza na mão: +10% de Ataque."), com `mark`.
4. Não mexa no restante de cada carta: modificadores, custo normal, Poder, recarga, preços, arte e textos que não mudaram.
5. Antes de gravar, mostre a tabela de propostas (carta, habilidade ou efeito, antes → depois) e espere minha aprovação. Depois de aprovado, grave pelos arquivos de conteúdo ou pela importação, rode a validação do conteúdo e informe: quantas cartas mudaram, quais IDs, a versão do conteúdo e se algum dado foi recusado.
```

## Como verificar

- Ler a seção FEAT-42 do CONTRATO, os REQ-269 a REQ-271 da spec e a §5.2.1 do guia de geração de cartas.
- Nenhum código mudou nesta etapa. Testes não se aplicam.

## Commit sugerido

`docs/plan feat-42 amplify and hand-aware effects`
