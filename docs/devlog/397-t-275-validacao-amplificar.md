# 397 — T-275 · Amplificar na API real

2026-12-17 · FEAT-42 · REQ-269 a REQ-271 · Horas em `null`.

GET /health em localhost:3333 confirmou ok e contrato 1.105. MSW desligado. As quatro campanhas T-202 começaram com Lia, Vigor 10, duas Forças, uma Destreza, descarte vazio e inimigo com 200 PV. IDs de combate, turno e alvo vieram do GET de cada grupo.

- Catálogo e opção (opcao-e-recusas). Golpe Rúnico direcionado, custo 2, Poder 5, recarga zero. Texto conforme contrato, uma Força e +4 de Poder por unidade, sem efeitos adicionais. Máximo 3, pagáveis 2, elegíveis apenas hand-1 e hand-2.
- Recusas via API. Quatro unidades deram 409 amplifyUnitsExceeded, três deram 409 notEnoughAmplifyCost. Uma com hand-3 ou com as duas Forças deu 409 paymentInvalid. Menos uma deu 400 notNonNegativeInteger em amplify.units. Em sem-amplify, fixture.plain-axe tinha amplify null e uma unidade deu 409 notAmplifiable. GET integral idêntico após cada recusa. Uma tentativa preliminar com memberId no corpo deu unknownKey. Repeti sem essa chave conforme useAbility.
- Chromium, amplificado. O seletor ofereceu 0 a 2. POST com duas unidades e hand-1 e hand-2 retornou 200, amplifiedUnits 2. Histórico com amplificação e 24 de dano. GET confirmou 176 PV, Vigor 8, apenas hand-3 e descarte 2.
- Chromium, sem-amplificar. POST sem amplify retornou 200, amplifiedUnits 0 e 15 de dano. GET confirmou 185 PV, Vigor 8, mão intacta e descarte 0. Poder 13 e 5 calculado pelo catálogo e unidades. O evento informa dano e não expõe o Poder final.
- Editor via API. Do export fixture v2 extraí Machado e Lobos para dois CollectionExport v1 com IDs próprios de coleção e cartas. Importações t275-970b124a e t275-297fcf06 deram 400 CONTENT_INVALID em cards.0.card.enemies.0.abilities.0.amplify (cleave no primeiro inimigo) e cards.1.card.abilities.0.amplify.maxUnits (6). Prévia em lote deu 200 com ambos rejected nos mesmos campos.

Sem divergência contratual. Vite encerrado, portas 5173 e 5197 livres. CONTRATO 1.106 e ROADMAP 1.71 registram a validação. Revisão de conteúdo T-276 pendente.
