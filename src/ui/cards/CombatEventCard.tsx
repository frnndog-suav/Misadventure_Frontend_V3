import { useContext, useId } from 'react'
import type {
  CombatEventCard as CombatEventCardData,
  Enemy,
  Modifier,
} from '../../api/catalog'
import {
  behaviorLabels,
  elementLabels,
  enemyCategoryLabels,
  enemyTypeLabels,
} from '../labels'
import { Tooltip } from '../overlays/Tooltip'
import { Term } from '../Term'
import { behaviorDescriptions } from '../terms'
import { CardInfoContext } from './cardInfoContext'
import { formatNumber } from './format'
import { isEmptyOutcome } from './outcome'
import {
  Abilities,
  CardFrame,
  EventOutcomes,
  InfoColumns,
  LabeledList,
} from './parts'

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

/** Carta de evento de combate (REQ-13, README 14.1, 18.1). */
export function CombatEventCard({ card }: { card: CombatEventCardData }) {
  const showInfo = useContext(CardInfoContext)
  // No popover o sabor vai para o fim da coluna do evento (REQ-259).
  const flavor = card.flavorText
  return (
    <CardFrame
      imageUrl={card.imageUrl}
      name={card.title}
      flavorText={showInfo ? null : flavor}
    >
      <InfoColumns
        right={
          showInfo && card.enemies.length > 0
            ? card.enemies.map((enemy, i) => (
                <EnemyBlock key={i} enemy={enemy} />
              ))
            : null
        }
      >
        <EventOutcomes
          goodOutcome={card.goodOutcome}
          badOutcome={card.badOutcome}
          noEscape={card.noEscape}
        />
        {card.escapeThreshold != null && (
          <p>
            <Term id="escapeThreshold" />: {card.escapeThreshold}
          </p>
        )}
        {(
          [
            ['Vitória', card.goodOutcome],
            ['Derrota', card.badOutcome],
          ] as const
        ).map(([label, outcome]) => {
          if (!('steps' in outcome) || isEmptyOutcome(outcome)) return null
          if (outcome.steps.length === 0)
            return <p key={label}>Desfecho executável sem passos</p>
          return (
            <details key={label}>
              <summary>Passos do desfecho de {label.toLowerCase()}</summary>
              <pre>{JSON.stringify(outcome.steps, null, 2)}</pre>
            </details>
          )
        })}
        {showInfo && flavor !== null && (
          <p className="game-card-flavor">{flavor}</p>
        )}
        {!showInfo &&
          card.enemies.map((enemy, i) => <EnemyBlock key={i} enemy={enemy} />)}
      </InfoColumns>
    </CardFrame>
  )
}

/** Bloco de um inimigo impresso na carta; valores como vieram do backend. */
export function EnemyBlock({ enemy }: { enemy: Enemy }) {
  const titleId = useId()
  const title = enemy.count === 1 ? enemy.name : `${enemy.count}× ${enemy.name}`
  return (
    <section className="game-card-block" aria-labelledby={titleId}>
      <h4 id={titleId} className="game-card-block-title">
        {title}
      </h4>
      {enemy.flavorText !== null && (
        <p className="game-card-flavor">{enemy.flavorText}</p>
      )}
      {/* REQ-280: o valor com rótulo, como os ícones da face ("Tipo: X"). */}
      {enemy.enemyTypes.length > 0 && (
        <p>
          {enemy.enemyTypes.length === 1 ? 'Tipo' : 'Tipos'}:{' '}
          {enemy.enemyTypes.map((t) => enemyTypeLabels[t]).join(', ')}
        </p>
      )}
      <p>
        <Term id="creature" />: {enemy.creature}
      </p>
      <p>
        <Term id="enemyCategory" />: {enemyCategoryLabels[enemy.enemyCategory]}
      </p>
      {enemy.element !== null && (
        <p>
          <Term id="element" />: {elementLabels[enemy.element]}
        </p>
      )}
      {/* REQ-262: Comportamento logo depois de Elemento. */}
      <p>
        <Term id="behavior" />:{' '}
        <Tooltip text={behaviorDescriptions[enemy.behavior]}>
          {(trigger) => (
            <span {...trigger} className="term" tabIndex={0}>
              {behaviorLabels[enemy.behavior]}
            </span>
          )}
        </Tooltip>
      </p>
      <p>Vida {formatNumber(enemy.health)}</p>
      {/* REQ-280: Vigor logo depois da Vida. */}
      {enemy.vigor !== null && (
        <p>
          <Term id="vigor" /> {formatNumber(enemy.vigor)}
        </p>
      )}
      <LabeledList
        label="Modificadores"
        items={modifierOrder}
        render={(m) => (
          <>
            {formatNumber(enemy.modifiers[m])} <Term id={m} />
          </>
        )}
      />
      <Abilities abilities={enemy.abilities} />
      {enemy.combatRules && (
        <details>
          <summary>Regras de combate</summary>
          <pre>{JSON.stringify(enemy.combatRules, null, 2)}</pre>
        </details>
      )}
    </section>
  )
}
