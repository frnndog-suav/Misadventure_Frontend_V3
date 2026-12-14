# REQ-223 e REQ-156 — Testes desatualizados

- Data 2026-12-14

## Objetivo

Deixar a suíte unitária verde. Duas falhas antigas, anteriores à T-240 (conferidas com `git stash` no devlog 335 e no 336), foram corrigidas a pedido do autor.

## Causa e correção

- **REQ-223 (`src/ui/TermText.test.tsx`):** o teste esperava destaque de termos no texto da habilidade na face da carta. A T-238 (REQ-243, commit d29559f) passou a mostrar só o cabeçalho e os ícones da habilidade na face, e a descrição foi para o detalhe. O teste agora cita REQ-223 e REQ-243 e confere o destaque no efeito e a ausência do texto da habilidade na face. O código não mudou.
- **REQ-156 (`src/lab/editor/AssetsSection.test.tsx`):** a T-235 (commit 3f154c7) acrescentou `assetWithOriginFixture` ao `assetsFixture`, e a lista passou a ter 3 imagens. As cinco asserções que contam a lista completa passaram de 2 para 3. A de exclusão usa a própria resposta e ficou igual.

Spec e contrato sem mudança.

## Checks

```
npm test   # 100 arquivos, 1865 testes ok
```

## Commit sugerido

`test/update req-223 and req-156 tests`
