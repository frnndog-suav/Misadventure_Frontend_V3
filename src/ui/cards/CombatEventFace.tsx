import { useId, type ReactNode } from 'react'
import type {
  CombatEventCard as CombatEventCardData,
  Enemy,
  Modifier,
} from '../../api/catalog'
import { AbilityBlockView } from '../CardFrame'
import { ModifierIcon } from '../ModifierIcon'
import { ResourceIcon } from '../ResourceIcon'
import { Term } from '../Term'
import { TermText } from '../TermText'
import { abilityBlock } from './cardFace'
import { formatNumber } from './format'
import { EventFaceBlocks, OutcomeBlock } from './RandomEventFace'
import './CombatEventFace.css'

/** Resultado do combate decidido pelo backend (`lastCombatResult.resolution`). */
export type CombatResolution = 'victory' | 'defeat' | 'escaped'

/** Ordem de exibição dos 7 modificadores (CONTRATO §2.3). */
const modifierOrder = [
  'attack',
  'defense',
  'accuracy',
  'evasion',
  'celerity',
  'piercing',
  'reflection',
] as const satisfies readonly Modifier[]

function EnemyBody({ enemy }: { enemy: Enemy }) {
  const titleId = useId()
  const title = enemy.count === 1 ? enemy.name : `${enemy.count}× ${enemy.name}`
  return (
    <section className="combat-enemy" role="group" aria-labelledby={titleId}>
      <h4 id={titleId} className="combat-enemy__title">
        {title}
      </h4>
      <ul
        className="combat-enemy__modifiers"
        aria-label={`Modificadores: ${enemy.name}`}
      >
        {modifierOrder.map((modifier) => (
          <li key={modifier} className="combat-enemy__modifier">
            <ModifierIcon
              modifier={modifier}
              value={enemy.modifiers[modifier]}
            />
            <Term id={modifier} />
            <span className="combat-enemy__value">
              {formatNumber(enemy.modifiers[modifier])}
            </span>
          </li>
        ))}
        {enemy.vigor !== null && (
          <li className="combat-enemy__modifier">
            <ResourceIcon resource="vigor" />
            <span>Vigor</span>
            <span className="combat-enemy__value">
              {formatNumber(enemy.vigor)}
            </span>
          </li>
        )}
      </ul>
      {enemy.abilities.map((ability, index) => (
        <AbilityBlockView key={index} ability={abilityBlock(ability)} />
      ))}
    </section>
  )
}

/**
 * Corpo da carta de evento de combate na moldura PSX (REQ-252, D-133), no
 * layout do evento aleatório. `inGame`: o desfecho aparece só depois que o
 * backend decide a `resolution` do combate.
 */
export function CombatEventFace({
  card,
  view,
  resolution,
}: {
  card: CombatEventCardData
  view: 'edit' | 'inGame'
  resolution?: CombatResolution
}) {
  const showGood = view === 'edit' || resolution === 'victory'
  const showBad = view === 'edit' || resolution === 'defeat'
  const escapeLine = card.noEscape
    ? 'Sem fuga'
    : card.escapeThreshold != null
      ? `Limiar de fuga: ${card.escapeThreshold}`
      : null

  const blocks: { key: string; node: ReactNode }[] = []
  if (card.flavorText)
    blocks.push({
      key: 'flavor',
      node: <p className="event-flavor">{card.flavorText}</p>,
    })
  card.enemies.forEach((enemy, index) =>
    blocks.push({ key: `enemy-${index}`, node: <EnemyBody enemy={enemy} /> }),
  )
  if (escapeLine)
    blocks.push({
      key: 'escape',
      node: (
        <p className="event-escape">
          <TermText text={escapeLine} />
        </p>
      ),
    })
  if (showGood)
    blocks.push({
      key: 'good',
      node: (
        <OutcomeBlock
          title="Coisa boa"
          tone="good"
          outcome={card.goodOutcome}
        />
      ),
    })
  if (showBad)
    blocks.push({
      key: 'bad',
      node: (
        <OutcomeBlock title="Coisa ruim" tone="bad" outcome={card.badOutcome} />
      ),
    })

  return <EventFaceBlocks blocks={blocks} view={view} />
}
