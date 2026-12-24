# 481 — T-337: contrato de um inimigo por bloco

2026-12-24 · FEAT-04 / FEAT-13 / FEAT-31 · T-337 · SPEC 2.149 → 2.150 · CONTRATO 1.152 → 1.153 · ROADMAP 1.118 → 1.119 · status: concluída

## Objetivo

Registrar a regra e propor o contrato para que cada inimigo do combate tenha o seu bloco, sem `count` (REQ-312).

## Decisões

- **D-175 (resposta do autor):** `count` N vira N blocos iguais na importação, no conteúdo gravado e nos saves. Rejeitado: recusar o arquivo com `CONTENT_INVALID`.
- **Escolhas do agente, sujeitas à revisão do autor:** a mesma conversão vale ao criar e substituir carta (o Editor atual segue salvando até a T-338); `copyIndex` sai do combate, pois valeria sempre 0; o "#n" dos iguais é montado na tela (REQ-262).

## Passos

1. README: revisão B.31 (AE1), texto do §18.1 e exemplo do §14.
2. CONTRATO 1.153: aditivo "Um inimigo por bloco" `proposto (FE)`, com seis cenários; notas em `Enemy.count` e `copyIndex`.
3. Spec: D-175, critério do REQ-312, T-337 marcada e referência "README 15" corrigida para 14 (o §15 é o Teste de fuga).
4. ROADMAP 1.119: linha no histórico.

## Arquivos

`docs/README.md`, `docs/CONTRATO.md`, `docs/SPEC-FRONTEND.md`, `docs/ROADMAP.md`, `docs/devlog/`.

## Como verificar

Em `docs/CONTRATO.md`, procurar "Um inimigo por bloco"; em `docs/README.md`, "B.31". Nada muda no produto até a T-338.

## Problemas

O cliente atual exige `count` e `copyIndex` na validação: um backend que já implemente o aditivo quebra o catálogo de combate e o combate até a T-338.

## Checks

`npm run format:check`. A suíte não rodou: não houve mudança de código.

## Backend

Aviso de backend dado com CONTRATO v1.153, README B.31 e ROADMAP v1.119.

## Commit sugerido

`docs/t-337 one enemy per block contract`
