# 416 — T-288 · FEAT-43 · 2026-12-20

REQ-275, D-152, CONTRATO v1.115. Retomada de 412, 414 e 415. CardForm usa AbilityReferences na montaria e nos inimigos da etapa de missão e do chefe final. A etapa mantém o combate em JSON e mostra uma lista por inimigo quando o conteúdo pode ser lido. cardFormValues e useReferencedPreview recuperam as referências e a prévia. O cliente em api/editor envia abilityIds na ordem escolhida e omite abilities. CollectionsSection exibe a mensagem e as citações de details.usedBy na substituição recusada.

Os quatro e2e novos falharam antes da implementação. Com os handlers do MSW, o Chromium confirmou fitHolder isolado, busca, Ver e link de edição em nova aba. No Pônei de Guerra, arrastar Corte Flamejante antes de Trote manteve a ordem no PUT. Na missão, remover a referência preservou o nome do inimigo e noEscape. A substituição incompatível mostrou as duas cartas com suas coleções. Os testes que dependiam da edição na montaria passaram para a página da habilidade. A regressão do REQ-201 levou ao ajuste de altura e redimensionamento do texto em EditorPage.css.

Passaram 16 e2e selecionados do editor, 61 testes selecionados de CardForm e cardFormValues, typecheck, ESLint, Prettier e git diff --check. Vite PIDs 17016 e 27144 encerrados, porta 5189 liberada.

ROADMAP v1.78. FEAT-43 pronta com MSW. A T-287 depende da URL da API, dos dados de teste e do relatório de migração de todas as coleções, em especial 123-123-123. Sem API real nesta etapa. O aditivo já foi validado na T-289.

Horas da sessão — `null`.
