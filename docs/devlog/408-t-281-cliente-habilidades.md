# T-281 — Cliente da lista de habilidades

2026-12-19 · FEAT-43 · D-152 · horas: null

Sincronizados CONTRATO v1.111, ROADMAP v1.77 e content/ability-migration-report.json por cópia integral com hashes iguais. O relatório registra 198 habilidades, 17 arquivos, 25 renomeações, nenhuma entrada não convertida ou dividida.

Cliente em src/api/abilities.ts, schemas no catálogo e editor, fixtures e handlers em src/mocks. O formulário preserva o id do encantamento recebido e a face reconhece o tipo do slot. Dados antigos continuam legíveis. O MSW simula o CRUD e os filtros, sem reproduzir todas as validações cruzadas do backend.

Os testes iniciais falharam no tipo de encantamento e na ausência do módulo. Depois passaram 124 testes em 8 arquivos e o typecheck. Com VITE_FEAT43_FIXTURE apontando para http://localhost:3333, o teste de contrato sem MSW confirmou paginação, recusa de 30, filtros, compatibilidade com Espada e torso, leitura de habilidades, equipamento e zona, duplicação, edição, publicação e exclusão da cópia. Alterar a restrição da habilidade de espada para torso retornou CONTENT_INVALID com usedBy. Sem divergências nesse recorte.

Retomar na T-282. Faltam as telas, a gravação de referências nas cartas e a validação integrada da T-287, incluindo edição viva, restrições na partida, ferreiro e migração. Manter a fixture até concluir seus cenários. Solicitar a troca para 123-123-123 somente na etapa de migração.
