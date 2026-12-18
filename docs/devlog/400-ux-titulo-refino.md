# UX — Título do refino em uma linha

2026-12-18 · horas: null · REQ-78 · REQ-263 · aguardando revisão · contrato sem alteração

## Objetivo

Na face das cartas de equipamento, a caixa de Refino mostrava o título e, embaixo, o texto solto "Materiais por tentativa". O autor pediu "Até +N" na mesma linha do título, com o valor em destaque.

## Decisões

- A linha passou a mostrar "[Refino] Até +N". O "+N" usa `ma-effect-value ma-effect-value--buff`, a mesma cor verde dos bônus dos efeitos.
- O texto "Materiais por tentativa" saiu da face. A lista de miniaturas mantém o `aria-label` "Materiais por tentativa", usado pelos testes unitários, pelo e2e (`tests/e2e/editor/card-form.spec.ts`) e por leitores de tela.
- Sem materiais, a segunda linha passa a dizer "Materiais não definidos". Antes dizia "Materiais por tentativa: não definidos".
- Nas caixas de melhoria, o `strong` do título usa `display: block`. Só o parágrafo do Refino ganhou a classe `ma-refine-title`, que deixa o título em linha. Encantamento e Efeitos continuam iguais.

## Arquivos

- `src/ui/CardFrame.tsx`: parágrafo do Refino.
- `src/ui/CardFrame.css`: regra `.ma-upgrade-section .ma-refine-title > strong { display: inline; }`.
- `src/ui/cards/BlacksmithFields.test.tsx`: o teste da face confere `[Refino] Até +10` na mesma linha e a classe `ma-effect-value--buff` no `+10`.

## Como verificar

Abra uma carta de equipamento refinável (ex.: Adaga Serrilhada de Latão). A caixa de Refino deve mostrar "[Refino] Até +N" numa linha, com o número em verde, e as miniaturas dos materiais logo abaixo.

```
npx vitest related --run src/ui/CardFrame.tsx
```

## Problemas

- O primeiro `vitest` rodou a partir de `/d/` (d: minúsculo) e todos os 32 arquivos falharam sem executar testes. Rodar a partir de `D:\Github\Misadventure_Frontend_V3` resolveu.

## Checks

- `npx vitest related --run src/ui/CardFrame.tsx`: 32 arquivos, 1174 testes passaram.
- Prettier aplicado nos arquivos alterados.
- Sem e2e, typecheck nem revisão visual nesta etapa.

## Backend

Nenhuma dependência.

## Commit sugerido

`fix/refine box title shows max level inline`

## Revisão 2026-12-18 — T-278: [Efeitos] em destaque e nota do refino

Pedido do autor: o título [Efeitos] não tinha destaque, e "Materiais por tentativa" deveria voltar como aviso discreto no canto inferior direito da caixa de Refino.

**Spec 2.78:** REQ-272 ganhou os critérios de [Efeitos] em destaque, sem tooltip, e "[Refino] Até +{N}" numa linha com a nota no canto. O critério antigo, "limite abaixo de [Refino]", saiu. O REQ-263 passou a apontar para o REQ-272. Criada a T-278.

**Decisão:** "Efeitos" não é termo do glossário (`src/ui/terms.ts`). Com isso, o título usa a classe `ma-section-title`, com a cor `--color-accent` dos termos, sem sublinhado pontilhado nem tooltip. Torná-lo termo exigiria uma descrição nova no glossário (README II.4) e não foi pedido.

**Nota do refino:** `<p className="ma-refine-note" aria-hidden="true">`, depois da lista de materiais. Fica alinhada à direita, em 0.75em, itálico, com `--color-text-muted`. Usei o token em vez de opacidade para não prejudicar o contraste. Como a lista já tem o nome acessível "Materiais por tentativa", a nota fica escondida do leitor de tela para o nome não ser lido duas vezes. Sem materiais, a nota não aparece.

**Arquivos:** `docs/SPEC-FRONTEND.md`, `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css` e `src/ui/cards/BlacksmithFields.test.tsx`. O teste novo confere a classe da nota, que ela vem depois da lista e que [Efeitos] tem destaque sem ser `.term`.

**Checks:** `npx vitest run src/ui/cards/BlacksmithFields.test.tsx src/ui/CardFrame.test.tsx` → 2 arquivos, 66 testes passaram. `npx tsc --noEmit -p .` sem erros. Prettier aplicado. Sem e2e e sem `/revisar-visual`.

**Como verificar:** na Adaga Serrilhada de Latão, "Efeitos" aparece dourado entre colchetes, sem tooltip ao passar o mouse. Na caixa de Refino, "Materiais por tentativa" aparece pequeno e acinzentado, à direita, abaixo das miniaturas.

**Commit sugerido:** `fix/t-278 highlight effects title and refine materials note`
