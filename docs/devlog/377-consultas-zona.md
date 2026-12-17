# 377 — Consultas de referências da zona

Em 16/12/2026, o vídeo mostrou a zona aberta e um aviso de falha na lista de cartas. O vídeo não mostra a resposta HTTP. Com MSW, confirmamos que abrir uma zona sem serviços consultava até coleções externas sem filtro.

Em CardForm.tsx e api/editor.ts, o formulário consulta missões locais e, para zonas publicadas, zonas locais para verificar ocupação. Só busca itens de todas as coleções com Mercado ou Ferreiro e montarias com Mercado. Falhas das consultas necessárias continuam gerando aviso.

CardForm.test.tsx cobre a coleção externa que falha sem filtro e a ativação do Mercado. Passaram 30 testes selecionados de CardForm e EditorPage, TypeScript e ESLint. O autor confirmou que, ao reabrir Abismo dos Ecos Esquecidos na coleção original, o aviso desapareceu.
