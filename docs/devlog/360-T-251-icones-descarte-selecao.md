# T-251 — Ícones de descarte e de seleção de atributo

- ID: T-251 (REQ-247, D-136)
- FEAT: nenhuma
- Data: 2026-12-16
- Status: aguardando revisão
- Spec: v2.46 · Contrato: sem mudança

## Objetivo

Usar as imagens novas do autor nos efeitos dos desfechos: descarte para as ações de descarte e seleção de atributo para comprar ou escolher cartas do deck de atributos.

## Decisões

- As imagens não estavam no Git. Os originais saíram de `docs/images/` para `assets-src/actions/` (`discard.webp`, `attribute-select.webp`), e as cópias, sem conversão, ficam em `src/assets/actions/`.
- **Desvio da D-136:** os ícones não entraram no `ResourceIcon`, porque ele exige as quatro partes de ajuda escritas pelo autor (REQ-249), e esses ícones só aparecem dentro de efeitos, onde o tooltip é o texto do efeito. Eles ficaram num catálogo próprio (`src/ui/actionIcons.ts`), com o novo glifo `action` no `EffectIcons`.
- Mapeamento: `drawCards` → seleção "+n" ▲; `searchAttribute` → seleção "n"; `discardHandCards` → um descarte "−n" ▼ por exigência; `millDeck` → descarte "−n" ▼.
- Para o e2e, a carta de teste "Carroça na estrada" (`executableEventFixture`) ganhou em "Coisa boa", depois do ouro, o efeito "Descarte 1 carta da mão.". Ela não é cópia do backend.
- O catálogo de imagens da skill `/assets` ganhou a linha "Ação de efeito".

## Arquivos

- `assets-src/actions/`, `src/assets/actions/` (novos)
- `src/ui/actionIcons.ts` (novo), `src/ui/effectIcons.ts`, `src/ui/cards/EffectIcons.tsx`
- `src/ui/effectIcons.test.ts`, `src/ui/cards/EffectIcons.test.tsx` (novo)
- `src/mocks/catalogFixtures.ts`, `tests/e2e/editor/card-viewer.spec.ts`
- `.claude/skills/assets/SKILL.md`

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-251 discard and attribute select effect icons`
