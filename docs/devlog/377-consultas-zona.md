# 377 — Consultas de referências da zona

Em 16/12/2026, o vídeo mostrou a zona aberta e um aviso de falha na lista de cartas. O vídeo não mostra a resposta HTTP. Com MSW, confirmamos que abrir uma zona sem serviços consultava até coleções externas sem filtro.

Em CardForm.tsx e api/editor.ts, o formulário consulta missões locais e, para zonas publicadas, zonas locais para verificar ocupação. Só busca itens de todas as coleções com Mercado ou Ferreiro e montarias com Mercado. Falhas das consultas necessárias continuam gerando aviso.

CardForm.test.tsx cobre a coleção externa que falha sem filtro e a ativação do Mercado. Passaram 30 testes selecionados de CardForm e EditorPage, TypeScript e ESLint. O autor confirmou que, ao reabrir Abismo dos Ecos Esquecidos na coleção original, o aviso desapareceu.

## Correção posterior (2026-12-17)

O teste "REQ-78: zona com ferreiro abre com o encantamento de elemento…" lia o nome do material logo na abertura. Como os itens agora só são consultados com o serviço ativo, o nome chega depois. O teste passou a esperar com `waitFor`, como o de Montaria. Sem mudança no produto. `CardForm.test.tsx`: 227 passaram.
