import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import type {
  AbilityAmplifyOption,
  AbilityAmplifyRequest,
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
import { abilitySource, conditionLabel, equippedAbility } from './combatOptions'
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

export function ProjectedAction({
  option,
  label,
  button,
  host,
  cards,
  pending,
  name,
  hideTarget = false,
  onSubmit,
  children,
}: {
  /** O alvo já foi escolhido por quem abriu (REQ-340). */
  hideTarget?: boolean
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
      {!hideTarget && targetIds.length > 0 && (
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

/** REQ-305 e REQ-342: resultado do combate do host, no palco até "Voltar ao mapa". */
export function CombatOutcome({
  onViewCompletion,
  onLeave,
  children,
  ...report
}: Omit<ComponentProps<typeof CombatReport>, 'result' | 'updates'> & {
  result: Result
  /** Chefe final vencido: leva ao resumo da dimensão (REQ-94). */
  onViewCompletion?: () => void
  onLeave: () => void
  children?: ReactNode
}) {
  const panel = useRef<HTMLElement>(null)
  // O foco vem da arena, que saiu da tela.
  useEffect(() => panel.current?.focus({ preventScroll: true }), [])
  return (
    <section
      ref={panel}
      tabIndex={-1}
      className="combat-outcome campaign-panel"
      aria-label="Resultado do combate"
    >
      <div className="combat-outcome__body">
        <CombatReport {...report} updates={undefined} />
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
