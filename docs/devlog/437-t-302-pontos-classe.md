# 437 — T-302 — Validação real dos pontos da classe

2026-12-21 · FEAT-39 · REQ-285 · D-157 encerrada · horas: null

Contrato sincronizado com a cópia v1.123 do BE. GET /health em http://localhost:3333 confirmou a versão. Todos os cenários do aditivo passaram sem MSW.

- Chromium em http://localhost:5173/novo, com VITE_USE_MOCKS=false e service workers bloqueados. O catálogo respondeu 200. Guerreiro exibiu as duas frases fortes e a fraca da fixture sob os títulos esperados. Ao selecionar Ladino, os títulos e frases sumiram. A API devolveu duas listas vazias. A porta alternativa 5192 foi descartada porque a API permite a origem 5173.
- HTTP direto em coleção temporária com bard. POST 201 e PUT 200 apararam as pontas. PUT sem os campos devolveu duas listas vazias. Seis itens e 160 caracteres após aparar passaram nas duas listas.
- Para ambos os campos, 400 CONTENT_INVALID com igualdade exata de paths e mensagens da seção do aditivo para tipo de lista, item não textual, vazio, só espaços, sete itens e 161 caracteres. Com o sétimo em branco, veio primeiro o limite da lista e depois o erro de preenchimento em .6.
- Após publicar, GET /catalog/classes trouxe ["Resistente."] e []. Após nova edição, exportação e reimportação preservaram ambas as listas preenchidas e a ordem na releitura do Editor. Importação inválida trouxe classes.0.classDefinition.strengths antes de classes.0.classDefinition.strengths.6. O mesmo arquivo sem os dois campos importou com duas listas vazias.

Coleções temporárias removidas e ausência confirmada por 404. FIXES/ já ausente. Sem divergências.

O backend confirmou a validação integrada da T-302 sem divergências e marcou o aditivo como validado. O frontend sincronizou integralmente CONTRATO v1.124 e ROADMAP v1.87 e conferiu a igualdade das cópias por SHA-256. D-157 encerrada, sem mudanças de formato ou regra e sem pendências funcionais no backend.
