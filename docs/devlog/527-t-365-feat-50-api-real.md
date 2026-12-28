# 527 — FEAT-50 contra a API real

2026-12-28 · T-365 · REQ-344, REQ-345 · contrato v1.171 · roadmap v1.140 · spec v2.184 · aguardando revisão

## Objetivo

Validar os doze cenários da FEAT-50 com o MSW desligado e a API em `http://localhost:3333`.

## Resultado

| Cenário | Resultado | Onde foi visto |
| --- | --- | --- |
| 1 a 8 | passou | tela e API, grupos `T-253` |
| 9 | passou | API (leitura, exportação, `null` sem a chave) e tooltip dos Objetivos |
| 10 | passou | API: conteúdo real, 11 grupos, 33 ajudantes, doze classes, todos conforme a tabela e na galeria; galeria de teste, `null` |
| 11 | passou | API (40 em `/lab/config` e nos grupos novos) e tela (1/20 no grupo anterior) |
| 12 | passou | API (salvar todas as recusas, importar quatro) e erro no Editor; tabela do contrato corrigida |

## Divergência do cenário 12

Informação desconhecida retorna `effects.0.activation.0.info.N`; alvo desconhecido, `effects.0.activation.0.target`. O Editor mostra os dois no campo certo. Decisão, aceita pelo backend: a API fica como está e a tabela do contrato separa as duas linhas (v1.171).

## Achados do frontend, fora da FEAT-50

- A arena mostra o código cru: "Fuga indisponível: escapeForbidden" (`src/features/party/CombatArena.tsx:602`).
- O resumo de erros do Editor mostra nomes sem tradução: "Activation 1 › Info 1", "Requirement 1 › Hint".

Nada foi corrigido: não fazem parte da tarefa.

## Arquivos

`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-FRONTEND.md` e este registro. Nenhum arquivo de `src/` mudou.

## Não verificado

- As imagens dos avatares: `localhost:8080` recusou a conexão. Só os ids foram validados.
- A recusa ao publicar: a API não deixa salvar um rascunho inválido, então não há carta inválida para publicar.

## Checks

A coleção `t365-tmp` e os grupos "T-365 temporario", criados para os testes, foram apagados. Os grupos `T-253` 1, 7, 8 e 11 avançaram; o 6 não recebeu ação.

Commit sugerido: `docs/validate feat-50 against real api`
