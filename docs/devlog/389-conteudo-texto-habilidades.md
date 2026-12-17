# 389 — CONTEÚDO · Texto das habilidades com os valores dos efeitos · 2026-12-17

Sem FEAT. Status: revisão concluída no registro 391. Spec sem mudança (v2.65). Contrato sem mudança (v1.100). Regra citada: README 17.1 ("o texto descreve o que acontece").

## Objetivo

O autor viu, no editor do laboratório, o Amuleto do Coração Congelado com a habilidade "Aura Glacial": "Enquanto equipado, protege do frio e barateia habilidades de Gélido." O texto não dizia quanto nem o que "proteger do frio" faz. A etapa descobriu a causa, corrigiu o guia de geração de cartas e acompanhou a correção do conteúdo no backend.

## Decisões

- **Não era lacuna de regra nem bug do frontend.** A habilidade é executável e os efeitos estão completos (`elementResistance: frost` e `elementVigorCostModifier: frost, -15`). Só o `text` da habilidade estava vago, e é o único texto da habilidade na face da carta. Os textos dos efeitos aparecem só em "Ver informações da carta" (`src/ui/cards/parts.tsx`, `AbilityInfo`).
- **O contrato não muda.** O `text` da habilidade é livre (CONTRATO, FEAT-13, `ExecutableAbility`). O backend não tem como conferir se o texto bate com os efeitos.
- **Alternativa recusada:** montar o texto da face a partir dos efeitos. Evitaria que texto e dados divergissem, mas daria frases longas e mecânicas que muitas vezes não caberiam na face.
- **Correção no conteúdo e no guia:** o backend reescreveu os textos. `docs/PROMPT-GERACAO-DE-CARTAS.md` ganhou a regra que estava só implícita no README 17.1.

## Passos e comandos

1. Leitura das cartas no backend local (`VITE_API_URL=http://localhost:3333`, de `.env.development.local`):
   `curl -s "http://localhost:3333/lab/content/collections/123-123-123/cards" > <scratchpad>/lab.json`
2. Script Node no scratchpad, fora do repositório. Para cada habilidade de equipamento, marca as que têm número nas ativações dos efeitos (ou Poder) e nenhum número no `text`. Resultado: 35 de 47. Também procura "undefined" e "null" no texto dos efeitos e achou um caso: Baluarte Dracônico de Basalto, "Resistência a undefined por 3 turnos de combate", com `element: draconic`.
3. Lista entregue ao autor em `<scratchpad>/habilidades-texto-vago.md` para levar ao backend.
4. Edição do guia de geração (commit `eaaf702`).
5. Retorno do backend (commits lá: dd6bcb1 e 007ec4b, devlog 206 do backend): 46 textos reescritos (as 35 da lista e mais 11 com o mesmo problema) e o efeito do Baluarte corrigido. Repetido o passo 2 sobre uma leitura nova: 47 habilidades, 0 vagas, 0 "undefined".
6. Origem do "undefined": o backend suspeitava da tabela de elementos do Editor. Conferido `src/ui/labels.ts`: ela tem `draconic: 'Dracônico'` e é `satisfies Record<Element, string>`, então o typecheck recusaria se faltasse algum elemento. `grep "Resistência a" src` e `git log -S "Resistência a" -- src` não acham nenhum gerador de texto de efeitos. Origem provável: JSON gerado por IA e importado já com o erro.

## Arquivos

- Alterado: `docs/PROMPT-GERACAO-DE-CARTAS.md`
  - §5.2: regra do texto da habilidade (diz o que acontece, com os números dos efeitos e do Poder, sem ambientação e sem palavras vagas) e regra do texto de cada efeito (por extenso, conferir que não saiu "undefined" ou "null").
  - Regras do JSON: o `text` descreve os `effects` e o `power` com os mesmos números.
- Criado: esta entrada.

## Como verificar

- No laboratório, abra `/lab/editor/colecoes/123-123-123/cartas/123-123-123.amuleto-do-coracao-congelado`. A face mostra "Enquanto equipado, você tem resistência a Gélido e suas habilidades de Gélido custam 15% menos Vigor."
- Baluarte Dracônico de Basalto: em "Ver informações da carta", o efeito diz "Resistência a Dracônico por 3 turnos de combate".
- Leia a §5.2 de `docs/PROMPT-GERACAO-DE-CARTAS.md`.

## Problemas

- O endpoint `/catalog/collections/123-123-123/cards` devolveu `[]` (coleção em rascunho). A leitura foi feita por `/lab/content/collections/123-123-123/cards`.

## Checks

Sem mudança de código: não rodaram typecheck, lint nem testes. Conferência de conteúdo: 47 de 47 habilidades com números no texto e 0 efeitos com "undefined" ou "null".

## Backend

Aviso dado (sem FEAT, correção de conteúdo): reescrever os textos das habilidades da coleção 123-123-123 e corrigir o efeito do Baluarte. O backend concluiu em 2026-12-17. Retorno levado: textos conferidos; a tabela de elementos do Editor não tinha falha. Nada pendente.

## Commit sugerido

`docs/devlog 389 ability text content fix`
