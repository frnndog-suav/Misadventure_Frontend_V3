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
