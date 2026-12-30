# 597 — T-420 e T-424 a T-426: entrada do jogo, saves e fundo do material

**Data:** 2026-12-30 · **Spec:** 2.244 (D-207) · Horas `null` · aguardando o teste do autor

## O que mudou

- **Tabelas (T-425).** Duas causas, as duas corrigidas:
  - Na campanha, a quantidade de linhas era estimada e encolhia uma por vez, com um pedido novo a cada passo. Agora é medida uma vez, antes do primeiro pedido, num espaço que não muda com os dados. Se um texto longo passar da altura reservada, só as linhas rolam.
  - Em Habilidades, no editor, a tabela sumia a cada página ou filtro. Agora a página anterior fica até a nova chegar.
  - Uma página além do fim não aparece mais vazia antes da correção. As tabelas locais (`ListTable`, `DeckTable`) não pedem dados e não tinham o problema.
- **Menu inicial (T-420).** Fundo do jogo, título e menu no centro. "Carregar jogo" abre os saves.
- **Campanha (T-424).** "Novo jogo" em primeiro plano e "Continuar jogo" logo abaixo.
- **Saves.** Num modal grande nas duas telas (`SavesButton`). Abre também com uma consulta na URL e ao voltar da partida. "Voltar" do navegador fecha. Fechar limpa a consulta.
- **Material (T-426).** O fundo gira no detalhe da carta, uma volta a cada 60 s. O ícone não se move. Parado com movimento reduzido.

## Problema encontrado

O `Modal` se prendia ao `<dialog>` que tinha o foco, mesmo quando ele saía da tela no mesmo instante. Ao congelar um save, a lista não aparecia. Corrigido em `src/ui/overlays/Modal.tsx`, com teste.

## Como verificar

`npx vitest run src/features/home src/features/play src/ui/overlays src/ui/cards/CardStage.test.tsx` e `npx playwright test tests/e2e/app tests/e2e/party/solo-layout.spec.ts`.

Medido em 1280×720, 2560×1440 e 480×800: a página não rola. A campanha mostra 4 linhas em 720 e 8 em 1440, sem rolagem interna. Em 480 de largura, a tabela da campanha rola na horizontal dentro do quadro.

## Dependência do backend

Nenhuma mudança de contrato.
