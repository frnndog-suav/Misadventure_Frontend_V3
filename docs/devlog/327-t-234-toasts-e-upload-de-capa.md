# 327 — T-234: toasts e upload de capa

**Data:** 2026-12-10 · **Spec:** v2.21 · **Requisito:** REQ-240 · **Horas:** `null`

Retomada do registro 326. O Editor usa os toasts do Laboratório para avisos transitórios, inclusive após navegar e durante o cadastro de uma carta em diálogo. A validação junto aos campos, os detalhes das importações e os problemas da validação de dimensão continuam no contexto da operação.

Criar e editar coleção permitem pesquisar na biblioteca de imagens ou enviar uma capa. O envio usa a API existente de imagens. O formulário seleciona o ID recebido e o envia ao criar ou salvar a coleção. Um envio recusado preserva a seleção anterior.

Arquivos da etapa: `LabLayout.tsx`, `useLabToast.ts`, `AssetPicker.tsx`, páginas e formulários de coleções, cartas e classes, seções de coleções, cartas, classes, imagens e avatares, `BatchImport.tsx`, `CopyIdButton.tsx`, `editorPaths.ts`, testes unitários e cenários Chromium afetados, checklist da spec e índice do devlog.

Os dois testes iniciais do REQ-240 falharam pela ausência de “Enviar capa”. A rodada ampla de Vitest aprovou 430 de 431 testes. Após tornar determinística a verificação do estado de envio na aba Imagens, passaram os 71 testes da rodada dirigida, incluindo o caso anteriormente falho. Typecheck, ESLint e Prettier dos arquivos alterados passaram.

No Chromium com MSW, passaram o cenário de busca, envio e rejeição de capa do REQ-240 e as reexecuções de Imagens e Avatares. A rodada ampla também apontou uma falha no cenário de largura da tabela de habilidades do REQ-232. A medição foi de aproximadamente 578 px para um limite inferior a 541 px. Esse cenário fica pendente na revisão visual da T-237.

Na revisão da T-237, pesquisar uma imagem e depois usar “Enviar capa” em Nova coleção e Editar coleção. Conferir que o toast aparece, a imagem devolvida fica selecionada e a seleção sobrevive a uma tentativa de envio recusada. Ao salvar, conferir um único toast de resultado.
