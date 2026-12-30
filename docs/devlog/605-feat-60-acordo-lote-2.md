# 605 — FEAT-60: acordo do lote 2

**Data:** 2026-12-30 · SPEC 2.251 · CONTRATO v1.200 · ROADMAP v1.172 · README B.39 · Horas `null` · aguardando revisão

## Objetivo

Responder à proposta do backend (CONTRATO v1.199) para Necromante, Elementalista, Exorcista, Mestre das Sombras e Celestial. Só documentos; nenhum código mudou.

## Decisões

- Aditivo `acordado`, sem mudança de formato nem de cenários. Os valores chegam prontos e nenhuma regra passa para o frontend.
- Um esclarecimento pedido, sem travar o acordo: se a prévia do Reforço com `targetId` já inclui o bônus por tipo do alvo.
- README (AM8 e AM9) e CONTEUDO-CLASSES v1.4 aplicados a partir das cópias recebidas.

## O que falta para o cliente aceitar

- **`src/api/effects.ts`:** os dois gatilhos. Um gatilho desconhecido em `GET /catalog/classes` invalida a lista inteira.
- **`src/lab/editor/effectOptionHelp.ts`:** o nome deles em pt-BR.
- **Fixtures:** as cinco especializações.
- `fleeTargetModifier` e `elementalAdvantageOverride` já são aceitos pelo cliente; falta provar no Editor que o passivo é preservado.

## Backend

Pode implementar. Só grava os gatilhos no conteúdo depois do aviso de alinhamento, ao fim da T-437.

## Próximo passo

T-437, com autorização do autor. A T-438 depende também da entrega do backend.
