# 194 — T-152 Validar a FEAT-35 com API real

- **Data** 2026-12-02 · **Horas** `null`
- **Status** concluída · **Spec frontend** v1.52 · **Contrato** v1.44 · **Roadmap** v1.35
- **Retomada** devlog 193 · REQ-155 a REQ-159

## Objetivo

Rodar os cenários da FEAT-35 contra o backend real e marcar a FEAT `validado`.

## Decisões

- Backend com a `fixture` em `http://localhost:3334` (laboratório ligado, `/health` 1.42), imagens pelo nginx em `http://localhost:8080`. `red-4x2.png` enviado a partir do base64 publicado no contrato.
- 20 de 22 conferências passaram. As duas falhas foram resolvidas pelo backend no CONTRATO v1.43, sem mudança de formato:
  1. `DELETE <red>` devolveu `CONTENT_IN_USE`, e não `CONTENT_REFERENCED`, porque o banco compartilhado tinha 628 saves usando `fixture.blade-of-dusk`. O cenário passou a exigir "nenhum save usando a carta" e fica coberto pelo e2e do backend com banco limpo (`replace-card/index.art.controller.e2e-spec.ts`). Decisão do autor: não repetir aqui.
  2. O import do export da `fixture` foi recusado (`fixture.howling-wolves` sem desfechos executáveis; problema anterior à FEAT-35). O cenário passou a usar uma coleção criada no editor, ida e volta já validada antes. A correção da `fixture` fica pendente no backend, fora da FEAT-35.
- Nenhum código do frontend mudou.

## Passos e comandos

```
node <scratchpad>/f35/run.mjs   # 22 conferências por HTTP contra :3334
```

## Arquivos

- `docs/CONTRATO.md` (v1.41 → v1.44: alterações da v1.42/v1.43 do backend e FEAT-35 `validado`)
- `docs/ROADMAP.md` (v1.33 → v1.35)
- `docs/SPEC-FRONTEND.md` (T-152 `[x]`)

## Dependência do backend

Pendente lá, fora da FEAT-35: dar desfechos executáveis à `fixture.howling-wolves` para a `fixture` voltar a ser reimportável.

## Commit sugerido

`docs/t-152 feat-35 validated`
