import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import type {
  AbilityAmplifyOption,
  AbilityAmplifyRequest,
  AbilitySource,
  CombatAction,
} from '../../api/combat'
import type { Card } from '../../api/catalog'
import type {
  Party,
  PartyAction,
  PartyActionResponse,
  PartyMember,
} from '../../api/parties'
import type { EventPayment } from '../../api/randomEvents'
import { nameOf } from './cardNames'
import {
  combatResolutionLabel,
  combatUpdateText,
  participantNames,
} from './combatUpdateText'
import { ResourceIcon } from '../../ui/ResourceIcon'
import { DetailEventCard } from '../../ui/cards/DetailEventCard'

type Combat = NonNullable<Party['combat']>
type Option = Combat['abilities'][number] | Combat['effects'][number]
type Update = NonNullable<PartyActionResponse['combatUpdates']>[number]
type Result = NonNullable<Party['lastCombatResult']>
type Cards = ReadonlyMap<string, Card>

function ProjectedAction({
  option,
  label,
  button,
  host,
  cards,
  pending,
  name,
  onSubmit,
  children,
}: {
  option: Pick<Option, 'paymentCosts'> &
    Partial<Pick<Option, 'targetIds' | 'vigorCost'>> & {
      amplify?: AbilityAmplifyOption | null
    }
  label: string
  button: string
  host: PartyMember
  cards: Cards
  pending: boolean
  name?: (id: string) => string
  onSubmit: (selection: {
    targetId?: string
    payment?: EventPayment
    amplify?: AbilityAmplifyRequest
  }) => void
  children?: ReactNode
}) {
  const [target, setTarget] = useState('')
  const [choices, setChoices] = useState<Map<number, Map<string, number>>>(
    () => new Map(),
  )
  const { targetIds = [], vigorCost, amplify } = option
  const [units, setUnits] = useState(0)
  const [extra, setExtra] = useState(new Map<string, number>())
  function copyLabel(id: string) {
    const cardId = host.player.handCopies.find(
      ({ copyId }) => copyId === id,
    )?.cardId
    return cardId ? `${nameOf(cards, cardId, cardId)} (${id})` : id
  }
  const targetId =
    targetIds.length === 1
      ? targetIds[0]
      : targetIds.find((id) => id === target)
  const handCards = new Set<string>()
  const equipmentSlots = new Set<
    NonNullable<EventPayment['equipmentSlots']>[number]
  >()
  const resources = new Map<string, number>()
  let valid = !targetIds.length || targetId !== undefined

  function select(index: number, id: string, quantity: number) {
    setChoices((current) =>
      new Map(current).set(
        index,
        new Map(current.get(index)).set(id, quantity),
      ),
    )
  }

  const costs: ReactNode[] = []
  for (const cost of option.paymentCosts) {
    const { costIndex, text } = cost
    if (cost.type === 'automatic') {
      costs.push(<p key={costIndex}>{text}</p>)
      continue
    }

    const candidates =
      cost.type === 'resources'
        ? cost.eligibleResources.map(({ cardId, maxCopies }) => ({
            id: cardId,
            label: nameOf(cards, cardId, cardId),
            max: maxCopies,
          }))
        : cost.type === 'handCards'
          ? cost.eligibleCopyIds.map((id) => ({
              id,
              label: copyLabel(id),
              max: 1,
            }))
          : cost.eligibleSlots.map((id) => {
              const cardId = host.player.equipment[id]
              return {
                id,
                label: cardId ? `${nameOf(cards, cardId, cardId)} (${id})` : id,
                max: 1,
              }
            })

    let total = 0
    for (const { id, max } of candidates) {
      const quantity = choices.get(costIndex)?.get(id) ?? 0
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > max)
        valid = false
      if (quantity <= 0) continue
      total += quantity
      if (cost.type === 'handCards') {
        if (handCards.has(id)) valid = false
        handCards.add(id)
      } else if (cost.type === 'resources') {
        resources.set(id, (resources.get(id) ?? 0) + quantity)
      }
    }
    if (cost.type === 'equipmentSlots') {
      for (const slot of cost.eligibleSlots) {
        if (choices.get(costIndex)?.get(slot) !== 1) continue
        if (equipmentSlots.has(slot)) valid = false
        equipmentSlots.add(slot)
      }
    }
    if (total !== cost.count) valid = false

    costs.push(
      <fieldset key={costIndex}>
        <legend>
          {text} ({cost.count})
        </legend>
        {candidates.map(({ id, label, max }) => (
          <label key={id}>
            {label}{' '}
            {cost.type === 'resources' ? (
              <input
                type="number"
                min={0}
                max={max}
                step={1}
                value={choices.get(costIndex)?.get(id) ?? 0}
                onChange={(event) =>
                  select(costIndex, id, Number(event.target.value))
                }
              />
            ) : (
              <input
                type="checkbox"
                checked={choices.get(costIndex)?.get(id) === 1}
                onChange={(event) =>
                  select(costIndex, id, Number(event.target.checked))
                }
              />
            )}
          </label>
        ))}
      </fieldset>,
    )
  }

  const extraCards: string[] = []
  const extraCosts =
    units > 0 &&
    amplify?.unitPaymentCosts.map((cost) => {
      const { costIndex, text } = cost
      if (cost.type !== 'handCards') return <p key={costIndex}>{text}</p>
      const required = cost.count * units
      const selected = cost.eligibleCopyIds.filter(
        (id) => !handCards.has(id) && extra.get(id) === costIndex,
      )
      extraCards.push(...selected)
      if (selected.length !== required) valid = false
      return (
        <fieldset key={costIndex}>
          <legend>
            {text} ({required})
          </legend>
          {cost.eligibleCopyIds.map((id) => (
            <label key={id}>
              {copyLabel(id)}{' '}
              <input
                type="checkbox"
                checked={selected.includes(id)}
                disabled={
                  handCards.has(id) ||
                  (extra.has(id) && extra.get(id) !== costIndex)
                }
                onChange={(event) => {
                  const next = new Map(extra)
                  if (event.target.checked) next.set(id, costIndex)
                  else next.delete(id)
                  setExtra(next)
                }}
              />
            </label>
          ))}
        </fieldset>
      )
    })

  function submit() {
    const payment: EventPayment = {
      ...(handCards.size > 0 && { handCards: [...handCards] }),
      ...(equipmentSlots.size > 0 && { equipmentSlots: [...equipmentSlots] }),
      ...(resources.size > 0 && {
        resources: [...resources].map(([cardId, copies]) => ({
          cardId,
          copies,
        })),
      }),
    }
    onSubmit({
      ...(targetId !== undefined && { targetId }),
      ...(Object.keys(payment).length > 0 && { payment }),
      ...(units > 0 && {
        amplify: {
          units,
          ...(extraCards.length > 0 && { payment: { handCards: extraCards } }),
        },
      }),
    })
  }

  return (
    <fieldset disabled={pending}>
      <legend>{label}</legend>
      {vigorCost !== undefined && (
        <p>
          <ResourceIcon resource="vigor" inline /> Vigor: {vigorCost}
        </p>
      )}
      {targetIds.length > 0 && (
        <label>
          Alvo{' '}
          <select
            value={targetId ?? ''}
            onChange={(event) => setTarget(event.target.value)}
          >
            {!targetId && <option value="">Escolha um alvo</option>}
            {targetIds.map((id) => (
              <option key={id} value={id}>
                {name?.(id) ?? id}
              </option>
            ))}
          </select>
        </label>
      )}
      {costs}
      {amplify && (
        <>
          <p>{amplify.text}</p>
          <label>
            Unidades de Amplificar{' '}
            <select
              disabled={!amplify.payableUnits}
              value={units}
              onChange={(event) => {
                setUnits(Number(event.target.value))
                setExtra(new Map())
              }}
            >
              {Array.from({ length: amplify.payableUnits + 1 }, (_, i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </label>
          <p>Máximo: {amplify.maxUnits}</p>
          {extraCosts}
        </>
      )}
      <button type="button" disabled={!valid} onClick={submit}>
        {button}
      </button>
      {children}
    </fieldset>
  )
}

/** Carta da habilidade: a do slot de equipamento ou a da montaria (FEAT-18). */
type AbilityOrigin =
  Combat['abilities'][number] | Extract<Update, { type: 'combatAbilityUsed' }>
function abilityCardId(
  option: AbilityOrigin,
  host: PartyMember,
): string | null | undefined {
  return option.mountAbility
    ? host.player.mount?.cardId
    : option.equipmentSlot && host.player.equipment[option.equipmentSlot]
}

/** Origem enviada com a habilidade: `equipmentSlot` ou `mountAbility`. */
function abilitySource(option: Combat['abilities'][number]): AbilitySource {
  return option.mountAbility
    ? { mountAbility: true }
    : { equipmentSlot: option.equipmentSlot }
}

function equippedAbility(
  option: AbilityOrigin,
  host: PartyMember,
  cards: Cards,
) {
  const card = cards.get(abilityCardId(option, host) ?? '')
  if (card && 'abilities' in card) {
    return card.abilities.find(
      (ability) => 'id' in ability && ability.id === option.abilityId,
    )
  }
}

type Controls = {
  host: PartyMember
  cards: Cards
  pending: boolean
  onAction: (action: PartyAction) => void
}

export function TriggeredEffectPanel({
  choice,
  host,
  cards,
  pending,
  onAction,
}: Controls & { choice: NonNullable<Party['triggeredEffectChoice']> }) {
  const title = useId()
  if (
    host.id !== choice.memberId ||
    !host.player.availableActions.includes('resolveTriggeredEffect')
  )
    return null

  return (
    <section aria-labelledby={title}>
      <h2 id={title}>Efeitos disparados</h2>
      {choice.effects.map((effect) => {
        const { choiceId } = choice
        const { effectId, text } = effect
        const key = JSON.stringify([choiceId, effectId])
        const intent = {
          type: 'resolveTriggeredEffect',
          choiceId,
          effectId,
        } as const
        const decision = effect.mode === 'automatic' ? 'resolve' : 'decline'
        const decide = (
          <button
            type="button"
            disabled={pending}
            onClick={() => onAction({ ...intent, decision })}
          >
            {decision === 'resolve' ? 'Resolver' : 'Recusar'}
          </button>
        )
        if (effect.mode === 'optional' && effect.canPay) {
          return (
            <ProjectedAction
              key={key}
              option={effect}
              label={text}
              button="Pagar"
              host={host}
              cards={cards}
              pending={pending}
              onSubmit={({ payment }) =>
                onAction({
                  ...intent,
                  decision: 'pay',
                  ...(payment && { payment }),
                })
              }
            >
              {decide}
            </ProjectedAction>
          )
        }
        return (
          <fieldset key={key}>
            <legend>{text}</legend>
            {decide}
          </fieldset>
        )
      })}
    </section>
  )
}

export function PrepareAbilities({ host, cards, pending, onAction }: Controls) {
  if (!host.player.availableActions.includes('prepare')) return null
  return host.player.usableAbilities?.map((option) => (
    <AbilityControl
      key={JSON.stringify(option)}
      option={option}
      button="Usar habilidade"
      host={host}
      cards={cards}
      pending={pending}
      onAction={onAction}
    />
  ))
}

/** Uma habilidade fora de combate: o mesmo controle do painel e do mini menu (REQ-296). */
export function AbilityControl({
  option,
  button,
  host,
  cards,
  pending,
  onAction,
}: Controls & {
  option: NonNullable<PartyMember['player']['usableAbilities']>[number]
  /** Texto do botão; sem ele, "Usar {nome}" do mini menu (REQ-296). */
  button?: string
}) {
  const name = equippedAbility(option, host, cards)?.name ?? option.abilityId
  return (
    <ProjectedAction
      option={option}
      label={`Preparar habilidade · ${name}`}
      button={button ?? `Usar ${name}`}
      host={host}
      cards={cards}
      pending={pending}
      name={() => host.characterName}
      onSubmit={({ payment, amplify }) =>
        onAction({
          type: 'prepare',
          operation: 'useAbility',
          ...abilitySource(option),
          abilityId: option.abilityId,
          ...(payment && { payment }),
          ...(amplify && { amplify }),
        })
      }
    />
  )
}

const conditionLabel = {
  standing: 'De pé',
  knockedOut: 'Caído',
  escaped: 'Fugiu',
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
        style={{
          inlineSize: `${maxHealth && (100 * health) / maxHealth}%`,
        }}
      />
    </span>
  )
}

export function CombatPanel({
  combat,
  host,
  cards,
  pending,
  onAction,
  names,
  catalogPending,
  status,
}: Omit<Controls, 'host'> & {
  combat: Combat
  host?: PartyMember
  names: ReadonlyMap<string, string>
  catalogPending: boolean
  status?: ReactNode
}) {
  const title = useId()
  const name = (id: string) => names.get(id) ?? id
  const ids = { combatId: combat.id, turnId: combat.turn.id }
  const actions =
    host?.id === combat.turn.actorId ? host.player.availableActions : []
  const offer = (type: CombatAction['type']) => actions.includes(type)
  const { escape } = combat

  const allies = combat.participants
  return (
    <section
      className="campaign-panel campaign-encounter combat-stage"
      aria-labelledby={title}
    >
      <div className="campaign-reveal">
        {/* REQ-253: in-game, sem desfechos até o backend decidir. */}
        <DetailEventCard card={combat.card} />
      </div>
      <div className="combat-stage__column">
        <header className="campaign-encounter-header">
          <h2 id={title}>
            {combat.finalBoss && 'Chefe final · '}
            {combat.card.title}
          </h2>
          <p>
            Ciclo {combat.cycle}/{combat.maxCycles}
          </p>
          <p>
            Turno de {name(combat.turn.actorId)} ·{' '}
            {combat.turn.phase === 'prepare' ? 'Preparar' : 'Atacar'} · Ataques
            restantes: {combat.turn.attacksRemaining}
          </p>
        </header>
        <ol className="campaign-combat-order" aria-label="Ordem de combate">
          {combat.order.map((id) => (
            <li
              key={id}
              aria-current={id === combat.turn.actorId ? 'step' : undefined}
            >
              {name(id)}
            </li>
          ))}
        </ol>
        <div className="combat-sides" role="group" aria-label="Participantes">
          <ul className="campaign-participants" aria-label="Aliados">
            {allies ? (
              allies.map(({ memberId, health, maxHealth, condition }) => (
                <li
                  key={memberId}
                  data-side="ally"
                  aria-current={
                    memberId === combat.turn.actorId ? 'true' : undefined
                  }
                >
                  {name(memberId)} · <ResourceIcon resource="health" inline />{' '}
                  PV {health}/{maxHealth} · {conditionLabel[condition]}
                  <HealthBar health={health} maxHealth={maxHealth} />
                </li>
              ))
            ) : (
              <li
                data-side="ally"
                aria-current={
                  combat.memberId === combat.turn.actorId ? 'true' : undefined
                }
              >
                {name(combat.memberId)}
                {host?.id === combat.memberId && (
                  <>
                    {' · '}
                    <ResourceIcon resource="health" inline /> PV{' '}
                    {host.player.health}/{host.player.maxHealth}
                    {' · '}
                    <ResourceIcon resource="vigor" inline /> Vigor{' '}
                    {host.player.vigor}
                    <HealthBar
                      health={host.player.health}
                      maxHealth={host.player.maxHealth}
                    />
                  </>
                )}
              </li>
            )}
          </ul>
          <ul className="campaign-participants" aria-label="Inimigos">
            {combat.enemies.map((enemy) => (
              <li
                key={enemy.id}
                data-side="enemy"
                aria-current={
                  enemy.id === combat.turn.actorId ? 'true' : undefined
                }
              >
                {name(enemy.id)} · <ResourceIcon resource="health" inline /> PV{' '}
                {enemy.health}/{enemy.maxHealth}
                {enemy.vigor !== null && (
                  <>
                    {' · '}
                    <ResourceIcon resource="vigor" inline /> Vigor {enemy.vigor}
                  </>
                )}
                {enemy.element && ` · ${enemy.element}`}
                {enemy.phase > 0 && ` · Fase ${enemy.phase}`}
                {enemy.announcement &&
                  ` · Anunciou ${name(enemy.announcement.abilityId)} em ${enemy.announcement.targetIds.map(name).join(', ')}`}
                <HealthBar health={enemy.health} maxHealth={enemy.maxHealth} />
              </li>
            ))}
          </ul>
        </div>
        <div className="campaign-controls">
          {host &&
            offer('activateCombatEffect') &&
            combat.effects.map((option) => (
              <ProjectedAction
                key={JSON.stringify([ids, option])}
                option={option}
                label={option.text}
                button="Ativar efeito"
                host={host}
                cards={cards}
                pending={pending}
                name={name}
                onSubmit={(selection) =>
                  onAction({
                    type: 'activateCombatEffect',
                    ...ids,
                    effectId: option.effectId,
                    ...selection,
                  })
                }
              />
            ))}
          {host &&
            offer('useAbility') &&
            combat.abilities.map((option) => {
              const ability = equippedAbility(option, host, cards)
              const cardId = abilityCardId(option, host)
              const loadingAbility =
                catalogPending && !!cardId && !cards.has(cardId)
              const allOpponents =
                ability &&
                'target' in ability &&
                ability.target === 'allOpponents'
              return (
                <ProjectedAction
                  key={JSON.stringify([ids, option])}
                  option={allOpponents ? { ...option, targetIds: [] } : option}
                  label={ability?.name ?? option.abilityId}
                  button="Usar habilidade"
                  host={host}
                  cards={cards}
                  pending={pending || loadingAbility}
                  name={name}
                  onSubmit={(selection) =>
                    onAction({
                      type: 'useAbility',
                      ...ids,
                      abilityId: option.abilityId,
                      ...abilitySource(option),
                      ...selection,
                    })
                  }
                />
              )
            })}
          {escape.unavailableReason && (
            <p>Fuga indisponível: {escape.unavailableReason}</p>
          )}
          {offer('escapeCombat') && (
            <button
              type="button"
              disabled={pending}
              onClick={() => onAction({ type: 'escapeCombat', ...ids })}
            >
              Fugir · <ResourceIcon resource="vigor" inline />{' '}
              {escape.vigorCost} Vigor ·{' '}
              {escape.automatic ? 'automática' : `limiar ${escape.threshold}`}
            </button>
          )}
          {offer('combatAttack') &&
            combat.attackTargetIds.map((targetId) => (
              <button
                key={targetId}
                type="button"
                disabled={pending}
                onClick={() =>
                  onAction({ type: 'combatAttack', ...ids, targetId })
                }
              >
                Atacar {name(targetId)}
              </button>
            ))}
          {offer('endCombatTurn') && (
            <button
              type="button"
              disabled={pending}
              onClick={() => onAction({ type: 'endCombatTurn', ...ids })}
            >
              Encerrar turno de combate
            </button>
          )}
        </div>
        {status}
      </div>
    </section>
  )
}

const cause = {
  enemiesDefeated: 'inimigos derrotados',
  playerDown: 'jogador derrotado',
  escapeSucceeded: 'fuga bem-sucedida',
  cycleLimit: 'limite de ciclos',
}

export function CombatReport({
  members,
  result,
  updates,
  names,
  cards,
}: {
  result: Result | null | undefined
  members?: Party['members']
  updates: Update[] | undefined
  names: ReadonlyMap<string, string>
  cards: Cards
}) {
  const resultCard = result ? cards.get(result.cardId) : undefined
  const started = updates?.find((update) => update.type === 'combatStarted')
  const displayNames = new Map(
    started && participantNames(started.participants),
  )
  const name = (id: string) => names.get(id) ?? displayNames.get(id) ?? id
  return (
    <div aria-live="polite">
      {(result || (updates && updates.length > 0)) && (
        <section
          className="campaign-panel campaign-outcome"
          aria-label="Relatório de combate"
        >
          {updates && updates.length > 0 && (
            <ol aria-label="Transições de combate">
              {updates.map((update, index) => {
                let abilityName
                if (
                  update.type === 'combatAbilityUsed' &&
                  update.amplifiedUnits > 0
                ) {
                  const actor = members?.find(
                    (member) => member.id === update.actorId,
                  )
                  if (actor)
                    abilityName = equippedAbility(update, actor, cards)?.name
                }
                return (
                  <li key={index}>
                    {combatUpdateText(update, name, abilityName)}
                  </li>
                )
              })}
            </ol>
          )}
          {result && (
            <p>
              {combatResolutionLabel[result.resolution]} · {cause[result.cause]}
              {!result.participants && (
                <>
                  {' · '}
                  <ResourceIcon resource="peak" inline /> Pico{' '}
                  {result.peakDelta > 0 ? '+' : ''}
                  {result.peakDelta}
                  {result.playerDown && ' · jogador caído'}
                </>
              )}
            </p>
          )}
          {/* REQ-253: só o desfecho decidido (nenhum na fuga). */}
          {result && resultCard?.type === 'combatEvent' && (
            <div className="campaign-reveal">
              <DetailEventCard
                card={resultCard}
                combatResolution={result.resolution}
              />
            </div>
          )}
          {result?.participants && (
            <ul aria-label="Desfecho por participante">
              {result.participants.map((participant) => {
                const {
                  memberId,
                  condition,
                  peakDelta,
                  vigorDelta,
                  goldGranted,
                  rewardIds,
                } = participant
                return (
                  <li key={memberId}>
                    {name(memberId)} · {conditionLabel[condition]} ·{' '}
                    <ResourceIcon resource="peak" inline /> Pico{' '}
                    {peakDelta > 0 ? '+' : ''}
                    {peakDelta} · <ResourceIcon resource="vigor" inline /> Vigor{' '}
                    {vigorDelta > 0 ? '+' : ''}
                    {vigorDelta} · <ResourceIcon resource="gold" inline /> Ouro{' '}
                    {goldGranted} · Cartas recebidas: {rewardIds.length}
                    {participant.knockedOut &&
                      condition !== 'knockedOut' &&
                      ' · Sofreu nocaute'}
                    {participant.revived && ' · Foi revivido'}
                    {participant.respawned && ' · Renasceu'}
                    {participant.skipsNextTurn && ' · Perde a próxima vez'}
                  </li>
                )
              })}
            </ul>
          )}
          {result?.finalBoss && result.resolution !== 'victory' && (
            <p>A dimensão não foi concluída. Você pode tentar de novo.</p>
          )}
        </section>
      )}
    </div>
  )
}

/** REQ-305: resultado do combate do host, no palco até "Voltar ao mapa". */
export function CombatOutcome({
  onViewCompletion,
  onLeave,
  children,
  ...report
}: Omit<ComponentProps<typeof CombatReport>, 'result'> & {
  result: Result
  /** Chefe final vencido: leva ao resumo da dimensão (REQ-94). */
  onViewCompletion?: () => void
  onLeave: () => void
  children?: ReactNode
}) {
  return (
    <section className="combat-outcome" aria-label="Resultado do combate">
      <div className="combat-outcome__body">
        <CombatReport {...report} />
        {children}
      </div>
      <div className="combat-outcome__actions">
        {onViewCompletion && (
          <button type="button" onClick={onViewCompletion}>
            Ver conclusão da dimensão
          </button>
        )}
        <button type="button" className="campaign-primary" onClick={onLeave}>
          Voltar ao mapa
        </button>
      </div>
    </section>
  )
}
