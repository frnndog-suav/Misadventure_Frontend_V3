# 483 — T-338 — Um inimigo por bloco no cliente e no Editor

**Data:** 2026-12-24 · **Etapa:** T-338 (REQ-312; D-176) · FEAT-04, FEAT-13 e FEAT-31 · SPEC 2.152 · CONTRATO 1.155 · **Status:** aguardando revisão

## Objetivo

Aplicar no cliente o aditivo "Um inimigo por bloco": sem `count` nem `copyIndex`, "Duplicar inimigo" no Editor e iguais distinguidos por "#n".

## Decisões

D-176 (spec). A tarefa continua `[ ]` até os oito cenários do aditivo passarem na API real.

## Passos e comandos

1. Testes primeiro: 14 falharam por falta da implementação.
2. `src/api/catalog.ts` e `src/api/combat.ts`: saem os dois campos. `z.object` descarta os que vierem de respostas antigas.
3. MSW: `fixture.howling-wolves` com dois blocos iguais (cenário 1) e `party-combat-crowd` com um bloco por lobo.
4. `combatUpdateText.ts`: `enemyName` e `participantNames` montam o "#n" para o palco, o relatório e a apresentação dos ajudantes.
5. Editor: sai "Quantidade do inimigo"; `ListField` ganha `duplicateLabel`, usado no evento de combate e no chefe final.
6. `index.css`: espaços verticais menores no palco abaixo de 56rem de altura.
7. `docs/PROMPT-GERACAO-DE-CARTAS.md`: sem quantidade por inimigo; para iguais, repetir o bloco.

Sem instalação de dependências.

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev`: `/lab/editor`, Coleção de Teste, carta "Lobos Uivantes"; e `/grupo/party-combat-crowd`.

## Problemas

- Em 1280×720, o "#n" somou uma linha de botões e tirou "Encerrar turno de combate" da vista (achado pelo e2e do REQ-311): resolvido com o CSS do passo 6, sem mudar o teste.
- Testes que contavam com um só lobo na fixture passaram a remover o segundo antes de seguir.
- `tests/e2e/editor/collections.spec.ts:135` (REQ-164) falha por esperar as abas sem "Habilidades". Não tem relação com a T-338 e não foi corrigido.
- O REQ-200 de `CardForm.test.tsx` falhou uma vez na suíte completa e passou depois, sozinho e no arquivo inteiro.

## Checks

- Tipos, lint, formatação, guarda e `npm run test:build`: passaram.
- Unitários: na suíte completa, 2302 passaram e 2 falharam (REQ-200, acima, e um teste da lista de inimigos, ajustado à fixture). Depois dos ajustes: `CardForm` 233 de 233; `src/api`, `src/ui`, `src/features/party` e `src/mocks` 1677 passaram, 1 ignorado; após as últimas edições, `src/ui/cards` e `PartySession` 552 de 552.
- E2E de `editor`, `party` e `lab`: 370 passaram e 3 falharam (duas corrigidas; a outra é a do REQ-164). Depois, `party`, `card-form` e `combat-card`: 236 de 236.
- `spec-reviewer`: aprovado, sem bloqueantes.

## Backend

Depende do backend: Aviso de backend dado para implementar o aditivo (CONTRATO v1.155). Em 2026-12-24, a API de `http://localhost:3333` ainda devolvia `count` (ex.: `base.goblin-ambush` com 2) e nenhum dos 10 saves tinha combate com inimigos repetidos. O save do cenário 6 precisa ser criado antes da atualização.

Depois, o aditivo foi `validado` (CONTRATO v1.157). Veja a revisão abaixo.

## Commit sugerido

`feat/t-338 one enemy per block in client and editor`

## Revisão 2026-12-24 — validação na API real

SPEC 2.153 · CONTRATO 1.157 · ROADMAP 1.124. Antes de validar, entraram as cópias do backend (CONTRATO v1.156 e ROADMAP v1.123).

Backend em `http://localhost:3333` (health 1.156). Frontend com o MSW desligado:

```powershell
$env:VITE_USE_MOCKS='false'; $env:VITE_API_URL='http://localhost:3333'; npm run dev -- --strictPort
```

As telas foram percorridas com um script do Playwright, em 1280×720. Os e2e do projeto não rodam nesse modo, porque dependem das fixtures do MSW. As entradas com `count` foram por HTTP, porque o Editor não envia mais o campo; usaram uma carta nova em duas coleções temporárias, apagadas no fim.

| Cenário | Como | Resultado |
| --- | --- | --- |
| 1. Leitura da carta | HTTP e Editor | Passou: 2 blocos iguais, vida 6, sem `count`; a prévia mostra "Inimigo 1 de 2". |
| 2. Substituir com A (`count: 3`) e B | HTTP e Editor | Passou: 200; resposta, leitura e exportação com `[A, A, A, B]`. No Editor, "Duplicar inimigo" e "Salvar rascunho" gravaram o quinto bloco sem enviar `count`. |
| 3. Importar com `count: 2` | HTTP e Editor | Passou: 201 e 2 blocos iguais. |
| 4. `count: 0` | HTTP | Passou: 400 `CONTENT_INVALID` em `enemies.0.count`; carta igual. |
| 5. Iniciar o combate | Tela, campanha `375ef87c-05f6-43e5-a771-5b637b8a791e` | Passou: ids distintos, `blockIndex` 0 e 1, sem `copyIndex`; `combatStarted` com os 2 "Lobo Cinzento". A tela mostra "#1" e "#2" na ordem, nos inimigos, nos botões "Atacar" e no relatório. |
| 6. Save anterior | Tela, campanha `8de6d947-27f0-4349-b640-887cc9c8f899` | Passou: 200, mesmos ids, vidas 5 e 6, `blockIndex` 0 e 1. A tela mostra "#1" com 5/6 e "#2" com 6/6. |
| 7. `count: 100` | HTTP | Passou: 400 em `enemies.0.count`; carta igual. |
| 8. B com `health: 0` | HTTP | Passou: 400 em `enemies.1.health`; carta igual. |

- A campanha do cenário 5 foi consumida (combate aberto). A do cenário 6 só foi aberta: nenhuma ação foi enviada.
- Os dois achados do devlog 480 continuam sem correção: a `key` repetida no popover da zona e o título cortado no palco.
- Nenhum código mudou nesta revisão.

Commit sugerido: `docs/t-338 one enemy per block validated against real backend`
