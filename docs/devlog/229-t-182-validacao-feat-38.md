# 229 — T-182 — Validação da FEAT-38 com API real

- **Data** 2026-12-03
- **Horas da sessão** `null`
- **Status** concluída
- **Referências** REQ-182 a REQ-184, CONTRATO v1.57 §3.38, ROADMAP v1.49 e devlog 166 do backend.

O Chromium abriu o frontend no Vite em `http://localhost:5173`, com `VITE_API_URL=http://localhost:3333`, `VITE_USE_MOCKS=false` e sem registro de service worker. `GET /health` confirmou `contractVersion: "1.57"`. Os IDs de membro dos oito saves conferiram com o manifesto.

- **Editor e catálogo.** A classificação e a arte conferiram nas seis cartas do roteiro. Força e Resistência padrão exibiram arte local. A básica exclusiva, a sinérgica e a aprimorada carregaram o PNG fornecido. A sinérgica legada exibiu a arte genérica. Ao bloquear a URL do PNG no Chromium, a básica exclusiva exibiu a arte genérica e preservou a classificação e o vínculo. Publicar `fixture.t160-draft` pelo Editor retornou `400 CONTENT_INVALID` em `artAssetId` e mostrou a mensagem no formulário. Pela API, publicar `mage` retornou `400` em `starterDeck.0.cardId`, e o catálogo listou o pré-pronto válido de `warrior`.
- **Pré-pronto e decks (`5e0604db-0915-4635-be4c-649d312d6658`).** O slot inicial tinha 30 Resistências e 30 Forças, com cofre vazio. Guardar 60 Forças e desmontar o slot inicial pela interface deixou apenas a nova composição, com cofre vazio.
- **Build pela pasta (`0ed12b34-6b3f-40dc-8098-2ce6066fb456`) e pelo cofre (`8f7ca779-43fc-448d-ac90-0637e3aae187`).** Os formulários exibiram oferta ilimitada das básicas padrão. Pela API, oito exclusivas retornaram `409 notOwned`, e cinco sinérgicas ou aprimoradas retornaram `409 copyLimitExceeded`. O estado completo consultado, inclusive PA e `savedAt`, ficou igual após cada recusa. Pela interface, sete exclusivas entraram na build de 60, saíram da fonte e mantiveram a oferta em sete.
- **Booster elegível no inventário (`ccd444d1-fe8e-401e-92db-7b72001dc6d0`) e no cofre (`206c20a1-9674-4c0c-b817-dd9d84977692`).** A abertura pela interface mostrou oito resultados, sete exclusivas comuns e uma sinérgica. Os totais persistidos conferiram na pasta de TCG e no cofre, respectivamente.
- **Booster sem elegíveis no inventário (`4e4e6d01-4179-4451-886a-e8708b929c60`) e no cofre (`165b3233-f84e-4f3d-9f8d-cb0236dd93fc`).** A abertura pela interface mostrou a mensagem de coleção sem cartas disponíveis. A API retornou `409 boosterEmpty` e preservou o estado, com o booster fechado.
- **Reabertura legada (`cb1aae5d-243a-4427-a246-8f2edcd9bba4`).** Encerrar e reabrir pelo frontend preservou build, deck guardado, pilha, mão, descarte, pasta e cofre. A consulta somente leitura ao estado persistido confirmou IDs, ordem e quantidades dessas estruturas contra o manifesto inicial.

Arquivos alterados na validação: SPEC-FRONTEND, índice do devlog e este registro. A instância de teste do Vite foi encerrada e a porta foi liberada. Os saves usados nas operações bem-sucedidas ficaram no estado resultante. O devlog 166 contém o procedimento de restauração do laboratório para uma nova rodada.

O backend registrou o retorno da T-182 no devlog 166 e fechou a FEAT-38 como validada nos dois lados. As cópias integrais de `docs/CONTRATO.md` v1.58 e `docs/ROADMAP.md` v1.50 foram sincronizadas e conferidas por SHA-256. A etapa foi documental e usou os resultados já registrados. Horas da sessão `null`.
