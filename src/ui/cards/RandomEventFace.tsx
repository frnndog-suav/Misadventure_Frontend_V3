import { animated, useReducedMotion, useTrail } from '@react-spring/web'
import rewardDeckIcon from '../../assets/resources/reward-deck.webp'
import { EditorRewards } from './EditorRewards'
import { useEditorCard } from '../../api/editor'
import { useContext, useRef, useState, type ReactNode } from 'react'
import { useCardDetail } from './cardDetail'
import { CardInfoPopover } from './CardInfoPopover'
import {
  type Card,
  useCatalogCard,
  type RandomEventCard as RandomEventCardData,
  type CombatEventCard as CombatEventCardData,
} from '../../api/catalog'
import type { Attribute } from '../../api/vocabulary'
import { AnySymbolIcon } from '../AnySymbolIcon'
import { attributeIcons } from '../attributeIcons'
import { cardTypeIcons } from '../cardTypeIcons'
import { effectIcons } from '../effectIcons'
import { EffectIcons } from './EffectIcons'
import { Tooltip } from '../overlays/Tooltip'
import { RemoteImage } from '../RemoteImage'
import { ResourceIcon } from '../ResourceIcon'
import { requirementResource } from '../resourceIcons'
import { termCatalog } from '../terms'
import { TermText } from '../TermText'
import './RandomEventFace.css'

/** Desfecho decidido pelo backend (`lastRandomEvent.resolution`). */
export type EventResolution = 'success' | 'setback' | 'escaped'

type Requirement = RandomEventCardData['requirements'][number]
type Outcome =
  RandomEventCardData['goodOutcome'] | CombatEventCardData['goodOutcome']
type Step = Extract<
  RandomEventCardData['goodOutcome'],
  { steps: unknown }
>['steps'][number]

function AttributeSymbol({
  attribute,
  count,
}: {
  attribute: Attribute
  count: number
}) {
  const { name } = termCatalog[attribute]
  return (
    <span className="event-symbol">
      <Tooltip text={<strong>{name}</strong>}>
        {(trigger) => (
          <span
            className="event-symbol__icon"
            role="img"
            aria-label={name}
            tabIndex={0}
            {...trigger}
          >
            <img src={attributeIcons[attribute]} alt="" draggable={false} />
          </span>
        )}
      </Tooltip>
      <span className="event-symbol__count">× {count}</span>
    </span>
  )
}

function RequirementView({ requirement }: { requirement: Requirement }) {
  if ('kind' in requirement && requirement.kind === 'attributes') {
    const specific = Object.entries(requirement.specific) as [
      Attribute,
      number | undefined,
    ][]
    return (
      <li className="event-requirement event-requirement--symbols">
        {specific.map(
          ([attribute, count]) =>
            count !== undefined && (
              <AttributeSymbol
                key={attribute}
                attribute={attribute}
                count={count}
              />
            ),
        )}
        {requirement.any > 0 && <AnySymbolIcon count={requirement.any} />}
      </li>
    )
  }
  const resource = requirementResource(requirement)
  return (
    <li className="event-requirement event-requirement--text">
      {resource && <ResourceIcon resource={resource} inline />}{' '}
      <TermText text={requirement.text} />
    </li>
  )
}

type RewardProps = {
  cardId: string
  copies: number
  search: boolean
  /** Materiais do refino (REQ-263): "1× nome" mesmo com uma cópia. */
  alwaysCount?: boolean
}

/** Miniatura de carta com rótulo (REQ-260); no Editor lê o rascunho e abre o popover. */
export function RewardCard(props: RewardProps) {
  return useContext(EditorRewards) ? (
    <EditorReward {...props} />
  ) : (
    <CatalogReward {...props} />
  )
}

function EditorReward(props: RewardProps) {
  const { data, isError } = useEditorCard(props.cardId)
  if (isError) return <CatalogReward {...props} />
  return <RewardThumbnail {...props} data={data?.card} isError={false} />
}

function CatalogReward(props: RewardProps) {
  const { data, isError } = useCatalogCard(props.cardId)
  return <RewardThumbnail {...props} data={data} isError={isError} />
}

/** Na partida (T-407): clique abre as informações; botão direito, o detalhe. */
function GameRewardInfo({
  card,
  name,
  children,
}: {
  card: Card
  name: string
  children: ReactNode
}) {
  const { ref, handlers, modal, show } = useCardDetail<HTMLButtonElement>(card)
  const [open, setOpen] = useState(false)
  // REQ-244: a carta de atributo sem efeitos não tem o que explicar.
  const hasInfo = card.type !== 'attribute'
  return (
    // Os eventos dos portais também sobem até a carta de origem.
    <div
      onClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        ref={ref}
        {...handlers}
        className="event-reward__info"
        aria-label={`Informações: ${name}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (hasInfo ? setOpen(true) : show())}
      >
        {children}
      </button>
      {modal}
      {hasInfo && (
        <CardInfoPopover
          card={open ? card : null}
          anchor={ref}
          hideOutcomes
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

function RewardInfo({
  card,
  name,
  children,
}: {
  card: Card
  name: string
  children: ReactNode
}) {
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <div onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        ref={anchor}
        className="event-reward__info"
        aria-label={`Informações: ${name}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      <CardInfoPopover
        card={open ? card : null}
        anchor={anchor}
        onClose={() => setOpen(false)}
      />
    </div>
  )
}

function RewardThumbnail({
  cardId,
  copies,
  search,
  alwaysCount = false,
  data,
  isError,
}: RewardProps & { data: Card | undefined; isError: boolean }) {
  const name =
    data !== undefined
      ? 'name' in data
        ? data.name
        : data.title
      : isError
        ? cardId
        : '…'
  const inEditor = useContext(EditorRewards)
  const thumbnail = (
    <span className="event-reward__thumb" aria-hidden="true">
      <RemoteImage
        src={data?.imageUrl ?? null}
        className="event-reward__art"
        fallback={
          data !== undefined ? (
            <img
              className="event-reward__category"
              src={cardTypeIcons[data.type]}
              alt=""
              draggable={false}
            />
          ) : null
        }
      />
      {copies > 1 && <span className="event-reward__copies">{copies}</span>}
    </span>
  )
  return (
    <li className="event-reward">
      {data && !inEditor ? (
        <GameRewardInfo key={cardId} card={data} name={name}>
          {thumbnail}
        </GameRewardInfo>
      ) : data && data.type !== 'attribute' ? (
        <RewardInfo key={cardId} card={data} name={name}>
          {thumbnail}
        </RewardInfo>
      ) : (
        thumbnail
      )}
      {search && <small className="event-reward__tag">Busca</small>}
      <span className="event-reward__name">
        {copies > 1 || alwaysCount ? `${copies}× ${name}` : name}
      </span>
    </li>
  )
}

function StepView({ step }: { step: Step }) {
  switch (step.type) {
    case 'grantReward':
      return (
        <RewardCard cardId={step.cardId} copies={step.copies} search={false} />
      )
    case 'searchReward':
      return <RewardCard cardId={step.cardId} copies={1} search />
    case 'drawRewards':
      return (
        <li className="event-reward">
          <img
            className="event-reward__deck"
            src={rewardDeckIcon}
            alt=""
            aria-hidden="true"
            draggable={false}
          />
          <span className="event-reward__name">
            <TermText text={`${step.count} do deck de recompensas`} />
          </span>
        </li>
      )
    case 'effect': {
      const icons = effectIcons(step.effect.activation)
      return icons ? (
        <li className="event-reward event-reward--icons">
          <EffectIcons items={icons} text={step.effect.text} />
        </li>
      ) : (
        <li className="event-reward event-reward--effect">
          <TermText text={step.effect.text} />
        </li>
      )
    }
    default: {
      const _exhaustive: never = step
      return _exhaustive
    }
  }
}

export function OutcomeBlock({
  title,
  tone,
  outcome,
}: {
  title: string
  tone: 'good' | 'bad'
  outcome: Outcome
}) {
  const steps = 'steps' in outcome ? outcome.steps : []
  const repeatsDescription =
    steps.length === 1 &&
    steps[0]?.type === 'effect' &&
    effectIcons(steps[0].effect.activation) === null &&
    steps[0].effect.text.trim() === outcome.text.trim()
  return (
    <section
      className={`event-outcome event-outcome--${tone}`}
      role="group"
      aria-label={title}
    >
      <h4 className="event-outcome__title">{title}</h4>
      <p className="event-outcome__text">
        <TermText text={outcome.text} />
      </p>
      {steps.length > 0 && !repeatsDescription && (
        <ul
          tabIndex={0}
          className="event-rewards"
          aria-label={`Recompensas: ${title}`}
        >
          {steps.map((step, index) => (
            <StepView key={index} step={step} />
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * Corpo da carta de evento aleatório na moldura PSX (REQ-245, D-125).
 * `edit`: tudo, na ordem do layout. `inGame`: ambientação e requisitos; o
 * desfecho aparece só depois que o backend decide a `resolution`.
 */
export function RandomEventFace({
  card,
  view,
  resolution,
}: {
  card: RandomEventCardData
  view: 'edit' | 'inGame'
  resolution?: EventResolution
}) {
  const showGood = view === 'edit' || resolution === 'success'
  const showBad = view === 'edit' || resolution === 'setback'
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
  blocks.push({
    key: 'requirements',
    node: (
      <div className="event-requirements">
        <h4 className="event-requirements__title">Requisitos</h4>
        <ul className="event-requirements__list" aria-label="Requisitos">
          {card.requirements.map((requirement, index) => (
            <RequirementView key={index} requirement={requirement} />
          ))}
        </ul>
        {escapeLine && (
          <p className="event-escape">
            <TermText text={escapeLine} />
          </p>
        )}
      </div>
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

/** Blocos do corpo do evento com entrada em cascata (REQ-245, REQ-252). */
export function EventFaceBlocks({
  blocks,
  view,
}: {
  blocks: { key: string; node: ReactNode }[]
  view: 'edit' | 'inGame'
}) {
  const reduced = useReducedMotion() ?? false
  const trail = useTrail(blocks.length, {
    from: { opacity: 0, y: 10 },
    to: { opacity: 1, y: 0 },
    config: { tension: 260, friction: 24 },
    immediate: reduced,
  })

  return (
    <div className="event-face" data-view={view}>
      {trail.map((style, index) => (
        <animated.div
          key={blocks[index].key}
          className="event-face__block"
          style={{
            opacity: style.opacity,
            transform: style.y.to((y) => `translateY(${Math.round(y)}px)`),
          }}
        >
          {blocks[index].node}
        </animated.div>
      ))}
    </div>
  )
}
