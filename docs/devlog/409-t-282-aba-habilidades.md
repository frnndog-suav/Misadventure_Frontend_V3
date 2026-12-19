# T-282 — Aba Habilidades

2026-12-19 · FEAT-43 · REQ-273 · D-152 · horas: null

O Editor abre a lista global em `/lab/editor?aba=habilidades`. AbilitiesSection usa o cliente da T-281 para os 12 filtros e a paginação de 25, 50 ou 100 itens. CardFilters compartilha o painel e filterOptions com a nova aba. AbilityDetails apresenta os blocos de leitura. Duplicar cria um rascunho. Remover pede confirmação e mostra as cartas de `details.usedBy` se houver conflito.

O e2e inicial falhou ao procurar a aba. Passaram 74 testes em EditorPage, EditorPage.css, CollectionsSection e api/abilities, quatro e2e Chromium em abilities, filters e collections-bar, typecheck e ESLint dos arquivos alterados. Duas expectativas antigas foram ajustadas para aceitar seletores adicionais no CSS e os totais variáveis da coleção de teste.

Com MSW, a verificação cobre a segunda página de 26 itens, o retorno à primeira ao mudar tamanho ou filtro, o resultado vazio, Ver, a recusa de remoção de Corte Flamejante com Lâmina do Crepúsculo, a duplicação e a exclusão da cópia. Em Chromium sem MSW, a origem na porta 5193 falhou. Na porta 5173, a API v1.111 em localhost:3333 devolveu 200 para classes, lista inicial, detalhes de fixture.flame-cut, filtro Sem elemento com fixture.shatter e lista com 100 por página. A verificação real desta etapa foi somente de leitura.

Nova habilidade e Editar têm os destinos sob `/lab/editor/habilidades` verificados pelo e2e. A página de destino depende da T-283, que não foi iniciada. A validação integrada da FEAT-43 continua na T-287.
