# 168 — Camadas sobrepostas (modal, popover, tooltip)

- **Data** 2026-11-30
- **Status** T-129 aguardando revisão · REQ-137 · D-77
- **Documentos** spec v1.26: HUD da partida planejado e aprovado pelo autor (v1.25: REQ-137 a REQ-152, D-77, T-129 a T-143) e T-129 `[x]`. Contrato sem mudança (v1.33).

## Objetivo

Criar a base comum das camadas do novo HUD: modal sobre a tela inteira, popover ancorado e tooltip, todos renderizados no `body`.

## Decisões

- Planejamento do HUD a partir do teste do autor na pausa (ROADMAP §3, item 3), registrado na D-77: classes vêm do catálogo do backend; mão, status, modificadores e equipamentos do host; ordem fixa dos botões de painel; ações da vez no popover da zona (README 12.1), com "Recuperar" num botão só; sem log de acontecimentos; inventário em modal; descrições pelo catálogo de termos (D-20); composição dos modificadores e avatar dependem do contrato (T-141).
- Componentes sem lib nova. `Modal`: foco no primeiro focável (o "Fechar" do cabeçalho), Tab preso, Esc e "Fechar" devolvem o foco a quem abriu. `Popover`: posição `fixed` calculada pela âncora (`place.ts`): abaixo, ou acima se não couber, sempre dentro da janela; clique fora por `pointerdown`. `Tooltip`: render-prop que entrega `ref`, `aria-describedby` e os eventos ao elemento que o abre.
- Sem animação nas camadas: abrem iguais com e sem movimento reduzido.
- O detalhe da carta (REQ-129) ainda usa o modal antigo; a troca é a T-130.

## Arquivos

- `src/ui/overlays/` (novos): `Modal.tsx`, `Popover.tsx`, `Tooltip.tsx`, `place.ts`, `focus.ts`, `overlays.css`, `overlays.test.tsx`.
- `src/lab/LabPage.tsx` e `LabPage.test.tsx`: exemplos na vitrine "Componentes".
- `tests/e2e/lab/lab.spec.ts`: REQ-137.
- `docs/SPEC-FRONTEND.md`.

## Problemas

- Os e2e sobem o `npm run dev` com o `.env.development.local` do autor (`VITE_USE_MOCKS=false`); rodaram com `VITE_USE_MOCKS=true` na variável de ambiente (arquivo intocado).
- Numa execução, um e2e antigo do lab falhou uma vez e passou na seguinte (24/24); fora do escopo desta tarefa.

## Checks

- `client-guard`, `lint`, `typecheck`, `format:check`: ok.
- Vitest `src/ui/overlays` e `src/lab/LabPage.test.tsx`: 55 passaram.
- e2e `lab` (MSW): 24 passaram.
- `npm run test:build`: ok (laboratório fora do release).

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/lab` → seção "Componentes": "Abrir modal de exemplo", "Abrir popover de exemplo", "Tooltip de exemplo".

## Backend

Nenhuma dependência nesta tarefa. A T-141 trará o Aviso de backend (composição dos modificadores e avatar).

## Commit sugerido

`feat/t-129 overlay base modal popover tooltip`
