import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'
import type { CombatAction } from '../../api/combat'
import type { Card, ClassDefinition } from '../../api/catalog'
import type { Party, PartyAction, PartyMember } from '../../api/parties'
import { RevealedEnemyInfoContext } from '../../ui/cards/cardInfoContext'
import { DetailEventCard } from '../../ui/cards/DetailEventCard'
import { HintTerm, type Hint } from '../../ui/HintTerm'
import { Modal } from '../../ui/overlays/Modal'
import { Popover } from '../../ui/overlays/Popover'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { BoostStrip } from './BoostStrip'
import type { BoostChoice } from './boostChoice'
import { effectSourceName, nameOf } from './cardNames'
import { ProjectedAction } from './CombatPanel'
import {
  abilityCardId,
  abilitySource,
  conditionLabel,
  equippedAbility,
} from './combatOptions'
import type { ArenaView, CombatFrame, CombatPlayback } from './combatPlayback'
import { LeaveAction } from './LeaveAction'
import { MemberAvatar } from './MemberAvatar'
import { TechniqueForm } from './TechniqueBar'
import { cardCount, techniqueLabel } from './techniqueText'
import './CombatArena.css'

type Combat = NonNullable<Party['combat']>
type Cards = ReadonlyMap<string, Card>
type Option = Combat['abilities'][number] | Combat['effects'][number]
type Selection = Parameters<
  Parameters<typeof ProjectedAction>[0]['onSubmit']
>[0]

const cycleHint: Hint = {
  name: 'Ciclo',
  whatIs:
    'Um ciclo é uma volta completa da ordem de ataque: cada participante de pé age uma vez.',
  howItWorks:
    'Quando todos agiram, começa o ciclo seguinte, na mesma ordem. Se o último ciclo terminar sem vencedor, o combate acaba em derrota.',
  example:
    'Com você e dois inimigos, o ciclo 1 termina depois dos três turnos, e o ciclo 2 começa com quem é mais rápido.',
}

/** Motivo da fuga indisponível (REQ-346); um motivo desconhecido não mostra o código. */
function escapeUnavailableText(reason: string): string {
  switch (reason) {
    case 'escapeForbidden':
      return 'Fuga indisponível: não é possível fugir deste combate agora.'
    case 'notEnoughVigor':
      return 'Fuga indisponível: Vigor insuficiente.'
    default:
      return 'Fuga indisponível.'
  }
}

/** Linha do tempo da ordem de ataque (REQ-339): percorrida por arrasto e teclado. */
function OrderTimeline({
  view,
  name,
  hostId,
}: {
  view: ArenaView
  name: (id: string) => string
  hostId: string | undefined
}) {
  const list = useRef<HTMLOListElement>(null)
  const grabbed = useRef<number | null>(null)
  useEffect(() => {
    const self = list.current
    const current = self?.querySelector<HTMLElement>('[aria-current]')
    if (!self || !current) return
    self.scrollLeft =
      current.offsetLeft - (self.clientWidth - current.offsetWidth) / 2
  }, [view.actorId])
  const release = () => {
    grabbed.current = null
  }
  return (
    <ol
      ref={list}
      className="combat-order"
      aria-label="Ordem de combate"
      tabIndex={0}
      onPointerDown={(event: PointerEvent<HTMLOListElement>) => {
        // No toque, a rolagem é a do navegador.
        if (event.pointerType === 'mouse' && event.button === 0)
          grabbed.current = event.clientX + event.currentTarget.scrollLeft
      }}
      onPointerMove={(event) => {
        if (grabbed.current !== null)
          event.currentTarget.scrollLeft = grabbed.current - event.clientX
      }}
      onPointerUp={release}
      onPointerLeave={release}
    >
      {view.order.map((id, index) => (
        <li
          key={id}
          aria-current={id === view.actorId ? 'step' : undefined}
          data-my-turn={(id === view.actorId && id === hostId) || undefined}
          data-side={
            view.allies.some((ally) => ally.id === id) ? 'ally' : 'enemy'
          }
        >
          <span className="combat-order__name">{name(id)}</span>
          <span className="combat-order__number" aria-hidden="true">
            {index + 1}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Desenho da vida recebida; o número ao lado é o texto lido. */
function HealthBar({
  health,
  maxHealth,
}: {
  health: number
  maxHealth: number
}) {
  return (
    <span className="combat-health" aria-hidden="true">
      <span
        style={{ inlineSize: `${maxHealth && (100 * health) / maxHealth}%` }}
      />
    </span>
  )
}

/** Participante em círculo (REQ-339); com `menu`, abre o que se pode fazer nele (REQ-340). */
function Fighter({
  id,
  side,
  name,
  avatar,
  health,
  maxHealth,
  note,
  down,
  acting,
  mine = false,
  targeted = false,
  frame,
  menu,
  menuKey,
}: {
  id: string
  side: 'ally' | 'enemy'
  name: string
  avatar?: ReactNode
  health: number
  maxHealth: number
  note?: string | undefined
  down: boolean
  acting: boolean
  /** É o personagem do jogador (REQ-339). */
  mine?: boolean
  /** Alvo do Reforço em escolha (REQ-361): fica marcado e sem menu. */
  targeted?: boolean
  frame: CombatFrame | undefined
  menu: ReactNode
  /** O menu aberto vale para este estado do combate: outro o fecha. */
  menuKey: unknown
}) {
  const button = useRef<HTMLButtonElement>(null)
  const [openFor, setOpenFor] = useState<unknown>()
  if (targeted && openFor !== undefined) setOpenFor(undefined)
  const canOpen = Boolean(menu) && !targeted
  const open = canOpen && openFor !== undefined && openFor === menuKey
  const hit = frame?.hits?.find((entry) => entry.id === id)
  const bubble = frame?.bubble?.id === id ? frame.bubble.text : undefined
  return (
    <li
      className="fighter"
      data-side={side}
      data-fighter={id}
      data-down={down || undefined}
      data-striking={frame?.strike?.from === id || undefined}
      data-hit={(hit && !hit.missed && !hit.healed) || undefined}
      aria-current={acting ? 'true' : undefined}
      data-my-turn={(acting && mine) || undefined}
      data-boost-target={targeted || undefined}
    >
      <button
        ref={button}
        type="button"
        className="fighter__button"
        aria-haspopup={canOpen ? 'dialog' : undefined}
        aria-expanded={canOpen ? open : undefined}
        aria-disabled={!canOpen || undefined}
        onClick={() => {
          if (canOpen) setOpenFor(open ? undefined : menuKey)
        }}
      >
        <span
          key={frame?.strike?.from === id ? frame.strike.n : undefined}
          className="fighter__orb"
        >
          {avatar ?? <span className="fighter__orb-name">{name}</span>}
        </span>
        <span className="fighter__info">
          {avatar && <span className="fighter__name">{name}</span>}{' '}
          <span className="fighter__health">
            PV {health}/{maxHealth}
          </span>
          <HealthBar health={health} maxHealth={maxHealth} />
          {note && <span className="fighter__note"> {note}</span>}
        </span>
      </button>
      {bubble !== undefined && (
        <span className="fighter__bubble" aria-hidden="true">
          {bubble}
        </span>
      )}
      {hit && (
        <span
          key={hit.n}
          className="fighter__hit"
          data-missed={hit.missed || undefined}
          data-healed={hit.healed || undefined}
          aria-hidden="true"
        >
          {hit.text}
        </span>
      )}
      <Popover
        open={open}
        anchor={button}
        title={name}
        className="combat-menu game-menu"
        onClose={() => setOpenFor(undefined)}
        restoreFocusOnOutsidePress
      >
        {menu}
      </Popover>
    </li>
  )
}

/** Uma habilidade ou efeito do menu: botão direto ou, com escolhas, o formulário. */
function MenuOption({
  label,
  option,
  targetId,
  host,
  cards,
  pending,
  onSubmit,
}: {
  label: string
  option: Option
  /** Sem alvo individual (área ou sem alvo), nada é enviado como alvo. */
  targetId: string | undefined
  host: PartyMember
  cards: Cards
  pending: boolean
  onSubmit: (selection: Selection) => void
}) {
  const choices =
    ('amplify' in option && option.amplify !== null) ||
    option.paymentCosts.some(({ type }) => type !== 'automatic')
  const target = targetId === undefined ? [] : [targetId]
  if (choices)
    return (
      <ProjectedAction
        option={{ ...option, targetIds: target }}
        label={label}
        button="Confirmar"
        host={host}
        cards={cards}
        pending={pending}
        hideTarget
        onSubmit={onSubmit}
      />
    )
  const costs = [
    `Vigor: ${option.vigorCost}`,
    ...option.paymentCosts.map(({ text }) => text),
  ]
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => onSubmit(targetId === undefined ? {} : { targetId })}
    >
      {label}
      <small> {costs.join(' · ')}</small>
    </button>
  )
}

/** Opção que não pode ser usada agora; o motivo chega pronto (REQ-344). */
function BlockedOption({
  label,
  reason,
  className,
}: {
  label: string
  reason: string
  className?: string
}) {
  return (
    <Tooltip text={reason}>
      {(trigger) => (
        // `aria-disabled`, e não `disabled`: o motivo é lido pelo teclado.
        <button
          {...trigger}
          type="button"
          className={className}
          aria-disabled="true"
        >
          {label}
        </button>
      )}
    </Tooltip>
  )
}

function usePlayback(playback: CombatPlayback | null, onFinish: () => void) {
  const [step, setStep] = useState({ playback, index: 0 })
  if (step.playback !== playback) setStep({ playback, index: 0 })
  const index = step.playback === playback ? step.index : 0
  const frame = playback?.frames[index]
  useEffect(() => {
    if (!playback || !frame) return
    const timer = window.setTimeout(() => {
      if (index + 1 === playback.frames.length) onFinish()
      else setStep({ playback, index: index + 1 })
    }, frame.ms)
    return () => window.clearTimeout(timer)
  }, [playback, frame, index, onFinish])
  return { frame, index }
}

/**
 * Arena do combate (REQ-339 a REQ-341): a carta à esquerda e os participantes à
 * direita. Com `playback`, mostra as transições recebidas, uma por vez, e não
 * aceita ação até acabar ou o jogador pular.
 */
export function CombatArena({
  partyId,
  view: settled,
  combat,
  host,
  members,
  classes,
  cards,
  names,
  pending,
  catalogPending,
  playback,
  onFinishPlayback,
  onAction,
  boost,
  onBoost,
}: {
  partyId: string
  /** O estado recebido; durante a apresentação, vale o do quadro. */
  view: ArenaView
  /** `null` quando o combate acabou e só falta a apresentação. */
  combat: Combat | null
  host: PartyMember | undefined
  members: Party['members']
  classes: readonly ClassDefinition[]
  cards: Cards
  names: ReadonlyMap<string, string>
  pending: boolean
  catalogPending: boolean
  playback: CombatPlayback | null
  onFinishPlayback: () => void
  onAction: (action: PartyAction) => void
  /** Escolha do Reforço em andamento; as cartas são marcadas na mão (REQ-361). */
  boost: BoostChoice | null
  onBoost: (targetId: string) => void
}) {
  const title = useId()
  const section = useRef<HTMLElement>(null)
  const { frame, index } = usePlayback(playback, onFinishPlayback)
  const view = frame?.view ?? settled
  const known = playback?.names ?? names
  const name = (id: string) => known.get(id) ?? id

  // O golpe vai de um círculo ao outro: a distância é a da tela.
  const strike = frame?.strike
  useLayoutEffect(() => {
    if (!strike) return
    const orbs = new Map(
      [...section.current!.querySelectorAll<HTMLElement>('.fighter')].map(
        (el) => [el.dataset.fighter, el] as const,
      ),
    )
    const from = orbs.get(strike.from)
    const to = orbs.get(strike.to)
    if (!from || !to) return
    const a = from.querySelector('.fighter__orb')!.getBoundingClientRect()
    const b = to.querySelector('.fighter__orb')!.getBoundingClientRect()
    from.style.setProperty('--strike-x', `${(b.x - a.x) * 0.7}px`)
    from.style.setProperty('--strike-y', `${(b.y - a.y) * 0.7}px`)
  }, [strike])

  // Cancelada a escolha do Reforço, o foco volta ao inimigo (REQ-361).
  const boostTargetId = boost?.targetId
  const boosted = useRef(boostTargetId)
  const presenting = frame !== undefined
  useEffect(() => {
    const previous = boosted.current
    boosted.current = boostTargetId
    if (previous === undefined || boostTargetId !== undefined || presenting)
      return
    for (const el of section.current!.querySelectorAll<HTMLElement>('.fighter'))
      if (el.dataset.fighter === previous)
        el.querySelector('button')?.focus({ preventScroll: true })
  }, [boostTargetId, presenting])

  const turn = combat?.turn
  const myTurn =
    !frame && host !== undefined && combat !== null && host.id === turn?.actorId
  const actions = myTurn ? host.player.availableActions : []
  const offer = (type: Exclude<CombatAction['type'], 'useClassTechnique'>) =>
    actions.includes(type)
  const ids = combat && { combatId: combat.id, turnId: combat.turn.id }

  /* T-386: a escolha das cartas vale para o combate em que abriu, como a do
     Reforço: depois do uso chega outro estado, e ela fecha. */
  const [techniqueFor, setTechniqueFor] = useState<{
    combat: Combat
    playerClass: string
  }>()
  const techniques = myTurn ? host.player.classTechniques : []
  const technique = techniques.find(
    ({ playerClass }) =>
      techniqueFor?.combat === combat &&
      techniqueFor?.playerClass === playerClass,
  )
  const closeTechnique = () => setTechniqueFor(undefined)

  /** Menu de um participante: `null` sem nada a oferecer (REQ-340). */
  function menuFor(id: string, enemy: boolean): ReactNode {
    if (!myTurn || !combat || !ids || !host) return null
    const self = id === host.id
    const accepts = (targetIds: readonly string[]) =>
      targetIds.includes(id) || (self && targetIds.length === 0)
    const options: ReactNode[] = []
    if (self)
      for (const entry of techniques) {
        if (!entry.available) continue
        const { playerClass, discardCount, vigorCost } = entry
        options.push(
          <button
            key={`technique:${playerClass}`}
            type="button"
            disabled={pending}
            aria-haspopup="dialog"
            onClick={() => setTechniqueFor({ combat, playerClass })}
          >
            Usar {techniqueLabel(entry, techniques, classes)}
            <small>
              {' '}
              {cardCount(discardCount)} · {vigorCost} de Vigor
            </small>
          </button>,
        )
      }
    if (offer('useAbility'))
      for (const option of combat.abilities) {
        const ability = equippedAbility(option, host, cards)
        const area =
          ability && 'target' in ability && ability.target === 'allOpponents'
        if (area ? !enemy : !accepts(option.targetIds)) continue
        const cardId = abilityCardId(option, host)
        const from = cardId ? ` de ${nameOf(cards, cardId, cardId)}` : ''
        // REQ-372: o total de cargas é o recebido, e não o da carta.
        const state = combat.abilityStates.find(
          (entry) =>
            entry.actorId === host.id &&
            entry.abilityId === option.abilityId &&
            (option.mountAbility
              ? entry.mountAbility
              : entry.equipmentSlot === option.equipmentSlot),
        )
        const charges =
          state && state.chargesRequired !== null
            ? ` · cargas ${state.charges ?? 0}/${state.chargesRequired}`
            : ''
        options.push(
          <MenuOption
            key={JSON.stringify([ids, option])}
            label={`Usar ${ability?.name ?? option.abilityId}${from}${charges}`}
            option={option}
            targetId={area || !option.targetIds.length ? undefined : id}
            host={host}
            cards={cards}
            pending={
              pending || (catalogPending && !!cardId && !cards.has(cardId))
            }
            onSubmit={(selection) =>
              onAction({
                type: 'useAbility',
                ...ids,
                abilityId: option.abilityId,
                ...abilitySource(option),
                ...selection,
              })
            }
          />,
        )
      }
    if (offer('activateCombatEffect'))
      for (const option of combat.effects) {
        if (!accepts(option.targetIds)) continue
        options.push(
          <MenuOption
            key={JSON.stringify([ids, option])}
            label={`Usar efeito de ${effectSourceName(option.origin, cards, classes)}: ${option.text}`}
            option={option}
            targetId={option.targetIds.length ? id : undefined}
            host={host}
            cards={cards}
            pending={pending}
            onSubmit={({ targetId, payment }) =>
              onAction({
                type: 'activateCombatEffect',
                ...ids,
                effectId: option.effectId,
                ...(targetId !== undefined && { targetId }),
                ...(payment && { payment }),
              })
            }
          />,
        )
      }
    // REQ-344: o que está bloqueado, para este inimigo ou para todos.
    const blocked = enemy
      ? combat.unavailableOptions.filter(
          ({ targetId }) => targetId === null || targetId === id,
        )
      : []
    const blockedAttack = blocked.find(({ type }) => type === 'attack')
    for (const option of blocked) {
      if (option.type === 'attack') continue
      let label: string
      if (option.type === 'effect') {
        label = `Usar efeito de ${effectSourceName(option.origin, cards, classes)}: ${option.text}`
      } else {
        const ability = equippedAbility(option, host, cards)
        const cardId = abilityCardId(option, host)
        const from = cardId ? ` de ${nameOf(cards, cardId, cardId)}` : ''
        label = `Usar ${ability?.name ?? option.abilityId}${from}`
      }
      options.push(
        <BlockedOption
          key={JSON.stringify([ids, option])}
          label={label}
          reason={option.reasonText}
        />,
      )
    }
    if (!enemy && options.length === 0) return null
    if (enemy && !blockedAttack) {
      const attackable =
        offer('combatAttack') && combat.attackTargetIds.includes(id)
      // REQ-361: "Atacar" ataca direto; o Reforço é uma opção à parte.
      options.unshift(
        <button
          key="attack"
          type="button"
          className="combat-menu__attack"
          disabled={pending || !attackable}
          onClick={() =>
            onAction({ type: 'combatAttack', ...ids, targetId: id })
          }
        >
          Atacar
        </button>,
      )
      // T-412: o alvo que não aceita Reforço não diz por quê.
      if (
        attackable &&
        combat.boostableCards.length > 0 &&
        (combat.boostTargetIds ?? combat.attackTargetIds).includes(id)
      )
        options.splice(
          1,
          0,
          <button
            key="boost"
            type="button"
            disabled={pending}
            onClick={() => onBoost(id)}
          >
            Reforçar ataque
          </button>,
        )
    }
    return (
      <div className="combat-menu__options">
        {blockedAttack && (
          <BlockedOption
            label="Atacar"
            reason={blockedAttack.reasonText}
            className="combat-menu__attack"
          />
        )}
        {options}
      </div>
    )
  }

  const escape = combat?.escape
  const revealed: ArenaView['enemies'][number]['revealedInfo'][] = []
  for (const enemy of view.enemies)
    revealed[enemy.blockIndex] = enemy.revealedInfo
  return (
    <section
      ref={section}
      tabIndex={-1}
      className="campaign-panel campaign-encounter combat-stage"
      aria-labelledby={title}
    >
      <div className="campaign-reveal">
        {/* REQ-253: in-game, sem desfechos até o backend decidir. */}
        <RevealedEnemyInfoContext value={revealed}>
          <DetailEventCard card={view.card} />
        </RevealedEnemyInfoContext>
      </div>
      <div className="combat-arena">
        <h2 id={title} className="combat-arena__title">
          {view.finalBoss && 'Chefe final · '}
          {view.card.title}
        </h2>
        <OrderTimeline view={view} name={name} hostId={host?.id} />
        <div className="combat-sides" role="group" aria-label="Participantes">
          <ul aria-label="Aliados">
            {view.allies.map(({ id, health, maxHealth, condition }) => {
              const member = members.find((entry) => entry.id === id)
              const initial = (
                <span className="fighter__initial" aria-hidden="true">
                  {name(id).charAt(0).toUpperCase()}
                </span>
              )
              return (
                <Fighter
                  key={id}
                  id={id}
                  side="ally"
                  name={name(id)}
                  avatar={
                    member ? (
                      <MemberAvatar member={member} fallback={initial} />
                    ) : (
                      initial
                    )
                  }
                  health={health}
                  maxHealth={maxHealth}
                  note={
                    condition === 'standing'
                      ? undefined
                      : conditionLabel[condition]
                  }
                  down={condition !== 'standing'}
                  acting={id === view.actorId}
                  mine={id === host?.id}
                  frame={frame}
                  menu={menuFor(id, false)}
                  menuKey={combat}
                />
              )
            })}
          </ul>
          <ul aria-label="Inimigos">
            {view.enemies.map(
              ({ id, health, maxHealth, announcement, afflictions }) => (
                <Fighter
                  key={id}
                  id={id}
                  side="enemy"
                  name={name(id)}
                  health={health}
                  maxHealth={maxHealth}
                  note={[
                    ...afflictions,
                    ...(announcement
                      ? [
                          `Anunciou ${name(announcement.abilityId)} em ${announcement.targetIds.map(name).join(', ')}`,
                        ]
                      : []),
                  ].join(' · ')}
                  down={health === 0}
                  acting={id === view.actorId}
                  targeted={!frame && id === boostTargetId}
                  frame={frame}
                  menu={health > 0 ? menuFor(id, true) : null}
                  menuKey={combat}
                />
              ),
            )}
          </ul>
        </div>
        <footer className="combat-arena__footer">
          {boost && combat && ids && !frame ? (
            <BoostStrip
              partyId={partyId}
              combat={combat}
              choice={boost}
              pending={pending}
              onAttack={(boostCopyIds) =>
                onAction({
                  type: 'combatAttack',
                  ...ids,
                  targetId: boost.targetId,
                  boostCopyIds,
                })
              }
            />
          ) : (
            <div>
              <p className="combat-arena__cycle">
                <HintTerm hint={cycleHint} /> {view.cycle}
                {view.maxCycles !== null && `/${view.maxCycles}`}
              </p>
              {!frame && escape?.unavailableReason && (
                <p>{escapeUnavailableText(escape.unavailableReason)}</p>
              )}
            </div>
          )}
          <div className="combat-arena__actions">
            {frame && (
              <button
                type="button"
                onClick={() => {
                  // O botão some: o foco fica na arena, e não no corpo da página.
                  section.current?.focus({ preventScroll: true })
                  onFinishPlayback()
                }}
              >
                Pular
              </button>
            )}
            {ids && escape && offer('escapeCombat') && (
              <LeaveAction
                kind="escapeCombat"
                escape={escape}
                pending={pending}
                onConfirm={() => onAction({ type: 'escapeCombat', ...ids })}
              />
            )}
            {ids && offer('endCombatTurn') && (
              <button
                type="button"
                className="campaign-primary"
                disabled={pending}
                onClick={() => onAction({ type: 'endCombatTurn', ...ids })}
              >
                Encerrar turno
              </button>
            )}
          </div>
        </footer>
        {frame?.overlay !== undefined && (
          <div key={index} className="cycle-overlay" aria-hidden="true">
            <p>{frame.overlay}</p>
          </div>
        )}
        <Modal
          open={technique !== undefined}
          title={technique?.name ?? ''}
          size="narrow"
          onClose={closeTechnique}
        >
          {technique && host && ids && (
            <TechniqueForm
              technique={technique}
              member={host}
              cards={cards}
              pending={pending}
              onUse={(choice) =>
                onAction({ type: 'useClassTechnique', ...ids, ...choice })
              }
              onCancel={closeTechnique}
            />
          )}
        </Modal>
        {/* REQ-341: cada passo anunciado uma vez. */}
        <p className="combat-arena__announcer" aria-live="polite">
          {frame?.text}
        </p>
      </div>
    </section>
  )
}
