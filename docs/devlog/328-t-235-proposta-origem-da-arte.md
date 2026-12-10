# 328 — T-235: proposta de origem da arte

**Data:** 2026-12-10 · **Spec:** v2.21 · **Requisito:** REQ-241 · **Horas:** `null`

Retomada do registro 327. O upload de capa introduzido na T-234 usa a mesma biblioteca de imagens que os formulários de carta e classe.

O CONTRATO v1.87 §3 propõe o aditivo FEAT-35 / FEAT-37 para gravar o nome ou título e o ID informados no primeiro upload bem-sucedido do hash. Reutilização, reenvio e importação de hash existente preservam o par. Em concorrência, os pedidos bem-sucedidos recebem o mesmo asset e a mesma origem, inclusive se o vencedor enviou apenas o arquivo.

Arquivos da etapa: `docs/CONTRATO.md`, este registro e o índice do devlog. A revisão textual e `git diff --check` conferem a proposta e seu histórico. Os cenários de API constam no aditivo para validação após o acordo. Código e testes aguardam o aceite do backend. A T-235 segue aberta.
