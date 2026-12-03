# 228 — T-181 — Disponibilidade e aquisição na build

- **Data** 2026-12-03
- **Horas da sessão** `null`
- **Status** concluída com MSW
- **Referências** FEAT-38, REQ-184 e D-83 da SPEC-FRONTEND v1.72, CONTRATO v1.56 §3.38 e devlog 227.

Ajustar deck e Editar build usam as listas de `player.buildAvailability` da ação correspondente. Buscam no catálogo também as cartas fora da build e do estoque. Uma básica padrão mostra “Oferta ilimitada”, e uma colecionável mostra o total disponível na build. Guardar deck também oferece as básicas padrão. As ações continuam enviando a composição, e a API decide os efeitos sobre o estoque e valida a posse e o teto. Respostas anteriores que omitem o campo mantêm as listas de seleção existentes.

- `src/api/parties.ts` reconhece as duas listas de disponibilidade e o limite anulável.
- `src/features/party/PartySession.tsx` integra a oferta ao catálogo e aos formulários da build e do cofre.
- `src/mocks/attributeBuildFixtures.ts` e `src/mocks/handlers.ts` servem partidas de cenário para ajuste, edição e abertura de booster.
- `src/api/deck.test.tsx` verifica a oferta, a aceitação de sete cópias, a recusa de oito sem alteração do estado e as oito entradas do booster nos dois destinos. `src/features/party/PartySession.test.tsx` verifica a oferta visível nos dois formulários e o resultado do booster no inventário.
- `docs/SPEC-FRONTEND.md` e o índice do devlog registram a conclusão com MSW.

**Roteiro com MSW.** Em `/grupo/party-feat38-adjustDeck`, abra Aqui → Ajustar deck. Destreza deve aparecer com zero na build e oferta ilimitada. Com 30 Resistências e 22 Forças padrão, envie oito Forças Exclusivas. A ação deve mostrar a recusa e preservar build, pasta e PA. Mude para 23 Forças padrão e sete exclusivas. A build deve ficar com 60 cartas e a pasta, sem as sete unidades transferidas. Em `/grupo/party-feat38-editBuild`, repita em Aqui → Usar cofre → Editar build e confira o mesmo limite usando o estoque do cofre. Nos cenários `/grupo/party-feat38-prepare` e `/grupo/party-feat38-useVault`, abra o Booster de Teste pelo inventário e pelo cofre, respectivamente. O resultado deve mostrar sete Forças Exclusivas e uma Força e Resistência, com os totais no destino correspondente. Como caso de borda, confira que a oitava exclusiva é recusada mesmo quando a composição tem 60 cartas.

**Validações.** Passaram 758 testes em 19 arquivos da partida, dos clientes de API, do Editor e da face de atributo. Passaram também o build de produção com typecheck, o ESLint nos arquivos TypeScript alterados e o `git diff --check`. O build emitiu o aviso de tamanho do bundle JavaScript.

**Backend.** A T-182 aguarda a implementação da §3.38, a URL e os dados de teste da API real para validar do Editor ao booster, incluindo pré-pronto, decks guardados e estoque legado.

**Commit sugerido** `feat/t-181 feat-38 attribute availability in builds`
