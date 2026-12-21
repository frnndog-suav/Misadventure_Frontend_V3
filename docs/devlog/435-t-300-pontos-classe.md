# 435 — T-300 — Pontos fortes e fracos no Editor de classes

2026-12-21 · FEAT-39 · REQ-285 (último critério) · D-157 · concluída com MSW

ClassForm reutiliza ListField para editar, ordenar e remover frases. classFormValues carrega as listas existentes e envia apenas itens com texto, na ordem escolhida. Uma lista só com espaços resulta em `[]`. Os limites continuam no backend.

O teste novo falhou pela ausência de Pontos fortes. Depois passaram os 34 testes de ClassesSection, o typecheck, o ESLint e os seis E2E de classes.spec.ts no Chromium com MSW. Prettier aplicado. O cenário de upload passou na repetição após uma falha de consulta à coleção.

Na criação de Mago, o E2E confere as duas listas no POST porque o MSW responde com um rascunho fixo. Em Guerreiro, remover o primeiro ponto forte coloca o segundo em seu lugar. Validação real prevista na T-302. Sem mudança de contrato.
