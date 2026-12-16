# T-257 — Legibilidade dos desfechos

- Data: 2026-12-16
- Horas: null
- REQ-260, D-141 (spec 2.52)

## O que mudou

- **Espaço (`RandomEventFace.css`):** `.event-rewards` e `.event-reward--icons` passam de 1em/0.75em para 1.75em de espaço, nos blocos Coisa boa e Coisa ruim (evento aleatório e de combate usam o mesmo `OutcomeBlock`).
- **Ação sem ícone:** `.event-reward--effect` com texto centralizado, `max-width: 80%` e `margin-inline: auto`.
- **Deck de recompensas:** o rótulo de `drawRewards` é "N do deck de recompensas" via `TermText`; termo novo `rewardDeck` em `terms.ts` (forma "deck de recompensas"), com o tooltip aprovado.
- **Tabela de ícones (`effectIcons.ts`):** `loseMount` ganha `trend: 'negative'`; `drawCards` usa o recurso `attributeDeck` (nome "Baralho de atributos") em vez da seleção de atributo. `searchAttribute` não muda.
- **Vigor e modificador (`EffectIcons.tsx`, `kit.css`):** classes `resource-icon__glyph--vigor` (`scale(1.5)`, encaixe igual) e `resource-icon__glyph--modifier`. O filtro `brightness(1.7) contrast(1.15)` com dois `drop-shadow` claros de 1px vale para o glifo do modificador nos efeitos e para `.modifier-icon__glyph` (véu sempre escuro).
- **Fixture "Carroça na estrada"** (`catalogFixtures.ts`, não é cópia do backend): coisa boa ganhou `drawRewards` 2, "Compre 1 carta.", "Recupere 9 de Vigor." e "+20% de Perfuração."; coisa ruim ganhou "Perca a montaria em uso." e "A dificuldade de fuga aumenta em 1." (`fleeTargetModifier`, fora da tabela, fica em texto).

## Testes

- Unitários: `effectIcons.test.ts` (drawCards e loseMount), `RandomEventFace.test.tsx` (quatro REQ-260; o teste "sem rótulo, sem seta" passou a usar consertar equipamento, já que a montaria agora tem seta), `CombatEventFace.test.tsx` e `Term.test.tsx` (lista fechada de termos).
- `CardForm.test.tsx` (REQ-194): a montagem fixa a coisa ruim vazia, premissa implícita que a fixture nova quebrava; nenhuma verificação mudou.
- E2E `card-viewer.spec.ts` (REQ-260): espaço de 1.75em nos dois blocos, texto centralizado em até 80%, termo e tooltip, seta da montaria, ícone do baralho, `scale(1.5)` do Vigor e filtro do modificador. `editor/combat-card.spec.ts` (REQ-260): filtro do `.modifier-icon__glyph` do inimigo. O espaço no combate não tem e2e próprio: a carta de teste de combate não tem passos, e o bloco é o mesmo `OutcomeBlock`.

## Problemas

- E2E com `VITE_USE_MOCKS=true` no ambiente do comando (o `.env.development.local` do autor desliga o MSW).

## Checks

format, lint, guarda, typecheck, `test:build`, unitários (2013) e e2e de `editor` e `party` (243) verdes. Revisão do spec-reviewer: aprovada, sem bloqueantes; a sugestão de testar o filtro no `ModifierIcon` virou o e2e REQ-260 de `editor/combat-card.spec.ts`.

## Commit sugerido

`style/t-257 outcome legibility spacing reward deck term and brighter modifiers`
