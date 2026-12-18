# UX — Caixa de Habilidades do equipamento

2026-12-18 · horas: 0.30 · REQ-272 · concluída · spec sem alteração · contrato sem alteração

## Objetivo

O autor mostrou um print da Cimitarra das Dunas Cortantes. Nele, a habilidade aparecia solta na área de texto, sem título, ao contrário das caixas Encantamento, Efeitos e Refino. Um equipamento pode ter mais de uma habilidade. O pedido foi pôr as habilidades numa caixa com título e cada uma num subcard mais escuro.

## Decisões

- **Título "[Habilidades]":** usa o mesmo destaque de "[Efeitos]" (`.ma-section-title`), sem tooltip, porque "Habilidades" não é termo do glossário.
- **Caixa só quando existe habilidade:** sem habilidades, a caixa não aparece.
- **Subcard:** o `.ma-ability-block` continua igual. Dentro da caixa, só o fundo fica mais escuro e a borda mais discreta, com 4 px entre as habilidades.

## Passos e comandos

1. Em `CardFrame.tsx`, as habilidades passaram a ficar numa `section` (`.ma-upgrade-section .ma-abilities-section`, `aria-label="Habilidades"`) com o título.
2. Em `CardFrame.css`, entrou o estilo de `.ma-abilities-section` e do subcard.
3. Testes REQ-272 em `CardFrame.test.tsx`: a caixa com título e dois subcards, e a ausência da caixa quando não há habilidades.

```
npx prettier --write src/ui/CardFrame.tsx src/ui/CardFrame.css src/ui/CardFrame.test.tsx
npx vitest run src/ui/CardFrame.test.tsx
npx vitest related --run src/ui/CardFrame.tsx
```

## Arquivos

- Alterados: `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css` (já em commit do autor: `1b24eb1 fix/abilities box title and darker ability subcards`).
- Alterado: `src/ui/CardFrame.test.tsx` (testes REQ-272).

## Como verificar

- Abra o detalhe da Cimitarra das Dunas Cortantes. A caixa tem o título "[Habilidades]", e "Corte Crescente" aparece num subcard mais escuro.
- Uma carta sem habilidades não mostra a caixa.

## Problemas

Nenhum.

## Checks

- `vitest related` de `CardFrame.tsx`: 32 arquivos, 1174 testes passando (antes dos testes novos).
- `CardFrame.test.tsx` com os testes novos: 54 testes passando.
- Sem e2e novo nem revisão visual (`/revisar-visual`), porque a mudança foi feita fora do fluxo `/visual`.

## Backend

Nenhuma dependência.

## Commit sugerido

`test/abilities box title and devlog entry`
