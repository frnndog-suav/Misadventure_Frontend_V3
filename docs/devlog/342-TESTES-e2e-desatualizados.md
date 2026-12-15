# TESTES — 8 testes e2e desatualizados

- ID: TESTES (fora das tarefas; encontrados na [341](341-SEGURANCA-vite-cve-2026-140097.md))
- FEAT: nenhuma
- Data: 2026-12-15
- Status: concluída (revisada em 2026-12-15)
- Spec e contrato: sem mudança

## Objetivo

Corrigir os 8 testes e2e que falhavam desde antes do Vite 8.4.4. Nos 8 casos o app segue a spec atual. Os testes é que ficaram para trás quando REQs posteriores mudaram a tela; nenhum código de `src/` foi alterado.

## Decisões (causa → correção)

| Teste | REQ que mudou a tela | Correção |
|---|---|---|
| `party-session.spec.ts`: REQ-118, REQ-75 (resultado do booster) e REQ-30 (build) | REQ-182: a face da carta de atributo aparece dentro do item da lista | Comparar só a linha de texto (`:scope > :first-child`), como os testes unitários já fazem (`li.firstElementChild`) |
| `images.spec.ts`: REQ-155, teste 1 | D-118 (3), REQ-228: atributo com `imageUrl: null` usa o fundo padrão, não o "?" | Esperar `.ma-standard-art__background` na Resistência |
| `images.spec.ts`: REQ-155, teste 2 | Cabeçalho da carta com ícones `<img>` (tipo e atributo) | Contar só `img.ma-art-image` |
| `editor/assets.spec.ts`: REQ-156 | A fixture `assetsFixture` passou a ter 3 imagens (REQ-241); o commit 07e71c8 atualizou só o teste unitário | Contagem de 2 para 3 (a ordem e os casos de exclusão continuam válidos) |
| `editor/card-rules.spec.ts`: REQ-194 | REQ-175: "Carta salva." virou toast | Procurar na região "Notificações do laboratório" |
| `editor/card-form.spec.ts`: REQ-232 | REQ-236 (T-230): as tabelas de habilidades e efeitos ocupam a largura disponível | O "não estica" do REQ-232 passa para a tabela "Materiais" da Espada Curta, num teste novo com tela de 2560×1440; o teste das habilidades passa a conferir o REQ-236 (largura ≥ região − 4 px) e mantém o "Ver" |

Na tabela de habilidades o REQ-236 parecia uma regressão. Medi: a tabela ocupa a região inteira tanto em 1280 px quanto em 2560 px. A causa é a regra `min-inline-size: 100%` em `src/lab/editor/EditorPage.css`, que entrou de propósito no commit 292bf92 (T-230).

## Passos e comandos

```
VITE_USE_MOCKS=true npx playwright test --last-failed     # reproduz os 8
npx playwright test <specs> -g "REQ-156|REQ-194|REQ-155|REQ-118|REQ-30|REQ-75"
npx playwright test tests/e2e/editor/card-form.spec.ts -g "REQ-232|REQ-236"
npx prettier --write <specs alterados>
npm run lint && npm run typecheck
npx playwright test                                         # suíte inteira, com os mocks ligados
```

## Arquivos

Alterados:
- `tests/e2e/party/party-session.spec.ts`
- `tests/e2e/party/images.spec.ts`
- `tests/e2e/editor/assets.spec.ts`
- `tests/e2e/editor/card-rules.spec.ts`
- `tests/e2e/editor/card-form.spec.ts` (+1 teste: REQ-232, materiais)

## Como verificar

Com `VITE_USE_MOCKS=true` (o `.env.development.local` do autor desliga os mocks; veja a 341) e sem outro dev server do projeto aberto (trava do Vite 8.4):

```
VITE_USE_MOCKS=true npx playwright test
```

## Problemas

Na investigação usei specs temporários (`zz-debug.spec.ts`) e um script de inspeção. Todos foram apagados.

Instabilidade conhecida (revisão, 2026-12-15): o teste do REQ-155 com `imageUrl` (`tests/e2e/party/images.spec.ts`, linha 12, fora do que a 342 alterou) falha às vezes com vários processos em paralelo: a partida ainda mostra "Carregando a partida…" quando acabam os 5 s de espera. Sozinho, passa. Corrigido em 2026-12-15 com autorização do autor: a primeira espera do teste subiu para 15 s (8 de 8 passaram com 4 processos em paralelo).

## Checks

- lint: passou
- typecheck: passou
- Prettier: passou em `tests/e2e`
- Playwright: **270 de 270** passaram (eram 269 testes mais o novo do REQ-232)

## Backend

Nenhuma dependência.

## Commit sugerido

`test/update stale e2e tests for req-182, req-228, req-175 and req-236`
