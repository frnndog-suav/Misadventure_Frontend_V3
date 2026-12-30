# 608 — FEAT-60: acordo do lote 3

**Data:** 2026-12-30 · SPEC 2.254 · CONTRATO v1.205 · ROADMAP v1.176 · README B.39 · Horas `null` · aguardando revisão

## Objetivo

Responder à proposta do backend (CONTRATO v1.204) para Menestrel, Caçador, Assassino, Asceta, Mestre Marcial, Demonologista e Ilusionista. Só documentos; nenhum código mudou.

## Decisões

- Aditivo `acordado`, sem mudança de formato nem de cenários e sem esclarecimento pendente. Os valores chegam prontos e nenhuma regra passa para o frontend.
- Os números dos cenários 2 a 5, 7 e 8 foram conferidos com os modificadores base (README 8.7) e o Pico 30: batem.
- README (AM10 a AM12) e CONTEUDO-CLASSES v1.5 aplicados a partir do texto recebido.

## O que falta para o cliente aceitar

- **`src/api/effects.ts`:** quatro gatilhos e uma ativação. Um formato desconhecido em `GET /catalog/classes` invalida a lista inteira.
- **`src/lab/editor/effectOptionHelp.ts`:** o nome deles em pt-BR.
- **`src/ui/effectIcons.ts`:** ícones de `enemyAuraFlat`.
- **Fixtures:** as sete especializações e um turno com dois ataques.
- `whileHandCount`, `whileInventoryResourceCount` e `extraAttack` já são aceitos pelo cliente; falta provar no Editor que o passivo é preservado.

## Segundo ataque

Pela leitura do código, a tela já o suporta: "Atacar" e "Reforçar ataque" seguem `availableActions`, `attackTargetIds` e `boostableCards`, e a escolha do Reforço se desfaz a cada novo estado do combate. Falta o teste. Nenhuma tela mostra quantos ataques restam.

## Limite conhecido

A carta do inimigo revelado mostra os modificadores impressos, não `enemies[].effectiveModifiers`. A redução do Ilusionista vale no combate, mas não aparece na carta. Já é assim com os outros debuffs.

## Backend

Pode implementar. Só grava os formatos no conteúdo depois do aviso de alinhamento, ao fim da T-439.

## Próximo passo

T-439, com autorização do autor. A T-440 depende também da entrega do backend.
