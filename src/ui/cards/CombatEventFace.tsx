import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import { useContext, useId, type ReactNode } from 'react'
import type {
  CombatEventCard as CombatEventCardData,
  Enemy,
  Modifier,
} from '../../api/catalog'
import { enemyInfoSchema, type EnemyInfo } from '../../api/vocabulary'
import { AbilityBlockView, EnemyIconList, Marquee } from '../CardFrame'
import { ModifierIcon } from '../ModifierIcon'
import { ResourceIcon } from '../ResourceIcon'
import { Term } from '../Term'
import { TermText } from '../TermText'
import { abilityBlock, type EnemyIconRow } from './cardFace'
import { hiddenEnemyInfo, RevealedEnemyInfoContext } from './cardInfoContext'
import { EnemyPhaseList } from './CombatEventCard'
import { formatNumber } from './format'
import { isEmptyOutcome } from './outcome'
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

function EnemyBody({
  enemy,
  label,
  icons,
  position,
  concealed,
  block,
}: {
  /** Posição do inimigo em `card.enemies`. */
  block: number
  /** Na partida, só nome, ícones e o revelado (REQ-338, REQ-344). */
  concealed: boolean
  enemy: Enemy
  label?: string
  icons?: EnemyIconRow
  /** REQ-262: índice "#n" antes do nome, com mais de um inimigo. */
  position?: number
}) {
  const titleId = useId()
  const revealed = useContext(RevealedEnemyInfoContext)[block] ?? []
  const shows = (info: EnemyInfo) => !concealed || revealed.includes(info)
  const vigor = shows('vigor') ? enemy.vigor : null
  const reduced = useReducedMotion() ?? false
  const title =
    position === undefined ? enemy.name : `#${position} ${enemy.name}`
  return (
    <section
      className="combat-enemy"
      role="group"
      aria-labelledby={label === undefined ? titleId : undefined}
      aria-label={label}
    >
      <div className="combat-enemy__header">
        <Marquee
          as="h4"
          id={titleId}
          text={title}
          viewportClass="combat-enemy__title-viewport"
          textClass="combat-enemy__title"
          focusable
          reduced={reduced}
        />
        {icons !== undefined && <EnemyIconList row={icons} />}
      </div>
      {(shows('modifiers') || vigor !== null) && (
        <ul
          className="combat-enemy__modifiers"
          aria-label={`${shows('modifiers') ? 'Modificadores' : 'Vigor'}: ${enemy.name}`}
        >
          {shows('modifiers') &&
            modifierOrder.map((modifier) => (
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
          {vigor !== null && (
            <li className="combat-enemy__modifier">
              <ResourceIcon resource="vigor" />
              <span>Vigor</span>
              <span className="combat-enemy__value">{formatNumber(vigor)}</span>
            </li>
          )}
        </ul>
      )}
      {shows('abilities') &&
        enemy.abilities.map((ability, index) => (
          <AbilityBlockView key={index} ability={abilityBlock(ability)} />
        ))}
      {/* A face de edição não imprime as fases; na partida, só se reveladas. */}
      {concealed && shows('phases') && <EnemyPhaseList enemy={enemy} />}
      {!enemyInfoSchema.options.every(shows) && (
        <p className="combat-enemy__hidden">{hiddenEnemyInfo}</p>
      )}
    </section>
  )
}

/**
 * Um inimigo por vez (REQ-254): o bloco desliza na direção da seta; com
 * movimento reduzido, troca na hora. A animação não bloqueia as setas.
 * Remonta a cada troca (`key`), então só anima quando o inimigo muda.
 */
function EnemyCarousel({
  enemies,
  index,
  direction,
  icons,
  concealed,
}: {
  concealed: boolean
  enemies: Enemy[]
  index: number
  direction: number
  icons?: EnemyIconRow
}) {
  const reduced = useReducedMotion() ?? false
  const enemy = enemies[index]
  const style = useSpring({
    from: { x: reduced ? 0 : direction * 24, opacity: reduced ? 1 : 0 },
    to: { x: 0, opacity: 1 },
    immediate: reduced,
    config: { duration: 160 },
  })
  if (enemy === undefined) return null
  return (
    <animated.div
      className="combat-enemy-carousel"
      style={{
        opacity: style.opacity,
        transform: style.x.to((x) => `translateX(${Math.round(x)}px)`),
      }}
    >
      <EnemyBody
        enemy={enemy}
        label={`Inimigo ${index + 1} de ${enemies.length}: ${enemy.name}`}
        icons={icons}
        position={index + 1}
        block={index}
        concealed={concealed}
      />
    </animated.div>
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
  enemyIndex = 0,
  direction = 1,
  enemyIcons,
}: {
  card: CombatEventCardData
  view: 'edit' | 'inGame'
  resolution?: CombatResolution
  /** Inimigo visível no carrossel (REQ-254), quando há 2 ou mais. */
  enemyIndex?: number
  direction?: number
  /** Fileira de ícones de cada inimigo (REQ-257), na ordem de `enemies`. */
  enemyIcons?: EnemyIconRow[]
}) {
  const showGood =
    (view === 'edit' || resolution === 'victory') &&
    !isEmptyOutcome(card.goodOutcome)
  const showBad =
    (view === 'edit' || resolution === 'defeat') &&
    !isEmptyOutcome(card.badOutcome)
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
  if (card.enemies.length > 1)
    blocks.push({
      key: 'enemies',
      node: (
        <EnemyCarousel
          key={enemyIndex}
          enemies={card.enemies}
          index={enemyIndex}
          direction={direction}
          icons={enemyIcons?.[enemyIndex]}
          concealed={view === 'inGame'}
        />
      ),
    })
  else
    card.enemies.forEach((enemy, index) =>
      blocks.push({
        key: `enemy-${index}`,
        node: (
          <EnemyBody
            enemy={enemy}
            block={index}
            icons={enemyIcons?.[index]}
            concealed={view === 'inGame'}
          />
        ),
      }),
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
