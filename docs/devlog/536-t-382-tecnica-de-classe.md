# 536 — Técnica de classe e resumo do jogador (T-382)

2026-12-29 · REQ-362 · FEAT-53 · SPEC-FRONTEND v2.196 · CONTRATO v1.173 · ROADMAP v1.144

## Objetivo

Escolher a Técnica ao criar a partida, ver o resumo do próprio jogador num clique e usar a Técnica dali, com custo, disponibilidade e motivo vindos do backend. Os valores se ajustam no laboratório.

## O que mudou

- **Cliente:** `techniques` na classe, `techniqueAttribute` no `POST /parties`, `classTechniques` no jogador, operação `useClassTechnique` do Preparar, recusas `techniqueUnavailable`, `notInHand` e `notEssential`. Um backend anterior à FEAT-53 continua aceito: sem os campos, as listas são vazias.
- **Novo jogo:** a Técnica fica no topo da coluna direita da etapa Classe, com lista quando há mais de uma.
- **Partida:** o avatar do host abre o modal "Resumo de {nome}" (`HostSummary.tsx`).
- **Laboratório:** 3 valores no fim do grupo "Build e deck", com ajuda.
- **Partes comuns:** `CopyChoices.tsx` (caixas das cartas a descartar, tirada do Reforço) e `ModifierList.tsx` (tirada do cabeçalho).
- **MSW:** grupo `party-technique`, com o cenário 3 do contrato.

## Decisões

- **O avatar do host deixa de abrir a ficha.** Ela continua na lista do grupo, a dois cliques. Rejeitado: um botão "Ver ficha" no resumo, que o REQ não pede.
- **Sem escolha, o pedido vai sem `techniqueAttribute`**, e o backend aplica o padrão dele.
- **O resumo fecha depois do uso**, para a mão, o descarte e o aviso ficarem à vista. Numa recusa, fica aberto com a escolha.
- **Grupo "Build e deck"**, e não um grupo novo: a D-80 fixa os 11 grupos, e a Técnica depende da trava da classe.
- **`ClassInput` do Editor não tem `techniques`:** o backend as deriva dos atributos essenciais.

## Problemas

- A primeira versão, na coluna esquerda, fazia a etapa Classe rolar 125 px em 1280×720 (REQ-324). O e2e acusou, e a Técnica foi para a coluna direita.
- `REQ-56: saves a weighted gold and card reserve…` (`LabPage.test.tsx`) fica no limite de 40 s do arquivo: sozinho, passou uma vez (~38 s) e estourou outra (41,7 s). No commit anterior também estourou, medido sozinho. Não foi alterado aqui.
- `LabPage.test.tsx` leva mais de 10 minutos num processo só. Dividido por `-t` em partes que se completam, cai para menos de 5.

- A revisão (`spec-reviewer`, sem bloqueantes) achou que o resumo, aberto durante a apresentação do combate, adiantava a vida final. Ele agora mostra o mesmo estado do cabeçalho.
- Numa rodada anterior, o e2e do REQ-303 falhou uma vez: a apresentação acabou sozinha antes do clique em "Pular". Passou nas repetições.

## Limites

- O MSW não guarda estado: recarregar `party-technique` devolve a Técnica disponível.
- Um grupo criado em `/novo` com MSW não mostra a Técnica no resumo: a abertura da sessão devolve a fixture comum. Use `party-technique`.
- O encontro de evento (cenário 4) é testado com uma resposta escrita no teste.

## Como verificar

`npx vitest run src/api/classTechnique.test.ts src/features/party/HostSummary.test.tsx` e, no produto com MSW, `/grupo/party-technique` → avatar, e `/novo` → etapa Classe → Guerreiro.

## Checks

Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok. Unitários: `src/features` 787, `src/api` e `src/mocks` 654, `src/lab` 508 mais 66 das 67 de `LabPage.test.tsx`; a que falta é a `REQ-56` descrita em Problemas, que estourou os 40 s em paralelo. E2e com MSW: 452 passaram, a suíte inteira, porque `src/mocks/` mudou.

## Dependência do backend

A FEAT-53 está `acordado`, ainda sem implementação no backend. A validação na API real é da T-384.

## Commit sugerido

`feat/t-382 class technique and player summary`
