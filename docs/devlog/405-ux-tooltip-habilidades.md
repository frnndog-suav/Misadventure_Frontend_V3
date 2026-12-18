# UX — Tooltip no título [Habilidades]

2026-12-18 · horas: 0.20 · REQ-272 · concluída · spec 2.82 · contrato sem alteração

## Objetivo

O autor mostrou um print dos Coturnos do Passo Espectral. O título "[Habilidades]" da caixa de habilidades (devlog 402) não tinha o tooltip que [Encantamento] e [Refino] têm.

## Decisões

- **Termo `ability` no catálogo:** "Habilidade" (forma "Habilidades"), id do glossário do CONTRATO §2. O título usa `TermText`, como [Encantamento]. Isso reverte a decisão do devlog 402 de deixar o título sem tooltip.
- **Destaque em todo texto (aprovado pelo autor em 2026-12-18):** como todo termo, "Habilidade"/"Habilidades" com inicial maiúscula passa a ter destaque e tooltip em qualquer texto (ex.: "Habilidades de Água custam 20% menos Vigor"). Termos em minúscula não mudam.
- **Texto do tooltip (aprovado pelo autor em 2026-12-18):** "Ação especial que um equipamento ou montaria concede. A carta indica quando pode ser usada (em combate, fora dele ou nos dois), o custo, a recarga e os usos por turno."

## Arquivos

- `src/ui/terms.ts`: termo `ability`.
- `src/ui/CardFrame.tsx`: título da caixa com `TermText`.
- Testes: `src/ui/CardFrame.test.tsx` (título como termo), `src/ui/Term.test.tsx` (ids do catálogo), `src/ui/TermText.test.tsx` (Arcano localizado pelo nome; "Habilidades" entre os termos da carta).
- `docs/SPEC-FRONTEND.md` 2.82: REQ-272 cita o título [Habilidades] como termo.

## Como verificar

```
npx vitest run src/ui/Term.test.tsx src/ui/TermText.test.tsx src/ui/CardFrame.test.tsx src/lab/editor/CardForm.test.tsx
```

Laboratório: abra um equipamento com habilidade e passe o mouse (ou foque com Tab) em "Habilidades" no título da caixa.

## Checks

320 testes passaram nos quatro arquivos; typecheck verde.

## Commit sugerido

`fix/tooltip on abilities box title`
