# 288 — T-201 — Encantamento e efeitos do equipamento

- **Data** 2026-12-07 · **Spec** v1.90, REQ-204, D-97 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

As seções de encantamento e de efeitos do equipamento começam com uma frase do que configuram, e cada campo tem "?" com o que é, como preencher, exemplo e impacto; "Ajuste de preço" e "Coletada com" dizem onde o valor aparece no jogo.

## Decisões

Em D-97 (`HelpBadges` reaproveita o contexto do stepper; textos de preço e coleta compartilhados com o recurso; Refino fora; teste do REQ-78 passa a usar `stringContaining`, por decisão do autor).

## Passos

1. Testes primeiro: bloco "REQ-204" em `CardForm.test.tsx` (3 testes, vermelhos pelo motivo certo) e um e2e em `card-form.spec.ts`.
2. `CardForm.tsx`: `HelpBadges`, "?" em `CheckboxField` e `ListField` no contexto, ajudas de Encantamento, Slots, Tipo, Refino mínimo, `priceAdjustmentHelp`, `scavengeToolHelp`; `help` em `EffectFields`.
3. `kit.css`: `.help-badges` (`display: contents`, ajuda só acessível) e `.lab-section-intro`.

## Arquivos

`src/lab/editor/{CardForm.tsx,CardForm.test.tsx}`, `src/ui/kit.css`, `tests/e2e/editor/card-form.spec.ts`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/lab/editor` → Coleção de Teste → "Nova carta" → Equipamento.

## Problemas

- O teste do REQ-78 exigia a descrição exata do erro de "Refino mínimo 1"; com a ajuda, a descrição inclui o texto da ajuda. A edição do teste foi bloqueada pela guarda e feita após decisão do autor.
- No e2e paralelo do editor, avatars, assets, card-enlarge e filters estouram o tempo no primeiro carregamento; passam com `--workers=1` e não tocam o que mudou.

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-201 enchantment and equipment effects help`
