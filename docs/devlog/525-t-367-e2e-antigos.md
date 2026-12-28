# 525 — Sete e2e antigos corrigidos

2026-12-28 · T-367 · REQ-49, REQ-155, REQ-158, REQ-164, REQ-170, REQ-257 e REQ-259 · spec v2.181 · aguardando revisão

## Objetivo

Achar a causa de cada um dos sete e2e que falhavam desde antes da T-364 e corrigir o lado que estava errado: o teste, se o comportamento novo foi aprovado; o produto, se deixou de cumprir o REQ.

## Causas

| Teste | Causa | Commit | Correção |
| --- | --- | --- | --- |
| `editor/collections.spec.ts` (REQ-164, REQ-170) | A aba "Habilidades" entrou no Editor (REQ-273) | `4990196` (T-282) | Teste: quatro abas, e a seta passa por "Habilidades" antes de "Imagens" |
| `editor/avatars.spec.ts` (REQ-158) | Os avatares de teste ganharam imagem no MSW | `c88fa89` (T-355) | Teste: pede o Avatar A sem imagem por `withImages` |
| `party/images.spec.ts`, galeria (REQ-155) | A mesma | `c88fa89` (T-355) | Teste: pede o Avatar B sem imagem por `withImages` |
| `editor/card-form.spec.ts` (REQ-49) | Os decks da dimensão viraram tabela com modal (REQ-313) | `71bc175` (T-340) | Teste: abre "Editar", muda as cópias no modal, fecha e confere o total na tabela |
| `editor/combat-card.spec.ts`, margem (REQ-257) | A prévia passou a usar o tamanho máximo (REQ-313) e o texto da fixture cabe sem rolar | `71bc175` (T-340) | Teste: escreve uma "Coisa ruim" longa, que força a rolagem; as medidas são as mesmas |
| `party/images.spec.ts`, detalhe (REQ-155) | Na mão, o ponteiro é do grupo da carta, não do `article` dentro dele (REQ-325) | `be787ac` (T-352) | Teste: clique direito no grupo |
| `editor/combat-card.spec.ts`, 640 px (REQ-259) | **Produto:** com a tipografia nova a barra do Editor não cabia, o campo "Coleção" encolhia até sumir e "Filtros" cobria o campo | `32dadaa` (tipografia) | CSS: abaixo de 64rem (1024 px) a barra quebra de linha |

As três últimas causas foram confirmadas rodando os testes no commit indicado e no anterior, em cópias fora do repositório.

## Decisões

- **Quebrar a barra, e só abaixo de 1024 px.** O REQ-170 pede uma linha, e ela continua assim na faixa suportada (1280×720 a 2560×1440, D-19). Alternativa rejeitada: rolagem horizontal na barra, que cortaria a lista do campo "Coleção" e o painel "Filtros".
- **`withImages` aceita `null`.** Mantém os casos "sem imagem" sem depender do que a fixture traz.

## Arquivos

`src/lab/editor/EditorPage.css`, `tests/e2e/images.ts`, `tests/e2e/editor/{avatars,card-form,collections,combat-card}.spec.ts`, `tests/e2e/party/images.spec.ts`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev`, abrir `/lab/editor` numa janela de 640 px de largura: "Coleção" e "Filtros" aparecem lado a lado, e os botões que não cabem descem para a segunda linha. A 1280 px a barra tem uma linha só.

## Checks

- Guarda, `typecheck`, `lint`, `format:check` e `test:build`: sem erros.
- Os sete e2e: passaram, duas vezes cada, na versão final.
- E2e do Editor, `lab/lab` e `party/images`: 183 passaram, 1 falhou (abaixo). Depois dessa rodada, só o limite do CSS mudou, de 960 para 1024 px; nenhum e2e do Editor usa largura nesse intervalo.
- Unitários ligados ao CSS (8 arquivos): 439 passaram.
- Sem a margem de baixo no CSS, o teste do REQ-257 falha, como deve.

## Problema encontrado, não corrigido

`editor/card-form.spec.ts:330` (REQ-193) falha às vezes. O teste salva duas vezes e espera "Carta salva.", mas o aviso do primeiro salvamento ainda pode estar na tela. Ele então clica em "Voltar à coleção" antes de o segundo terminar, e abre "Descartar alterações?". A corrida é anterior à tarefa: no commit `c1915ea`, com o salvamento 400 ms mais lento, falhou 3 de 3.

## Backend

Nenhuma dependência.

Commit sugerido: `fix/t-367 repair legacy e2e and wrap editor toolbar`
