# 289 — T-202 — Replicação nos formulários e evento aleatório

- **Data** 2026-12-07 · **Spec** v1.91, REQ-205, D-98 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Levar os padrões dos REQ-199 a REQ-202 aos formulários que ainda não os tinham, no recorte escolhido pelo autor (só o que já tinha padrão equivalente), e dar ao evento aleatório uma seção própria de regras executáveis.

## Decisões

Em D-98 (listas de texto em `TextEntriesList`; explicação da opção em raridade, categoria do item, slot e categoria e comportamento do inimigo; caixa "Usar regras executáveis" no lugar do botão; o que ficou fora do recorte).

## Passos

1. Testes primeiro: bloco "REQ-205" em `CardForm.test.tsx` (7 testes, vermelhos pelo motivo certo) e 2 e2e em `card-form.spec.ts`.
2. Testes antigos reescritos porque o REQ-205 muda o padrão: "Requisito 1", "ID da coleção n", grupo com "Adicionar" e o botão "Configurar regras executáveis" (`CardForm.test.tsx`, `CollectionTools.test.tsx`, e2e do evento aleatório).
3. `ListEditors.tsx`: `TagEditor` virou `TextEntryEditor` (rótulo e mensagens por parâmetro) e entrou `TextEntriesList`.
4. `fieldOptionHelp.ts`: textos das opções, tipados por `Record` do enum.
5. `CardForm.tsx`: `TextListField` removido; `explanations` nos 8 seletores; seção "Regras executáveis" no evento aleatório.

## Arquivos

`src/lab/editor/{CardForm.tsx,ListEditors.tsx,fieldOptionHelp.ts,CardForm.test.tsx,CollectionTools.test.tsx}`, `tests/e2e/editor/card-form.spec.ts`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/lab/editor` → Coleção de Teste → "Nova carta" → Evento aleatório / Dimensão / Item.

## Problemas

Nenhum. Texto repetido numa lista de texto passa a ser recusado (a chave da lista é o texto).

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-202 form patterns and random event rules section`
