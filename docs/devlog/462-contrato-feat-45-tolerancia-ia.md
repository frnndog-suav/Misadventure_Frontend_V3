# 462 — CONTRATO: tolerância nas prioridades da IA (FEAT-45)

2026-12-23 · FEAT-45 · CONTRATO · SPEC 2.132 (sem mudança) · CONTRATO 1.138 · status: aguardando revisão

## Objetivo

Revisar a proposta do backend (CONTRATO v1.137, T-225 do BE) para a chave `aiPriorityTolerancePercent` do laboratório e registrar o acordo.

## Decisões

- FEAT-45 `acordado`, sem mudança de formato nem de cenários (CONTRATO v1.138). A regra está no README B.30 (a).
- Compatível com os REQ-06 e REQ-106 e com as D-23 e D-25: chave numérica inteira com `values`, `defaults` e `limits`, e motivos `notInteger` e `outOfRange`, que a tela já traduz. A comparação das notas e o valor 0 das campanhas antigas ficam no backend.
- O backend pode publicar a chave antes do frontend: os schemas de `src/api/labConfig.ts` não são estritos e ignoram chaves desconhecidas. Até o alinhamento, o campo não aparece no laboratório.

## Passos

1. `git diff --no-index` do contrato, do roadmap e do README contra as cópias do backend: no contrato, só a FEAT-45; no README, só a B.30 (a); roadmap igual.
2. README copiado do backend (a cópia daqui estava na B.29).
3. Contrato v1.137 trazido, seção marcada `acordado`, versão e histórico v1.138.
4. Roadmap v1.102: FEAT-45 com a regra aprovada e o contrato acordado; as duas colunas seguem `a fazer`.

## Arquivos

`docs/README.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/devlog/`.

## Como verificar

Em `docs/CONTRATO.md`, a seção FEAT-45 está `acordado` e o histórico termina na v1.138. Nada muda no produto.

## Problemas

O pedido dizia que o README B.30 (a) já estava sincronizado, mas a cópia do frontend não tinha a revisão. Resolvido no passo 2.

## Checks

Revisão por leitura. Nenhum teste rodado: não houve mudança de código.

## Backend

Aviso de backend dado: levar CONTRATO v1.138 e ROADMAP v1.102 e concluir a T-225. Falta no frontend, a planejar com `/mudar-spec FEAT-45`: REQ, schemas, fixture e handler do MSW, campo, rótulo e ajuda no laboratório, testes. Depois, validar os quatro cenários contra a API real.

## Commit sugerido

`docs/feat-45 agree on ai priority tolerance contract`
