# 527 — FEAT-50 contra a API real (parcial)

2026-12-28 · T-365 · REQ-344, REQ-345 · contrato v1.170 · roadmap v1.139 · em andamento

## Objetivo

Validar os doze cenários da FEAT-50 com o MSW desligado e a API em `http://localhost:3333`.

## Resultado

| Cenário | Resultado | Onde foi visto |
| --- | --- | --- |
| 1 a 8 | passou | tela e API, grupos `T-253` |
| 9 | passou | API (leitura, exportação, `null` sem a chave) e tooltip dos Objetivos |
| 10 | parcial | galeria de teste: três ajudantes com `avatarId: null`; falta o conteúdo real |
| 11 | passou | API (40 em `/lab/config` e nos grupos novos) e tela (1/20 no grupo anterior) |
| 12 | passou, com divergência na tabela | API (salvar e importar) e erro no Editor |

## Divergência do cenário 12

Informação desconhecida retorna `effects.0.activation.0.info.N`; alvo desconhecido, `effects.0.activation.0.target`. O Editor mostra os dois no campo certo. Recomendação: manter o backend e separar as duas linhas na tabela do contrato. Espera a decisão do autor.

## Achados do frontend, fora da FEAT-50

- A arena mostra o código cru: "Fuga indisponível: escapeForbidden" (`src/features/party/CombatArena.tsx:602`).
- O resumo de erros do Editor mostra nomes sem tradução: "Activation 1 › Info 1", "Requirement 1 › Hint".

Nada foi corrigido: não fazem parte da tarefa.

## Arquivos

`docs/CONTRATO.md` e `docs/ROADMAP.md` (cópias do backend) e este registro. Nenhum arquivo de `src/` mudou.

## Falta

A galeria real do cenário 10 (`CONTENT_DIR=content` no backend). Só depois a FEAT-50 vira `validado` e a T-365 fecha.

## Checks

A coleção `t365-tmp` e o grupo "T-365 temporario", criados para os testes, foram apagados. Os grupos `T-253` 1, 7, 8 e 11 avançaram; o 6 não recebeu ação.

Commit sugerido: `docs/validate feat-50 against real api`
