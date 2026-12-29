# 574 — CHORE — Desenvolvimento mais rápido e reutilização primeiro

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.229 · ROADMAP v1.154 · D-199 · Pedido do autor · Sem mudança no produto

## Objetivo

Encontrar o que atrasa o desenvolvimento: comandos em excesso, trabalho não pedido e coisas refeitas do zero.

## Evidências

- `errorText` está definida em 9 arquivos, e 7 arquivos têm `<table>`, embora exista `ListTable`.
- Tipos (17 s), lint (18 s) e formatação (9 s) rodavam em fila, sem depender um do outro.
- Uma tarefa aberta bloqueava as seguintes mesmo sem dependência, e há 47 abertas.
- Toda área sem movimento ganhava animação, mesmo sem pedido (REQ-227).

## Decisões do autor

- **Reutilizar primeiro:** usar, ampliar, mover para um lugar compartilhado e só então criar, com justificativa. Reutilizar não é forçar: se exigir várias exceções, criar outro sai mais barato.
- Verificações independentes rodam em paralelo.
- Uma tarefa aberta só bloqueia outra que dependa dela.
- Animação só quando a tarefa pede (D-199).
- **Cada IA tem instruções próprias e separadas.** Nenhuma lê, segue ou altera as das outras. O que é comum fica em `docs/`, em texto neutro. O Prettier não formata arquivos de instruções.

## Pendente, em tarefas próprias

- Unificar `errorText`.
- Trocar tabelas próprias por `ListTable` onde servir, depois da T-425.

## Checks

Só orientações e documentação: nenhum teste foi necessário.

## Backend

O ROADMAP v1.154 é compartilhado e precisa da cópia no outro repositório.
