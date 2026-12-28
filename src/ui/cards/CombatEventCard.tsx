import { useContext, useId } from 'react'
import type {
  CombatEventCard as CombatEventCardData,
  Enemy,
  EnemyPhase,
  Modifier,
} from '../../api/catalog'
import { enemyInfoSchema, type EnemyInfo } from '../../api/vocabulary'
import {
  behaviorLabels,
  elementLabels,
  enemyAbilityPriorityLabels,
  enemyCategoryLabels,
  enemyTargetPriorityLabels,
  enemyTypeLabels,
} from '../labels'
import { Tooltip } from '../overlays/Tooltip'
import { Term } from '../Term'
import { behaviorDescriptions, termCatalog } from '../terms'
import {
  CardInfoContext,
  hiddenEnemyInfo,
  HideOutcomesContext,
  RevealedEnemyInfoContext,
} from './cardInfoContext'
import { formatNumber, formatSigned } from './format'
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
  const hideOutcomes = useContext(HideOutcomesContext)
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
                <EnemyBlock key={i} enemy={enemy} block={i} />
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
          if (hideOutcomes || !('steps' in outcome) || isEmptyOutcome(outcome))
            return null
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
          card.enemies.map((enemy, i) => (
            <EnemyBlock key={i} enemy={enemy} block={i} />
          ))}
      </InfoColumns>
    </CardFrame>
  )
}

/** O que a fase define, como impresso (REQ-302): nada é somado ou deduzido. */
function phaseChanges(phase: EnemyPhase, enemy: Enemy): string[] {
  const names = new Map(
    enemy.abilities.flatMap((a) => ('id' in a ? [[a.id, a.name]] : [])),
  )
  const modifiers = modifierOrder.flatMap((m) => {
    const value = phase.modifiers?.[m]
    return value === undefined
      ? []
      : [`${formatSigned(value)} ${termCatalog[m].name}`]
  })
  const lines: [string, string[]][] = [
    ['Comportamento', phase.behavior ? [behaviorLabels[phase.behavior]] : []],
    ['Modificadores', modifiers],
    ['Libera', (phase.abilityIds ?? []).map((id) => names.get(id) ?? id)],
    [
      'Prioridade de alvo',
      (phase.targetPriority ?? []).map((p) => enemyTargetPriorityLabels[p]),
    ],
    [
      'Prioridade de habilidade',
      (phase.abilityPriority ?? []).map((p) => enemyAbilityPriorityLabels[p]),
    ],
  ]
  return lines.flatMap(([label, values]) =>
    values.length > 0 ? [`${label}: ${values.join(', ')}`] : [],
  )
}

/** Bloco de um inimigo impresso na carta; valores como vieram do backend. */
export function EnemyBlock({
  enemy,
  block,
}: {
  enemy: Enemy
  /** Posição do inimigo em `card.enemies`. */
  block?: number
}) {
  const titleId = useId()
  const concealed = useContext(HideOutcomesContext)
  const revealed = useContext(RevealedEnemyInfoContext)
  const known = block === undefined ? [] : (revealed[block] ?? [])
  const shows = (info: EnemyInfo) => !concealed || known.includes(info)
  return (
    <section className="game-card-block" aria-labelledby={titleId}>
      <h4 id={titleId} className="game-card-block-title">
        {enemy.name}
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
      <EnemySecrets enemy={enemy} shows={shows} />
      {!enemyInfoSchema.options.every(shows) && <p>{hiddenEnemyInfo}</p>}
      {/* As regras brutas são do catálogo e do Editor. */}
      {!concealed && enemy.combatRules && (
        <details>
          <summary>Regras de combate</summary>
          <pre>{JSON.stringify(enemy.combatRules, null, 2)}</pre>
        </details>
      )}
    </section>
  )
}

/** O que fica oculto durante a partida até ser revelado (REQ-338, REQ-344). */
function EnemySecrets({
  enemy,
  shows,
}: {
  enemy: Enemy
  shows: (info: EnemyInfo) => boolean
}) {
  return (
    <>
      {/* REQ-280: Vigor logo depois da Vida. */}
      {shows('vigor') && enemy.vigor !== null && (
        <p>
          <Term id="vigor" /> {formatNumber(enemy.vigor)}
        </p>
      )}
      {shows('modifiers') && (
        <LabeledList
          label="Modificadores"
          items={modifierOrder}
          render={(m) => (
            <>
              {formatNumber(enemy.modifiers[m])} <Term id={m} />
            </>
          )}
        />
      )}
      {shows('abilities') && <Abilities abilities={enemy.abilities} />}
      {shows('phases') && <EnemyPhaseList enemy={enemy} />}
    </>
  )
}

export function EnemyPhaseList({ enemy }: { enemy: Enemy }) {
  return (
    <LabeledList
      label="Fases"
      items={enemy.phases ?? []}
      render={(phase, i) => (
        <>
          <strong>
            Fase {i + 1} · abaixo de {phase.healthBelowPercent}% da vida
          </strong>
          {phaseChanges(phase, enemy).map((text) => (
            <p key={text}>{text}</p>
          ))}
        </>
      )}
    />
  )
}
