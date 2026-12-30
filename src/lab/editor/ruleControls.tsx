import { useId, useState, type ComponentProps } from 'react'
import { z } from 'zod'
import { ListField, SelectField, TextField } from './CardForm'
import { elementSchema, type AbilityAmplify } from '../../api/catalog'
import {
  activationSchema,
  costSchema,
  durationSchema,
  triggerSchema,
  paymentCostKindSchema,
} from '../../api/effects'
import type { Activation, Cost, Effect, Trigger } from '../../api/effects'
import {
  attributeSchema,
  modifierSchema,
  type Modifier,
} from '../../api/vocabulary'
import { elementLabels } from '../../ui/labels'
import { termCatalog } from '../../ui/terms'
import { RuleField } from './eventRuleControls'
import { initialValue } from './ruleFieldDefaults'
import type { Errors } from './formHelpers'
import { StepperHelp } from './StepperHelp'
import {
  basicParts,
  effectOptionHelp,
  partKindLabel,
  type Part,
} from './effectOptionHelp'
import { OptionExplanation } from '../../ui/OptionExplanation'
import { defaultAbilityConfig } from './cardFormValues'
import {
  abilityFormChoices,
  abilityOptionHelp,
  abilityTargetChoices,
  abilityTimingChoices,
} from './abilityOptionHelp'

type Choice<T extends string> = readonly [T, string]
type Restriction = Extract<Activation, { kind: 'restrictPayment' }>

const paymentCostLabels: Record<Restriction['costKinds'][number], string> = {
  attributes: 'Símbolos de atributo',
  actionPoints: 'Pontos de ação',
  payGold: 'Ouro',
  spendVigor: 'Vigor',
  donateLife: 'Vida',
  reducePeak: 'Pico',
  consumeSelf: 'Consumo da própria carta',
  offerResources: 'Entrega de recursos',
  abandonEquipment: 'Abandono de equipamento',
  discardFromHand: 'Descarte da mão',
  discardHandDownTo: 'Redução da mão até um limite',
  discardWholeHand: 'Descarte da mão inteira',
  manipulateAttributeCards: 'Movimentação de cartas de atributo',
}

export const zoneDurationHelp =
  'A restrição vale na zona em que o efeito é aplicado e termina ao sair dela.'

export function PaymentRestrictionFields({
  value,
  onChange,
}: {
  value: Restriction
  onChange: (value: Restriction) => void
}) {
  function group<T extends string>(
    label: string,
    choices: readonly T[],
    selected: readonly T[],
    name: (choice: T) => string,
    update: (next: T[]) => void,
  ) {
    return (
      <fieldset>
        <legend>{label}</legend>
        {choices.map((choice) => (
          <label key={choice}>
            <input
              type="checkbox"
              checked={selected.includes(choice)}
              onChange={(event) =>
                update(
                  event.target.checked
                    ? [...selected, choice]
                    : selected.filter((item) => item !== choice),
                )
              }
            />
            {name(choice)}
          </label>
        ))}
      </fieldset>
    )
  }
  return (
    <>
      <p className="lab-field-help">
        Selecione pelo menos um custo ou atributo. Qualquer correspondência
        impede o pagamento.
      </p>
      {group(
        'Custos bloqueados',
        paymentCostKindSchema.options,
        value.costKinds,
        (choice) => paymentCostLabels[choice],
        (costKinds) => onChange({ ...value, costKinds }),
      )}
      {group(
        'Atributos bloqueados',
        attributeSchema.options,
        value.attributes,
        (choice) => termCatalog[choice].name,
        (attributes) => onChange({ ...value, attributes }),
      )}
    </>
  )
}

type ContinuousDuration =
  | { kind: 'forOwnCombatTurns'; turns: number }
  | { kind: 'forCombatCycles'; cycles: number }

function ContinuousDurationFields({
  value,
  onChange,
}: {
  value: { kind: string; turns?: number; cycles?: number } | null
  onChange: (value: ContinuousDuration) => void
}) {
  const cycles = value?.kind === 'forCombatCycles'
  const count = (cycles ? value.cycles : value?.turns) ?? 1
  return (
    <>
      <Choices
        label="Duração da habilidade"
        value={value?.kind ?? ''}
        choices={[
          ['forOwnCombatTurns', 'Por N turnos seus'],
          ['forCombatCycles', 'Por N ciclos de combate'],
        ]}
        help="Os efeitos da habilidade Contínua valem por esse prazo."
        onChange={(kind) =>
          onChange(
            kind === 'forCombatCycles'
              ? { kind, cycles: count }
              : { kind, turns: count },
          )
        }
      />
      <label>
        {cycles
          ? 'Ciclos de combate da habilidade'
          : 'Turnos seus da habilidade'}
        <input
          type="number"
          min={1}
          step={1}
          value={count}
          onChange={(event) => {
            const next =
              Math.max(1, Math.trunc(Number(event.target.value))) || 1
            onChange(
              cycles
                ? { kind: 'forCombatCycles', cycles: next }
                : { kind: 'forOwnCombatTurns', turns: next },
            )
          }}
        />
      </label>
    </>
  )
}

function Choices<T extends string>({
  label,
  choices,
  value,
  onChange,
  help,
  explanations,
  issue,
}: {
  issue?: { errors: Errors; path: string }
  label: string
  choices: readonly Choice<T>[]
  value: string
  onChange: (value: T) => void
  help?: string
  /** Texto da opção escolhida, abaixo do seletor (REQ-202). */
  explanations?: Readonly<Record<string, string>>
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <StepperHelp label={label} help={help} />
      <select
        id={id}
        aria-describedby={
          [help && id + '-help', issue?.errors.describedBy(issue.path)]
            .filter(Boolean)
            .join(' ') || undefined
        }
        value={value}
        onChange={(event) => {
          const choice = choices.find(([key]) => key === event.target.value)
          if (choice) onChange(choice[0])
        }}
      >
        {choices.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
      {issue?.errors.errorText(issue.path)}
      {help && (
        <p id={`${id}-help`} className="lab-field-help">
          {help}
        </p>
      )}
      {explanations && (
        <OptionExplanation value={value} explanations={explanations} />
      )}
    </div>
  )
}

const partHelp: Record<Part, string> = {
  trigger:
    'Define o acontecimento que dispara o efeito. Sem gatilho, o efeito não depende de um acontecimento específico.',
  cost: 'Define o que o jogador gasta para usar o efeito, como vigor ou a própria carta. Sem custo, o efeito é gratuito.',
  activation:
    'Define o que acontece quando o efeito é aplicado. Escolha a ação e informe sua quantidade quando o campo aparecer.',
  duration:
    'Define por quanto tempo o efeito atua. Imediata aplica a ação uma vez. As demais opções mantêm o efeito enquanto a origem estiver ativa ou até a contagem terminar.',
}

const statusActivations = [
  'modifierFlat',
  'modifierPercent',
  'keepPeakOnKnockout',
  'fleeTargetOverride',
  'fleeTargetModifier',
  'diceResultModifier',
  'restrictPayment',
]

type EffectControlProps = {
  label: string
  part: Part
  value: unknown
  onChange: (value: unknown) => void
  source?: 'zone' | 'activated' | 'equipment' | 'mount' | 'dimension'
  zoneDuration?: boolean
  abilityCost?: boolean
  path: string
  errors: Errors
}

export function EffectPartControl({
  label,
  part,
  value,
  onChange,
  source,
  zoneDuration,
  abilityCost,
  path,
  errors,
}: EffectControlProps) {
  const list = part === 'cost' || part === 'activation'
  const entries: unknown[] = list && Array.isArray(value) ? value : [value]
  const vigorEntries =
    abilityCost && Array.isArray(value)
      ? value.filter((entry) => entry?.kind === 'spendVigor')
      : []
  const simpleVigor =
    abilityCost &&
    vigorEntries.length <= 1 &&
    (vigorEntries.length === 0 || typeof vigorEntries[0].amount === 'number')
  const singular = part === 'cost' ? 'custo' : 'ativação'

  function allowed(kind: string) {
    if (kind === 'none' || kind === 'immediate') return true
    const activated =
      source === 'activated' || source === 'equipment' || source === 'mount'
    if (part === 'trigger') return source !== undefined
    if (part === 'cost')
      return activated && (kind !== 'consumeSelf' || source === 'activated')
    if (part === 'duration') {
      if (kind === 'whileSourceActive')
        return source === 'equipment' || source === 'mount' || source === 'zone'
      if (kind === 'whileInThisZone') return zoneDuration
      if (kind.startsWith('untilEvent')) return source === 'activated'
      return activated
    }
    if (kind === 'forbidTrade') return source === 'zone'
    if (kind === 'restrictPayment') return source === 'zone' || activated
    if (kind === 'loseMount' || kind === 'revealEnemyInfo') return activated
    if (source === 'zone' || source === 'dimension')
      return (
        kind === 'modifierFlat' ||
        kind === 'modifierPercent' ||
        kind === 'fleeTargetOverride' ||
        kind === 'fleeTargetModifier' ||
        kind === 'diceResultModifier'
      )
    if (
      kind === 'fleeTargetOverride' ||
      kind === 'fleeTargetModifier' ||
      kind === 'diceResultModifier'
    )
      return source === 'activated'
    return activated || kind === 'heal'
  }

  return (
    <fieldset>
      <legend>{label}</legend>
      {simpleVigor && Array.isArray(value) && (
        <HelpedInput
          label="Vigor a pagar"
          help="Quantidade de Vigor exigida para usar a habilidade. Por exemplo, 2 desconta 2 pontos ao usar."
          type="number"
          min={0}
          value={vigorEntries[0]?.amount ?? ''}
          onChange={(event) => {
            const amount = event.target.valueAsNumber
            const index = value.findIndex(
              (entry) => entry?.kind === 'spendVigor',
            )
            const updated = [...value]
            if (event.target.value === '') {
              if (index >= 0) updated.splice(index, 1)
            } else if (Number.isFinite(amount) && amount >= 0) {
              const cost = { kind: 'spendVigor', amount }
              if (index < 0) updated.push(cost)
              else updated[index] = cost
            }
            onChange(updated.filter((entry) => entry !== null))
          }}
        />
      )}
      {(entries.length ? entries : [null]).map((entry, index) => {
        const kind = (entry as { kind?: string } | null)?.kind ?? 'none'
        const entryPath = list ? `${path}.${index}` : path
        const options: readonly Choice<string>[] =
          part === 'duration'
            ? [
                ...basicParts.duration,
                ['whileInThisZone', 'Enquanto estiver nesta zona'],
              ]
            : basicParts[part]
        const choices = options.filter(([key]) => allowed(key) || key === kind)
        const known = choices.some(([key]) => key === kind)
        const schema =
          part === 'cost'
            ? costSchema
            : part === 'activation'
              ? activationSchema
              : part === 'duration'
                ? durationSchema
                : triggerSchema
        const option = schema?.options.find(
          ({ shape }) => shape.kind.value === kind,
        )
        const update = (next: unknown) => {
          if (!list) return onChange(next)
          const updated = [...entries]
          if (next === null) updated.splice(index, 1)
          else updated[index] = next
          onChange(updated)
        }
        const ruleField =
          option &&
          known &&
          kind !== 'removeBuffs' &&
          kind !== 'removeDebuffs' ? (
            <RuleField
              schema={option}
              omit={['kind']}
              fieldLabels={{ amount: label + ' · quantidade' }}
              value={entry}
              set={update}
              label={label}
              path={entryPath}
              errors={errors}
            />
          ) : null
        return (
          <div key={index}>
            <Choices
              label={`Tipo de ${label.toLowerCase()}${index ? ` ${index + 1}` : ''}`}
              value={known ? kind : 'legacy'}
              choices={
                known
                  ? choices
                  : [
                      [
                        'legacy',
                        `Configuração do arquivo (${partKindLabel(part, kind)})`,
                      ],
                      ...choices,
                    ]
              }
              explanations={effectOptionHelp[part]}
              help={
                kind === 'whileInThisZone'
                  ? zoneDurationHelp
                  : statusActivations.includes(kind)
                    ? 'Para ativar com custo, escolha uma duração persistente e indique se é bônus ou penalidade.'
                    : partHelp[part]
              }
              onChange={(next) => {
                const selected = schema?.options.find(
                  ({ shape }) => shape.kind.value === next,
                )
                if (next === 'none') update(null)
                else if (next === 'forbidTrade') update({ kind: next })
                else if (next === 'revealEnemyInfo')
                  update({ kind: next, info: ['modifiers'], target: 'enemy' })
                else if (next === 'modifierFlat')
                  update({
                    kind: next,
                    changes: [{ modifier: 'attack', amount: 1 }],
                  })
                else if (next === 'modifierPercent')
                  update({
                    kind: next,
                    changes: [{ modifier: 'attack', percent: 1 }],
                  })
                else if (next === 'removeBuffs' || next === 'removeDebuffs')
                  update({ kind: next, target: 'self' })
                else if (selected) update(initialValue(selected))
              }}
            />
            {!known && (
              <p>Os dados desta entrada são preservados ao editar as demais.</p>
            )}
            {kind === 'restrictPayment' ? (
              <PaymentRestrictionFields
                value={entry as Restriction}
                onChange={update}
              />
            ) : simpleVigor && kind === 'spendVigor' && ruleField ? (
              <details>
                <summary>Configurar valor fixo ou fórmula</summary>
                {ruleField}
              </details>
            ) : (
              ruleField
            )}
          </div>
        )
      })}
      {list &&
        entries.length > 0 &&
        allowed(part === 'cost' ? 'spendVigor' : 'heal') &&
        !entries.includes(null) && (
          <button type="button" onClick={() => onChange([...entries, null])}>
            Adicionar {singular}
          </button>
        )}
    </fieldset>
  )
}
type GuidedAbilityActivation = Extract<
  Activation,
  { kind: 'heal' | 'effectDamage' | 'repairEquipment' | 'gainGold' }
>

const abilityActivations = {
  gainGold: {
    label: 'Adicionar ganho de ouro',
    text: 'Concede moedas de ouro.',
    help: 'Adiciona moedas de ouro ao próprio usuário ao usar a habilidade em Preparar.',
    initial: { kind: 'gainGold', amount: 1 },
  },
  heal: {
    label: 'Adicionar cura imediata',
    text: 'Recupera pontos de vida.',
    help: 'Recupera vida do próprio usuário até o máximo de vida.',
    initial: { kind: 'heal', amount: 1 },
  },
  effectDamage: {
    label: 'Adicionar dano de efeito',
    text: 'Causa dano de efeito.',
    help: 'Causa dano aos oponentes atingidos, usando o elemento da habilidade.',
    initial: { kind: 'effectDamage', amount: 1 },
  },
  repairEquipment: {
    label: 'Adicionar conserto próprio',
    text: 'Conserta os próprios equipamentos em uso.',
    help: 'Conserta os equipamentos em uso e acrescenta uma marca de reparo a cada equipamento consertado.',
    initial: { kind: 'repairEquipment', target: 'self' },
  },
} satisfies Record<
  GuidedAbilityActivation['kind'],
  {
    label: string
    text: string
    help: string
    initial: GuidedAbilityActivation
  }
>

function AbilityActivationFields({
  effects,
  kinds,
  reactiveHealing,
  reactiveHealingElement,
  advantageDamage,
  canAddAdvantageDamage,
  preparing,
  path,
  errors,
  onChange,
}: {
  effects: Effect[]
  kinds: GuidedAbilityActivation['kind'][]
  reactiveHealing: boolean
  reactiveHealingElement: 'water' | 'fire' | null
  advantageDamage: boolean
  canAddAdvantageDamage: boolean
  preparing: boolean
  path: string
  errors: Errors
  onChange: (effects: Effect[]) => void
}) {
  const helpId = useId()
  return (
    <fieldset aria-describedby={helpId}>
      <legend>
        {preparing ? 'Ativações em Preparar' : 'Ativações da habilidade'}
      </legend>
      <p id={helpId}>
        {kinds.length > 0 || reactiveHealingElement
          ? 'Os novos efeitos são imediatos e entram no fim da lista.'
          : reactiveHealing
            ? 'A cura recupera vida até o máximo ao receber dano do elemento do gatilho.'
            : 'Não há ativações imediatas para esta configuração.'}
      </p>
      {kinds.map((kind) => {
        const { label, text, help, initial } = abilityActivations[kind]
        return (
          <div key={kind}>
            <p>{help}</p>
            <button
              type="button"
              onClick={() =>
                onChange([
                  ...effects,
                  {
                    text,
                    trigger: null,
                    cost: [],
                    activation: [initial],
                    duration: { kind: 'immediate' },
                    mark: null,
                  },
                ])
              }
            >
              {label}
            </button>
          </div>
        )
      })}
      {reactiveHealingElement && (
        <div>
          <p>
            Em combate, recupera vida do próprio usuário ao receber dano de
            {elementLabels[reactiveHealingElement]}, até o máximo de vida.
          </p>
          <button
            type="button"
            onClick={() =>
              onChange([
                ...effects,
                {
                  text: abilityActivations.heal.text,
                  trigger: {
                    kind: 'onElementDamageTaken',
                    element: reactiveHealingElement,
                  },
                  cost: [],
                  activation: [abilityActivations.heal.initial],
                  duration: { kind: 'immediate' },
                  mark: null,
                },
              ])
            }
          >
            Adicionar cura ao receber dano de{' '}
            {elementLabels[reactiveHealingElement]}
          </button>
        </div>
      )}
      {canAddAdvantageDamage && (
        <div>
          <p>
            Aplica dano de efeito com o elemento da habilidade aos oponentes
            acertados com vantagem elemental.
          </p>
          <button
            type="button"
            onClick={() =>
              onChange([
                ...effects,
                {
                  text: 'Causa dano de efeito ao acertar com vantagem elemental.',
                  trigger: { kind: 'onElementalAdvantageHit' },
                  cost: [],
                  activation: [abilityActivations.effectDamage.initial],
                  duration: { kind: 'immediate' },
                  mark: null,
                },
              ])
            }
          >
            Adicionar dano ao acertar com vantagem elemental
          </button>
        </div>
      )}
      {effects.map((effect, index) => (
        <div key={index}>
          {effect.text && <p>{effect.text}</p>}
          {errors.errorText(path + '.' + index)}
          {errors.errorText(path + '.' + index + '.trigger')}
          {errors.errorText(path + '.' + index + '.cost')}
          {effect.duration.kind === 'immediate' &&
            effect.mark === null &&
            effect.activation.map((activation, activationIndex) => {
              const guided =
                (effect.trigger === null &&
                  kinds.some((kind) => kind === activation.kind)) ||
                (reactiveHealing &&
                  effect.trigger?.kind === 'onElementDamageTaken' &&
                  activation.kind === 'heal') ||
                (advantageDamage &&
                  effect.trigger?.kind === 'onElementalAdvantageHit' &&
                  activation.kind === 'effectDamage')
              if (!guided) return null
              if (activation.kind === 'repairEquipment')
                return activation.target === 'self' ? (
                  <p key={activationIndex}>Equipamentos do próprio usuário</p>
                ) : null
              if (
                activation.kind !== 'heal' &&
                activation.kind !== 'effectDamage' &&
                activation.kind !== 'gainGold'
              )
                return null

              const label = {
                heal: 'Pontos de vida da cura',
                effectDamage: 'Quantidade de dano de efeito',
                gainGold: 'Quantidade de ouro ganho',
              }[activation.kind]
              const amountPath = `${path}.${index}.activation.${activationIndex}.amount`
              return (
                <div key={activationIndex}>
                  <label>
                    {label} {index + 1}.{activationIndex + 1}
                    <input
                      type="number"
                      step="any"
                      aria-describedby={errors.describedBy(amountPath)}
                      value={
                        Number.isNaN(activation.amount) ? '' : activation.amount
                      }
                      onChange={(event) => {
                        const activations = [...effect.activation]
                        activations[activationIndex] = {
                          ...activation,
                          amount: event.target.valueAsNumber,
                        }
                        const updated = [...effects]
                        updated[index] = { ...effect, activation: activations }
                        onChange(updated)
                      }}
                    />
                  </label>
                  {errors.errorText(amountPath)}
                </div>
              )
            })}
          {reactiveHealingElement === 'fire' &&
            effect.trigger?.kind === 'onElementDamageTaken' &&
            effect.trigger.element === 'fire' &&
            effect.duration.kind === 'immediate' &&
            effect.mark === null &&
            effect.activation.length === 1 &&
            effect.activation[0].kind === 'heal' &&
            effect.cost.length <= 1 &&
            effect.cost.every(({ kind }) => kind === 'payGold') && (
              <AbilityEffectCosts
                goldOnly
                effect={effect}
                index={index}
                path={`${path}.${index}.cost`}
                errors={errors}
                onChange={(cost) =>
                  onChange(
                    effects.map((entry, i) =>
                      i === index ? { ...entry, cost } : entry,
                    ),
                  )
                }
              />
            )}
          <button
            type="button"
            aria-label={`Remover efeito ${index + 1}`}
            onClick={() => onChange(effects.filter((_, i) => i !== index))}
          >
            Remover
          </button>
        </div>
      ))}
    </fieldset>
  )
}

const directCostOptions: { label: string; initial: Cost; help: string }[] = [
  {
    label: 'Gastar vigor',
    initial: { kind: 'spendVigor', amount: 1 },
    help: 'Desconta vigor do usuário.',
  },
  {
    label: 'Pagar ouro',
    initial: { kind: 'payGold', amount: 1 },
    help: 'Desconta ouro do usuário.',
  },
  {
    label: 'Doar vida',
    initial: { kind: 'donateLife', amount: 1 },
    help: 'Desconta pontos de vida do usuário.',
  },
  {
    label: 'Reduzir o Pico',
    initial: { kind: 'reducePeak', amount: 1, percent: null },
    help: 'O valor fixo tem prioridade. Deixe-o sem valor para usar a porcentagem do Pico atual.',
  },
  {
    label: 'Descartar cartas aleatórias da mão',
    initial: {
      kind: 'discardFromHand',
      requirements: [{ attribute: 'any', count: 1 }],
      excludeAttributes: [],
      constraint: 'none',
      random: true,
    },
    help: 'O servidor sorteia as cartas elegíveis conforme os requisitos.',
  },
  {
    label: 'Descartar toda a mão',
    initial: { kind: 'discardWholeHand', minimum: 1 },
    help: 'Exige pelo menos a quantidade indicada na mão.',
  },
  {
    label: 'Descartar até o limite da mão',
    initial: { kind: 'discardHandDownTo', leave: 1, minimum: 1 },
    help: 'Sorteia os descartes até restar a quantidade indicada, respeitando o mínimo de descartes.',
  },
  {
    label: 'Abdicar de equipamento aleatório',
    initial: {
      kind: 'abandonEquipment',
      slots: [],
      excludeSlots: [],
      count: 1,
      random: true,
    },
    help: 'O servidor sorteia entre os espaços de equipamento elegíveis.',
  },
  {
    label: 'Mover cartas de atributo automaticamente',
    initial: {
      kind: 'manipulateAttributeCards',
      mode: 'millTop',
      count: 1,
      minimum: null,
    },
    help: 'O mínimo se refere à quantidade de cartas na pilha de origem antes da operação.',
  },
]

const automaticCardModes = z.enum([
  'millTop',
  'millBottom',
  'reshuffleDiscard',
  'reshuffleHand',
])

function AbilityEffectCosts({
  goldOnly = false,
  effect,
  index,
  onChange,
  path,
  errors,
}: {
  goldOnly?: boolean
  effect: Effect
  index: number
  onChange: (cost: Cost[]) => void
  path: string
  errors: Errors
}) {
  const [newKind, setNewKind] = useState('')
  const options = goldOnly
    ? directCostOptions.filter(({ initial }) => initial.kind === 'payGold')
    : directCostOptions
  const newCost = options.find(({ initial }) => initial.kind === newKind)
  return (
    <fieldset>
      <legend>Custos do efeito {index + 1}</legend>
      <p>{effect.text}</p>
      {effect.cost.length > 0 && (
        <button
          type="button"
          aria-label={`Limpar custos do efeito ${index + 1}`}
          onClick={() => onChange([])}
        >
          Limpar
        </button>
      )}
      {goldOnly && (
        <p className="lab-field-help">
          Sem custo, a cura é automática. Com custo em ouro, o jogador escolhe
          se paga para curar antes que o turno inimigo continue.
        </p>
      )}
      {effect.cost.map((cost, costIndex) => {
        const option = directCostOptions.find(
          ({ initial }) => initial.kind === cost.kind,
        )
        const schema = costSchema.options.find(
          ({ shape }) => shape.kind.value === cost.kind,
        )
        const guided =
          option &&
          schema &&
          (!('random' in cost) || cost.random) &&
          (cost.kind !== 'manipulateAttributeCards' ||
            automaticCardModes.safeParse(cost.mode).success)
        const costPath = `${path}.${costIndex}`
        return (
          <fieldset key={costIndex}>
            <legend>Custo {costIndex + 1}</legend>
            {guided ? (
              <>
                <p>{option.label}</p>
                <p className="lab-field-help">{option.help}</p>
                <RuleField
                  schema={
                    cost.kind === 'manipulateAttributeCards'
                      ? schema.extend({ mode: automaticCardModes })
                      : schema
                  }
                  omit={['kind', 'random']}
                  fieldLabels={{
                    amount: 'Quantidade',
                    minimum:
                      cost.kind === 'discardWholeHand' ||
                      cost.kind === 'discardHandDownTo'
                        ? 'Mínimo para descartar'
                        : 'Mínimo',
                  }}
                  label={option.label}
                  value={cost}
                  set={(next) =>
                    onChange(
                      effect.cost.map((entry, i) =>
                        i === costIndex ? (next as Cost) : entry,
                      ),
                    )
                  }
                  path={costPath}
                  errors={errors}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange(effect.cost.filter((_, i) => i !== costIndex))
                  }
                >
                  Remover custo {costIndex + 1}
                </button>
              </>
            ) : (
              <p>Configuração importada ({cost.kind})</p>
            )}
            {errors.errorText(costPath, true)}
          </fieldset>
        )
      })}
      {(!goldOnly || effect.cost.length === 0) && (
        <>
          <Choices
            label="Novo custo"
            value={newKind}
            choices={[
              ['', 'Selecione para adicionar'],
              ...options.map(({ label, initial }): Choice<string> => [
                initial.kind,
                label,
              ]),
            ]}
            onChange={setNewKind}
          />
          <button
            type="button"
            disabled={!newCost}
            onClick={() => {
              if (!newCost) return
              onChange([...effect.cost, newCost.initial])
              setNewKind('')
            }}
          >
            Adicionar custo
          </button>
        </>
      )}
    </fieldset>
  )
}

const abilityTriggers = {
  onAbilityUsed: [
    'Ao usar habilidade',
    'Dispara quando o personagem usa uma habilidade que corresponde aos filtros. Preencha pelo menos um filtro.',
  ],
  onElementAbilityUsed: [
    'Ao usar habilidade de um elemento',
    'Dispara quando o usuário desta habilidade usa outra habilidade do elemento escolhido.',
  ],
  onElementDamageTaken: [
    'Ao receber dano elemental',
    'Dispara ao receber dano elemental em combate. Deixe o elemento vazio para aceitar qualquer elemento.',
  ],
  onElementalAdvantageHit: [
    'Ao acertar com vantagem elemental',
    'Aplica o efeito aos oponentes acertados com vantagem elemental por esta habilidade.',
  ],
  whileEnemyCount: [
    'Enquanto a quantidade de inimigos corresponder',
    'O modificador vale enquanto o número de inimigos vivos satisfizer a comparação.',
  ],
  whileUsedAbilitiesSameElement: [
    'Enquanto os usos tiverem o mesmo elemento',
    'O modificador vale após o primeiro uso elemental, enquanto todos os usos do personagem neste combate tiverem o mesmo elemento.',
  ],
} as const

type EnemyCountTrigger = Extract<Trigger, { kind: 'whileEnemyCount' }>
type DefenseTrigger = Extract<
  Trigger,
  { kind: 'whileEnemyCount' | 'whileUsedAbilitiesSameElement' }
>

function enemyCountDefenseText(
  amount: number,
  { count, op }: EnemyCountTrigger,
) {
  const comparison = {
    eq: 'exatamente',
    lt: 'menos de',
    lte: 'no máximo',
    gt: 'mais de',
    gte: 'pelo menos',
  }[op]
  const enemies =
    count === 1
      ? 'um inimigo vivo'
      : `${Number.isNaN(count) ? '…' : count} inimigos vivos`
  const bonus = Number.isNaN(amount) ? '…' : amount >= 0 ? `+${amount}` : amount
  return `Defesa ${bonus} enquanto houver ${comparison} ${enemies}.`
}

function guidedDefenseText(amount: number, trigger: DefenseTrigger) {
  if (trigger.kind === 'whileEnemyCount')
    return enemyCountDefenseText(amount, trigger)

  const bonus = Number.isNaN(amount) ? '…' : amount >= 0 ? `+${amount}` : amount
  return `Defesa ${bonus} após o primeiro uso elemental, enquanto todos os usos de habilidade deste inimigo no combate tiverem o mesmo elemento.`
}

function guidedDefense(effect: Effect) {
  const {
    trigger,
    activation: [activation],
  } = effect
  if (
    (trigger?.kind !== 'whileEnemyCount' &&
      trigger?.kind !== 'whileUsedAbilitiesSameElement') ||
    effect.cost.length !== 0 ||
    effect.duration.kind !== 'immediate' ||
    effect.mark !== null ||
    effect.activation.length !== 1 ||
    activation?.kind !== 'modifierFlat' ||
    activation.changes.length !== 1 ||
    activation.changes[0].modifier !== 'defense'
  )
    return null

  return { trigger, activation, change: activation.changes[0] }
}

function syncGuidedDefenseText(previous: Effect, next: Effect): Effect {
  const before = guidedDefense(previous)
  const after = guidedDefense(next)
  // O texto anterior identifica a autoria guiada após reabrir a carta.
  if (
    before &&
    after &&
    previous.text === guidedDefenseText(before.change.amount, before.trigger)
  ) {
    return {
      ...next,
      text: guidedDefenseText(after.change.amount, after.trigger),
    }
  }
  return next
}

function GuidedDefenseFields({
  initialTrigger,
  title,
  help,
  effects,
  path,
  errors,
  onChange,
}: {
  initialTrigger: DefenseTrigger
  title: string
  help: string
  effects: Effect[]
  path: string
  errors: Errors
  onChange: (effects: Effect[]) => void
}) {
  const helpId = useId()
  const initialAmount = 4
  return (
    <fieldset aria-describedby={helpId}>
      <legend>{title}</legend>
      <p id={helpId}>{help}</p>
      <button
        type="button"
        onClick={() =>
          onChange([
            ...effects,
            {
              text: guidedDefenseText(initialAmount, initialTrigger),
              trigger: initialTrigger,
              cost: [],
              activation: [
                {
                  kind: 'modifierFlat',
                  changes: [{ modifier: 'defense', amount: initialAmount }],
                },
              ],
              duration: { kind: 'immediate' },
              mark: null,
            },
          ])
        }
      >
        Adicionar {title}
      </button>
      {effects.map((effect, index) => {
        const defense = guidedDefense(effect)
        if (defense?.trigger.kind !== initialTrigger.kind) return null

        const { activation, change } = defense
        const amountPath = `${path}.${index}.activation.0.changes.0.amount`
        return (
          <div key={index}>
            <label>
              Bônus de Defesa do efeito {index + 1}
              <input
                type="number"
                aria-describedby={errors.describedBy(amountPath)}
                value={Number.isNaN(change.amount) ? '' : change.amount}
                onChange={(event) => {
                  const updated = [...effects]
                  updated[index] = syncGuidedDefenseText(effect, {
                    ...effect,
                    activation: [
                      {
                        ...activation,
                        changes: [
                          { ...change, amount: event.target.valueAsNumber },
                        ],
                      },
                    ],
                  })
                  onChange(updated)
                }}
              />
            </label>
            {errors.errorText(amountPath)}
          </div>
        )
      })}
    </fieldset>
  )
}

type GuidedBuffDuration = Extract<
  Effect['duration'],
  {
    kind:
      | 'forOwnCombatTurns'
      | 'forCombatCycles'
      | 'untilOwnCombatTurnEnd'
      | 'untilAttackMade'
      | 'untilAttackMissed'
      | 'untilDamageTaken'
      | 'untilCombatWon'
      | 'untilNextCombatEnd'
      | 'forCombats'
      | 'untilAbilityUsed'
      | 'forAbilitiesUsed'
      | 'whileAbilityActive'
      | 'untilEndOfTurn'
      | 'untilStartOfNextTurn'
      | 'forOwnTurns'
      | 'untilEndOfRound'
      | 'forRounds'
      | 'untilLeaveZone'
      | 'infinite'
      | 'untilPartyEnd'
  }
>

const guidedBuffDurations = {
  forOwnCombatTurns: 'Turnos de combate próprios',
  forCombatCycles: 'Ciclos de combate',
  untilOwnCombatTurnEnd: 'Até o fim do turno de combate próprio',
  untilAttackMade: 'Até fazer um ataque',
  untilAttackMissed: 'Até errar um ataque',
  untilDamageTaken: 'Até receber dano',
  untilCombatWon: 'Até vencer o combate',
  untilNextCombatEnd: 'Até o fim do combate',
  forCombats: 'Combates (contando este)',
  untilAbilityUsed: 'Até usar uma habilidade',
  forAbilitiesUsed: 'Habilidades usadas',
  whileAbilityActive: 'Enquanto esta habilidade contínua estiver ativa',
  untilEndOfTurn: 'Até o fim da sua vez',
  untilStartOfNextTurn: 'Até o início da sua próxima vez',
  forOwnTurns: 'Vezes suas (contando esta)',
  untilEndOfRound: 'Até o fim da rodada',
  forRounds: 'Rodadas (contando esta)',
  untilLeaveZone: 'Até sair desta zona',
  infinite: 'Infinita',
  untilPartyEnd: 'Até o fim da partida',
} as const

function guidedBuffCount(duration: GuidedBuffDuration) {
  switch (duration.kind) {
    case 'forOwnCombatTurns':
    case 'forOwnTurns':
      return duration.turns
    case 'forRounds':
      return duration.rounds
    case 'forCombatCycles':
      return duration.cycles
    case 'forCombats':
    case 'forAbilitiesUsed':
      return duration.count
    case 'untilOwnCombatTurnEnd':
    case 'untilAttackMade':
    case 'untilAttackMissed':
    case 'untilDamageTaken':
    case 'untilCombatWon':
    case 'untilNextCombatEnd':
    case 'untilAbilityUsed':
    case 'whileAbilityActive':
    case 'untilEndOfTurn':
    case 'untilStartOfNextTurn':
    case 'untilEndOfRound':
    case 'untilLeaveZone':
    case 'infinite':
    case 'untilPartyEnd':
      return null
    default: {
      const _exhaustive: never = duration
      return _exhaustive
    }
  }
}

function guidedBuffDuration(
  kind: GuidedBuffDuration['kind'],
  count: number,
  cardId: string | null = null,
): GuidedBuffDuration {
  switch (kind) {
    case 'forOwnCombatTurns':
    case 'forOwnTurns':
      return { kind, turns: count }
    case 'forRounds':
      return { kind, rounds: count }
    case 'forCombatCycles':
      return { kind, cycles: count }
    case 'forCombats':
    case 'forAbilitiesUsed':
      return { kind, count }
    case 'untilAbilityUsed':
      return { kind, element: null }
    case 'whileAbilityActive':
      return { kind, cardId }
    case 'untilOwnCombatTurnEnd':
    case 'untilAttackMade':
    case 'untilAttackMissed':
    case 'untilDamageTaken':
    case 'untilCombatWon':
    case 'untilNextCombatEnd':
    case 'untilEndOfTurn':
    case 'untilStartOfNextTurn':
    case 'untilEndOfRound':
    case 'untilLeaveZone':
    case 'infinite':
    case 'untilPartyEnd':
      return { kind }
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

function guidedBuffText(
  modifier: Modifier,
  amount: number,
  duration: GuidedBuffDuration,
) {
  const bonus = Number.isNaN(amount) ? '…' : amount >= 0 ? `+${amount}` : amount
  const count = guidedBuffCount(duration)
  const shown = count === null || Number.isNaN(count) ? '…' : count
  const span =
    duration.kind === 'untilLeaveZone'
      ? 'até sair desta zona'
      : duration.kind === 'infinite'
        ? 'até ser removido'
        : duration.kind === 'untilPartyEnd'
          ? 'até o fim da partida'
          : duration.kind === 'untilEndOfTurn'
            ? 'até o fim da sua vez'
            : duration.kind === 'untilStartOfNextTurn'
              ? 'até o início da sua próxima vez'
              : duration.kind === 'untilEndOfRound'
                ? 'até o fim da rodada'
                : duration.kind === 'forOwnTurns'
                  ? count === 1
                    ? 'por 1 vez sua, contando esta'
                    : `por ${shown} vezes suas, contando esta`
                  : duration.kind === 'forRounds'
                    ? count === 1
                      ? 'por 1 rodada, contando esta'
                      : `por ${shown} rodadas, contando esta`
                    : duration.kind === 'untilOwnCombatTurnEnd'
                      ? 'até o fim do turno de combate próprio'
                      : duration.kind === 'untilAttackMade'
                        ? 'até fazer um ataque'
                        : duration.kind === 'untilAttackMissed'
                          ? 'até errar um ataque'
                          : duration.kind === 'untilDamageTaken'
                            ? 'até receber dano'
                            : duration.kind === 'untilCombatWon'
                              ? 'até vencer o combate'
                              : duration.kind === 'untilNextCombatEnd'
                                ? 'até o fim do combate'
                                : duration.kind === 'untilAbilityUsed'
                                  ? duration.element === null
                                    ? 'até usar uma habilidade'
                                    : `até usar uma habilidade de ${elementLabels[duration.element]}`
                                  : duration.kind === 'whileAbilityActive'
                                    ? 'enquanto a habilidade contínua estiver ativa'
                                    : duration.kind === 'forAbilitiesUsed'
                                      ? count === 1
                                        ? 'durante a próxima habilidade usada'
                                        : `durante as próximas ${shown} habilidades usadas`
                                      : duration.kind === 'forCombats'
                                        ? count === 1
                                          ? 'por 1 combate, contando este'
                                          : `por ${shown} combates, contando este`
                                        : duration.kind === 'forCombatCycles'
                                          ? count === 1
                                            ? 'por 1 ciclo de combate'
                                            : `por ${shown} ciclos de combate`
                                          : count === 1
                                            ? 'por 1 turno de combate próprio'
                                            : `por ${shown} turnos de combate próprios`
  return `${termCatalog[modifier].name} ${bonus} ${span}.`
}

function guidedBuff(effect: Effect) {
  const {
    activation: [activation],
    duration,
  } = effect
  if (
    effect.trigger !== null ||
    effect.cost.length !== 0 ||
    !(duration.kind in guidedBuffDurations) ||
    effect.mark !== 'buff' ||
    effect.activation.length !== 1 ||
    activation?.kind !== 'modifierFlat' ||
    activation.changes.length !== 1
  )
    return null

  return {
    activation,
    change: activation.changes[0],
    duration: duration as GuidedBuffDuration,
  }
}

export function RelativeBuffPreview({
  effect,
  abilityText,
}: {
  effect: Effect
  abilityText: string
}) {
  if (effect.duration.kind !== 'whileAbilityActive') return null
  const buff = guidedBuff(effect)
  if (!buff) return null
  const text = guidedBuffText(
    buff.change.modifier,
    buff.change.amount,
    buff.duration,
  )
  return abilityText.includes(text) ? null : <p>{text}</p>
}

function syncGuidedBuffText(previous: Effect, next: Effect): Effect {
  const before = guidedBuff(previous)
  const after = guidedBuff(next)
  // O texto anterior identifica a autoria guiada após reabrir a carta.
  if (
    before &&
    after &&
    previous.text ===
      guidedBuffText(
        before.change.modifier,
        before.change.amount,
        before.duration,
      )
  ) {
    return {
      ...next,
      text: guidedBuffText(
        after.change.modifier,
        after.change.amount,
        after.duration,
      ),
    }
  }
  return next
}

/**
 * Evidência nos devlogs 172 a 184 do backend: arma, direcionada, própria,
 * em combate, com qualquer um dos 7 modificadores e as dezenove durações, mais
 * «Enquanto esta habilidade contínua estiver ativa» quando a carta tem uma Contínua.
 */
const isForbidBoost = ({ kind }: Activation) => kind === 'forbidAttackBoost'

/** Inimigo que impede o Reforço (FEAT-59): o efeito tem uma forma só. */
function ForbidBoostField({
  effects,
  path,
  errors,
  onChange,
}: {
  effects: Effect[]
  path: string
  errors: Errors
  onChange: (effects: Effect[]) => void
}) {
  const index = effects.findIndex(({ activation }) =>
    activation.some(isForbidBoost),
  )
  return (
    <fieldset>
      <legend>Impedir Reforço</legend>
      <p className="lab-field-help">
        Enquanto o inimigo estiver vivo, os ataques contra ele não recebem
        Reforço. Use só em chefes e em poucos inimigos Elite (README 19.3).
      </p>
      {index < 0 ? (
        <button
          type="button"
          onClick={() =>
            onChange([
              ...effects,
              {
                text: 'Enquanto este inimigo estiver vivo, os ataques contra ele não podem receber Reforço.',
                trigger: null,
                cost: [],
                activation: [{ kind: 'forbidAttackBoost' }],
                duration: { kind: 'infinite' },
                mark: 'buff',
              },
            ])
          }
        >
          Adicionar “Impedir Reforço”
        </button>
      ) : (
        <>
          <p>{effects[index]!.text}</p>
          {errors.errorText(`${path}.${index}`)}
          <button
            type="button"
            onClick={() => onChange(effects.filter((_, i) => i !== index))}
          >
            Remover “Impedir Reforço”
          </button>
        </>
      )}
    </fieldset>
  )
}

function GuidedBuffFields({
  canAdd = true,
  effects,
  path,
  errors,
  abilityActiveCardId,
  onChange,
}: {
  effects: Effect[]
  path: string
  errors: Errors
  abilityActiveCardId?: string | null
  canAdd?: boolean
  onChange: (effects: Effect[]) => void
}) {
  const helpId = useId()
  const initialAmount = 2
  const initialTurns = 2
  const update = (index: number, next: Effect) =>
    onChange(
      effects.map((entry, i) =>
        i === index ? syncGuidedBuffText(entry, next) : entry,
      ),
    )
  return (
    <fieldset aria-describedby={helpId}>
      <legend>Modificador temporário em combate</legend>
      <p id={helpId}>
        O bônus começa no uso e termina ao fim do último turno de combate
        próprio indicado (contando o do uso), ao fim do último ciclo de combate
        indicado (contando o do uso), ao fim do turno de combate próprio do uso,
        depois do próximo ataque do usuário (que usa o bônus), no primeiro
        ataque que ele errar, no primeiro golpe que lhe causar dano ou na
        vitória do combate, conforme a duração. «Até o fim do combate» termina
        no fim do combate do uso. Todas terminam junto com o combate, exceto
        «Até vencer o combate», que só termina na vitória e continua depois de
        uma fuga, de uma derrota ou do limite de ciclos, e «Combates (contando
        este)», que termina no fim do último combate indicado, contando o do
        uso, qualquer que seja o desfecho. «Até usar uma habilidade» termina no
        próximo uso de habilidade (do elemento escolhido, se houver), e
        «Habilidades usadas» depois do último uso indicado, sem contar o uso que
        cria o bônus. «Até usar uma habilidade» e «Habilidades usadas» continuam
        depois do fim do combate, até serem consumidas. As durações de vez e de
        rodada também continuam depois do combate: saem no fim da sua vez, no
        início da sua próxima vez ou no fim da rodada, e as contagens incluem a
        vez e a rodada do uso. A derrota em combate solo encerra a vez e as
        remove. Movimentar ou renascer em outra zona encerra «Até sair desta
        zona»; a conclusão da dimensão encerra «Até o fim da partida»;
        «Infinita» só sai por um efeito que a remova. Fica marcado como bônus no
        usuário.
      </p>
      {canAdd && (
        <button
          type="button"
          onClick={() =>
            onChange([
              ...effects,
              {
                text: guidedBuffText('attack', initialAmount, {
                  kind: 'forOwnCombatTurns',
                  turns: initialTurns,
                }),
                trigger: null,
                cost: [],
                activation: [
                  {
                    kind: 'modifierFlat',
                    changes: [{ modifier: 'attack', amount: initialAmount }],
                  },
                ],
                duration: { kind: 'forOwnCombatTurns', turns: initialTurns },
                mark: 'buff',
              },
            ])
          }
        >
          Adicionar modificador por turnos de combate próprios
        </button>
      )}
      {effects.map((effect, index) => {
        const buff = guidedBuff(effect)
        if (!buff) return null

        const { activation, change, duration } = buff
        const amountPath = `${path}.${index}.activation.0.changes.0.amount`
        const count = guidedBuffCount(duration)
        const countPath = `${path}.${index}.duration.${duration.kind === 'forCombatCycles' ? 'cycles' : duration.kind === 'forCombats' || duration.kind === 'forAbilitiesUsed' ? 'count' : duration.kind === 'forRounds' ? 'rounds' : 'turns'}`
        const countLabel =
          duration.kind === 'forCombatCycles'
            ? 'Ciclos de combate'
            : duration.kind === 'forCombats'
              ? 'Combates'
              : duration.kind === 'forAbilitiesUsed'
                ? 'Habilidades usadas'
                : duration.kind === 'forOwnTurns'
                  ? 'Vezes'
                  : duration.kind === 'forRounds'
                    ? 'Rodadas'
                    : 'Turnos de combate próprios'
        return (
          <div key={index}>
            <label>
              Modificador do efeito {index + 1}
              <select
                value={change.modifier}
                onChange={(event) =>
                  update(index, {
                    ...effect,
                    activation: [
                      {
                        ...activation,
                        changes: [
                          {
                            ...change,
                            modifier: modifierSchema.parse(event.target.value),
                          },
                        ],
                      },
                    ],
                  })
                }
              >
                {modifierSchema.options.map((modifier) => (
                  <option key={modifier} value={modifier}>
                    {termCatalog[modifier].name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Bônus do efeito {index + 1}
              <input
                type="number"
                aria-describedby={errors.describedBy(amountPath)}
                value={Number.isNaN(change.amount) ? '' : change.amount}
                onChange={(event) =>
                  update(index, {
                    ...effect,
                    activation: [
                      {
                        ...activation,
                        changes: [
                          { ...change, amount: event.target.valueAsNumber },
                        ],
                      },
                    ],
                  })
                }
              />
            </label>
            {errors.errorText(amountPath)}
            <label>
              Duração do efeito {index + 1}
              <select
                value={duration.kind}
                onChange={(event) => {
                  const kind = Object.keys(guidedBuffDurations).find(
                    (entry): entry is GuidedBuffDuration['kind'] =>
                      entry === event.target.value,
                  )
                  if (kind)
                    update(index, {
                      ...effect,
                      duration: guidedBuffDuration(
                        kind,
                        count ?? initialTurns,
                        abilityActiveCardId,
                      ),
                    })
                }}
              >
                {Object.entries(guidedBuffDurations)
                  .filter(
                    ([kind]) =>
                      kind !== 'whileAbilityActive' ||
                      abilityActiveCardId !== undefined ||
                      duration.kind === 'whileAbilityActive',
                  )
                  .map(([kind, label]) => (
                    <option key={kind} value={kind}>
                      {label}
                    </option>
                  ))}
              </select>
            </label>
            {(abilityActiveCardId === null ||
              duration.kind === 'whileAbilityActive') && (
              <StepperHelp
                label={guidedBuffDurations.whileAbilityActive}
                help="Dura enquanto uma habilidade Contínua da carta que usou esta habilidade estiver ativa. Se a carta não tiver uma Contínua ativa, o efeito acaba na primeira troca de turno."
              />
            )}
            {duration.kind === 'untilAbilityUsed' && (
              <label>
                Elemento da habilidade do efeito {index + 1}
                <select
                  value={duration.element ?? ''}
                  onChange={(event) =>
                    update(index, {
                      ...effect,
                      duration: {
                        kind: 'untilAbilityUsed',
                        element:
                          event.target.value === ''
                            ? null
                            : elementSchema.parse(event.target.value),
                      },
                    })
                  }
                >
                  <option value="">Qualquer habilidade</option>
                  {elementSchema.options.map((element) => (
                    <option key={element} value={element}>
                      {elementLabels[element]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {count !== null && (
              <>
                <label>
                  {countLabel} do efeito {index + 1}
                  <input
                    type="number"
                    min={1}
                    aria-describedby={errors.describedBy(countPath)}
                    value={Number.isNaN(count) ? '' : count}
                    onChange={(event) =>
                      update(index, {
                        ...effect,
                        duration: guidedBuffDuration(
                          duration.kind,
                          event.target.valueAsNumber,
                        ),
                      })
                    }
                  />
                </label>
                {errors.errorText(countPath)}
              </>
            )}
          </div>
        )
      })}
    </fieldset>
  )
}

function AbilityEffectTrigger({
  effect,
  index,
  kinds,
  path,
  errors,
  onChange,
}: {
  effect: Effect
  index: number
  kinds: (keyof typeof abilityTriggers)[]
  path: string
  errors: Errors
  onChange: (trigger: Trigger | null) => void
}) {
  const label = `Gatilho do efeito ${index + 1}`
  const kind = effect.trigger?.kind ?? 'none'
  const guided = kinds.find((entry) => entry === kind)
  const schema = triggerSchema.options.find(
    ({ shape }) => shape.kind.value === guided,
  )
  const choices: Choice<string>[] = [
    ['none', 'Sem gatilho'],
    ...kinds.map((entry): Choice<string> => [entry, abilityTriggers[entry][0]]),
  ]
  if (!guided && kind !== 'none')
    choices.unshift(['legacy', `Configuração importada (${kind})`])

  return (
    <fieldset>
      <legend>{label}</legend>
      {effect.text && <p>{effect.text}</p>}
      <Choices
        label={`Tipo de gatilho do efeito ${index + 1}`}
        value={guided ?? (kind === 'none' ? 'none' : 'legacy')}
        choices={choices}
        help={
          guided
            ? abilityTriggers[guided][1]
            : 'O gatilho determina quando este efeito da habilidade é aplicado.'
        }
        onChange={(next) => {
          if (next === 'none') {
            onChange(null)
            return
          }
          const option = triggerSchema.options.find(
            ({ shape }) => shape.kind.value === next,
          )
          if (option) {
            const initial = triggerSchema.parse(initialValue(option))
            onChange(
              initial.kind === 'onAbilityUsed'
                ? { ...initial, slots: ['weapon'] }
                : initial,
            )
          }
        }}
      />
      {schema && (
        <RuleField
          schema={schema}
          omit={['kind']}
          value={effect.trigger}
          set={(next) => onChange(next as Trigger)}
          label={label}
          path={path}
          errors={errors}
          fieldLabels={{ count: 'Inimigos vivos', op: 'Comparação' }}
        />
      )}
    </fieldset>
  )
}

/** Campo de número ou texto com o "?" no rótulo, dentro do modal em etapas (REQ-231). */
function HelpedInput({
  label,
  help,
  ...input
}: {
  label: string
  help: string
} & Omit<ComponentProps<'input'>, 'id'>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <StepperHelp label={label} help={help} />
      <input id={id} {...input} />
    </div>
  )
}

const amplifyCosts = [
  { value: 'discardFromHand', label: 'Descartar cartas da mão' },
  { value: 'donateLife', label: 'Doar vida' },
  { value: 'payGold', label: 'Pagar ouro' },
] as const

function amplifyCost(kind: (typeof amplifyCosts)[number]['value']): Cost {
  return kind === 'discardFromHand'
    ? {
        kind,
        requirements: [{ attribute: 'any', count: 1 }],
        excludeAttributes: [],
        constraint: 'none',
        random: false,
      }
    : { kind, amount: 1 }
}

function AmplifyFields({
  value,
  path,
  errors,
  onChange,
  children,
}: {
  value?: AbilityAmplify | null
  path: string
  errors: Errors
  onChange: (value: AbilityAmplify | null) => void
  children: React.ReactNode
}) {
  function numberField(
    label: string,
    key: string,
    n: number | null,
    change: (n: number) => void,
    min: number,
    max?: number,
  ) {
    return (
      <div>
        <label>
          {label}
          <input
            type="number"
            min={min}
            max={max}
            value={n ?? ''}
            aria-describedby={errors.describedBy(key)}
            aria-invalid={!!errors.describedBy(key)}
            onChange={(e) => change(e.target.valueAsNumber)}
          />
        </label>
        {errors.errorText(key)}
      </div>
    )
  }
  return (
    <fieldset>
      <legend>
        <label>
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? {
                      unitCost: [amplifyCost('discardFromHand')],
                      maxUnits: 1,
                      powerPerUnit: 0,
                      effectsPerUnit: [],
                      text: '',
                    }
                  : null,
              )
            }
          />
          Amplificar
        </label>
        <StepperHelp
          label="Amplificar"
          help="Ao usar a habilidade, o jogador pode pagar o custo de cada unidade para ganhar Poder ou aplicar efeitos extras."
        />
      </legend>
      {errors.errorText(path)}
      {value && (
        <>
          <ListField<Cost>
            label="Custo de uma unidade"
            path={path + '.unitCost'}
            errors={errors}
            items={value.unitCost}
            maxItems={3}
            newItem={() => amplifyCost('discardFromHand')}
            onChange={(unitCost) => onChange({ ...value, unitCost })}
            renderItem={(cost, index, set) => {
              const p = path + '.unitCost.' + index
              const schema = costSchema.options.find(
                (option) => option.shape.kind.value === cost.kind,
              )
              return (
                <>
                  {errors.errorText(p)}
                  <SelectField
                    label="Tipo de custo por unidade"
                    path={p + '.kind'}
                    errors={errors}
                    options={amplifyCosts}
                    emptyLabel={null}
                    value={
                      amplifyCosts.find((o) => o.value === cost.kind)?.value ??
                      ''
                    }
                    onChange={(kind) => {
                      if (kind) set(amplifyCost(kind))
                    }}
                  />
                  {cost.kind === 'discardFromHand' && schema && (
                    <RuleField
                      schema={schema}
                      omit={['kind']}
                      label="Descarte"
                      value={cost}
                      set={(next) => set(next as Cost)}
                      path={p}
                      errors={errors}
                    />
                  )}
                  {(cost.kind === 'payGold' || cost.kind === 'donateLife') &&
                    numberField(
                      'Quantidade',
                      p + '.amount',
                      typeof cost.amount === 'number' ? cost.amount : null,
                      (amount) => set({ ...cost, amount }),
                      1,
                    )}
                </>
              )
            }}
          />
          {numberField(
            'Máximo de unidades',
            path + '.maxUnits',
            value.maxUnits,
            (maxUnits) => onChange({ ...value, maxUnits }),
            1,
            5,
          )}
          {numberField(
            'Poder por unidade',
            path + '.powerPerUnit',
            value.powerPerUnit,
            (powerPerUnit) => onChange({ ...value, powerPerUnit }),
            0,
          )}
          <fieldset>
            <legend>Efeitos por unidade</legend>
            {children}
            {errors.errorText(path + '.effectsPerUnit')}
          </fieldset>
          <TextField
            label="Texto do Amplificar"
            multiline
            path={path + '.text'}
            errors={errors}
            help="Texto exibido na carta. Exemplo: Amplificar (até 2×): pague 1 ouro para ganhar +2 de Poder."
            value={value.text}
            onChange={(text) => onChange({ ...value, text })}
          />
        </>
      )}
    </fieldset>
  )
}

export function AbilityControls({
  library = false,
  step,
  value,
  onChange,
  mount = false,
  equipment = false,
  enemy = false,
  abilityActiveCardId,
  path,
  errors,
}: {
  library?: boolean
  /** Seção da habilidade: 2 Uso, 3 Números e custo, 4 Efeitos (REQ-231). */
  step: number
  value: typeof defaultAbilityConfig | null
  onChange: (value: typeof defaultAbilityConfig | null) => void
  mount?: boolean
  equipment?: boolean
  enemy?: boolean
  /** Id da carta, quando ela tem outra habilidade Contínua (devlog 184 do backend). */
  abilityActiveCardId?: string
  path: string
  errors: Errors
}) {
  const canAddBuff =
    equipment &&
    !enemy &&
    value?.form === 'targeted' &&
    value.target === 'self' &&
    value.timing === 'combat'
  const direct =
    value &&
    !enemy &&
    value.form !== 'passive' &&
    (value.timing !== 'outsideCombat' ||
      (value.target === 'self' &&
        value.power === null &&
        value.form !== 'channeled'))
  const combat = value?.timing !== 'outsideCombat'
  const passive = value?.form === 'passive'
  const preparing = Boolean(
    value &&
    mount &&
    value.form === 'targeted' &&
    value.target === 'self' &&
    value.timing === 'outsideCombat',
  )
  const activationKinds: GuidedAbilityActivation['kind'][] = []
  if (
    value &&
    direct &&
    (value.form !== 'continuous' ||
      value.duration === null ||
      value.duration.kind === 'immediate')
  ) {
    if (value.target === 'self') {
      activationKinds.push('heal', 'repairEquipment')
      if (preparing) activationKinds.push('gainGold')
    } else if (
      combat &&
      (value.target === 'opponent' || value.target === 'allOpponents')
    ) {
      activationKinds.push('effectDamage')
    }
  }
  const selfPassiveInCombat =
    !enemy && passive && combat && value?.target === 'self'
  const reactiveHealingElement = selfPassiveInCombat
    ? equipment
      ? 'fire'
      : mount
        ? 'water'
        : null
    : null
  const reactiveHealing =
    selfPassiveInCombat &&
    value.effects.some(
      ({ trigger, activation }) =>
        trigger?.kind === 'onElementDamageTaken' &&
        activation.some(({ kind }) => kind === 'heal'),
    )
  const selfReaction =
    value?.target === 'self' &&
    (passive || (value.form === 'continuous' && combat))
  const reactionKinds: (keyof typeof abilityTriggers)[] = []
  if (selfReaction) {
    if (!enemy) reactionKinds.push('onAbilityUsed')
    if (combat) reactionKinds.push('onElementDamageTaken')
    if (combat || !enemy) reactionKinds.push('onElementAbilityUsed')
  }
  if (
    value &&
    !enemy &&
    !passive &&
    combat &&
    value.element !== null &&
    value.power !== null &&
    (value.target === 'opponent' || value.target === 'allOpponents')
  ) {
    reactionKinds.push('onElementalAdvantageHit')
  }
  const advantageDamage =
    activationKinds.includes('effectDamage') &&
    reactionKinds.includes('onElementalAdvantageHit')
  const amplify = value?.amplify
  if (step === 2)
    return (
      <div className="ability-step">
        {!library && (
          <>
            <label>
              <input
                type="checkbox"
                checked={value !== null}
                onChange={(event) =>
                  onChange(event.target.checked ? defaultAbilityConfig : null)
                }
              />
              Habilidade executável
            </label>
            <StepperHelp
              label="Habilidade executável"
              help="Marcada: a habilidade passa a ter regras que o jogo executa (forma, alvo, ativação), configuradas abaixo. Desmarcada: ela é só texto na carta e o jogo não faz nada ao usá-la. Exemplo: “Golpe” executável causa o dano sozinha."
            />
          </>
        )}
        {value && (
          <>
            <HelpedInput
              aria-describedby={errors.describedBy('id')}
              label="Identificador da habilidade"
              help="Nome interno único da habilidade, sem espaços. O jogo o usa para reconhecer a habilidade. Exemplo: “golpe-flamejante”."
              value={value.id}
              onChange={(event) =>
                onChange({ ...value, id: event.target.value })
              }
            />
            {library && errors.errorText('id')}
            <Choices
              issue={library ? { errors, path: 'form' } : undefined}
              label="Forma"
              help="Como a habilidade atinge o alvo. A forma define o acerto, o dano e se ela precisa de ativação."
              explanations={abilityOptionHelp.form}
              value={value.form}
              choices={abilityFormChoices}
              onChange={(form) =>
                onChange({
                  ...value,
                  form,
                  ...(form === 'passive' && value.amplify && { amplify: null }),
                  channel:
                    form === 'channeled'
                      ? { chargesRequired: 1, releaseForm: 'targeted' }
                      : null,
                  duration:
                    form === 'continuous'
                      ? { kind: 'forOwnCombatTurns', turns: 1 }
                      : null,
                })
              }
            />
            {value.channel && (
              <>
                <HelpedInput
                  aria-describedby={
                    library
                      ? errors.describedBy('channel.chargesRequired')
                      : undefined
                  }
                  label="Cargas necessárias"
                  help="Quantas vezes a habilidade precisa ser usada para carregar antes de disparar (README 17.4). Exemplo: 2."
                  type="number"
                  min={1}
                  value={value.channel.chargesRequired}
                  onChange={(event) => {
                    if (event.target.value !== '' && value.channel)
                      onChange({
                        ...value,
                        channel: {
                          ...value.channel,
                          chargesRequired: event.target.valueAsNumber,
                        },
                      })
                  }}
                />
                {library && errors.errorText('channel.chargesRequired')}
                <Choices
                  issue={
                    library
                      ? { errors, path: 'channel.releaseForm' }
                      : undefined
                  }
                  label="Forma de liberação"
                  help="Forma que a habilidade assume ao disparar a carga final."
                  value={value.channel.releaseForm}
                  choices={[
                    ['targeted', 'Direcionada'],
                    ['projectile', 'Projétil'],
                    ['area', 'Área'],
                  ]}
                  onChange={(releaseForm) => {
                    if (value.channel)
                      onChange({
                        ...value,
                        channel: { ...value.channel, releaseForm },
                      })
                  }}
                />
              </>
            )}
            <Choices
              issue={library ? { errors, path: 'target' } : undefined}
              label="Alvo"
              help="Quem a habilidade afeta ao ser usada."
              explanations={abilityOptionHelp.target}
              value={value.target}
              choices={abilityTargetChoices}
              onChange={(target) => onChange({ ...value, target })}
            />
            <Choices
              issue={library ? { errors, path: 'timing' } : undefined}
              label="Momento de uso"
              help="Quando a habilidade pode ser usada: no combate, fora dele ou nos dois."
              explanations={abilityOptionHelp.timing}
              value={value.timing}
              choices={abilityTimingChoices}
              onChange={(timing) => onChange({ ...value, timing })}
            />
            {value.form === 'continuous' && (
              <ContinuousDurationFields
                value={value.duration}
                onChange={(duration) => onChange({ ...value, duration })}
              />
            )}
          </>
        )}
      </div>
    )
  if (step === 3)
    return value ? (
      <div className="ability-step">
        <HelpedInput
          aria-describedby={library ? errors.describedBy('power') : undefined}
          label="Poder"
          help="Valor somado ao Ataque quando a habilidade causa dano (README 17.1). Exemplo: 40."
          type="number"
          min={0}
          value={value.power ?? ''}
          onChange={(event) =>
            onChange({
              ...value,
              power:
                event.target.value === '' ? null : event.target.valueAsNumber,
            })
          }
        />
        {library && errors.errorText('power')}
        {(
          [
            [
              'cooldown',
              'Recarga',
              0,
              'Quantos turnos de combate do usuário é preciso esperar para usar a habilidade de novo; 0 permite usar no turno seguinte (README 17.1). Exemplo: 1.',
            ],
            [
              'usesPerTurn',
              'Usos por turno',
              1,
              'Quantas vezes a habilidade pode ser usada por turno de combate; o padrão é 1 (README 17.2). Exemplo: 1.',
            ],
          ] as const
        ).map(([key, label, min, help]) => (
          <div key={key}>
            <HelpedInput
              aria-describedby={library ? errors.describedBy(key) : undefined}
              label={label}
              help={help}
              type="number"
              min={min}
              value={value[key]}
              onChange={(event) => {
                if (event.target.value !== '')
                  onChange({ ...value, [key]: event.target.valueAsNumber })
              }}
            />
            {library && errors.errorText(key)}
          </div>
        ))}
        <Choices
          issue={library ? { errors, path: 'element' } : undefined}
          label="Elemento"
          help="Elemento da habilidade, se tiver. Define a efetividade contra o elemento do inimigo."
          explanations={abilityOptionHelp.element}
          value={value.element ?? ''}
          choices={[
            ['', 'Sem elemento'],
            ...elementSchema.options.map((element): Choice<typeof element> => [
              element,
              elementLabels[element],
            ]),
          ]}
          onChange={(element) =>
            onChange({ ...value, element: element || null })
          }
        />
        <EffectPartControl
          label="Custo da habilidade"
          abilityCost={value.form !== 'passive'}
          part="cost"
          source="equipment"
          value={value.cost}
          onChange={(cost) => onChange({ ...value, cost: cost as Cost[] })}
          path={`${path}.cost`}
          errors={errors}
        />
        {(equipment || mount) && !enemy && !passive && (
          <AmplifyFields
            path={path + '.amplify'}
            errors={errors}
            value={amplify}
            onChange={(next) => onChange({ ...value, amplify: next })}
          >
            {amplify && (
              <>
                <p>
                  Informe Poder na habilidade para ganhar Poder por unidade ou
                  adicione um efeito por unidade.
                </p>
                <AbilityActivationFields
                  effects={amplify.effectsPerUnit}
                  kinds={activationKinds}
                  reactiveHealing={false}
                  reactiveHealingElement={null}
                  advantageDamage={false}
                  canAddAdvantageDamage={false}
                  preparing={preparing}
                  path={path + '.amplify.effectsPerUnit'}
                  errors={errors}
                  onChange={(effectsPerUnit) =>
                    onChange({
                      ...value,
                      amplify: { ...amplify, effectsPerUnit },
                    })
                  }
                />
                {equipment &&
                  value.form === 'targeted' &&
                  value.target === 'self' &&
                  combat && (
                    <GuidedBuffFields
                      effects={amplify.effectsPerUnit}
                      path={path + '.amplify.effectsPerUnit'}
                      abilityActiveCardId={abilityActiveCardId}
                      errors={errors}
                      onChange={(effectsPerUnit) =>
                        onChange({
                          ...value,
                          amplify: { ...amplify, effectsPerUnit },
                        })
                      }
                    />
                  )}
              </>
            )}
          </AmplifyFields>
        )}
      </div>
    ) : (
      <p>
        Marque “Habilidade executável” na seção Uso para configurar números e
        custo.
      </p>
    )
  return value ? (
    <div className="ability-step">
      <p className="lab-field-help">
        Os efeitos disponíveis dependem da forma, do alvo e do momento de uso
        escolhidos na seção Uso.
      </p>
      {(activationKinds.length > 0 ||
        reactiveHealing ||
        reactiveHealingElement) && (
        <AbilityActivationFields
          effects={value.effects}
          kinds={activationKinds}
          reactiveHealing={reactiveHealing}
          reactiveHealingElement={reactiveHealingElement}
          advantageDamage={advantageDamage}
          canAddAdvantageDamage={
            advantageDamage &&
            value.form === 'area' &&
            value.target === 'allOpponents'
          }
          preparing={preparing}
          path={`${path}.effects`}
          errors={errors}
          onChange={(effects) => onChange({ ...value, effects })}
        />
      )}
      {(canAddBuff ||
        (library && value.effects.some((effect) => guidedBuff(effect)))) && (
        <GuidedBuffFields
          canAdd={canAddBuff}
          effects={value.effects}
          path={`${path}.effects`}
          abilityActiveCardId={
            library && value.form !== 'continuous' ? null : abilityActiveCardId
          }
          errors={errors}
          onChange={(effects) => onChange({ ...value, effects })}
        />
      )}
      {enemy && passive && combat && value.target === 'self' && (
        <>
          <ForbidBoostField
            effects={value.effects}
            path={`${path}.effects`}
            errors={errors}
            onChange={(effects) => onChange({ ...value, effects })}
          />
          <GuidedDefenseFields
            initialTrigger={{ kind: 'whileEnemyCount', count: 1, op: 'eq' }}
            title="Defesa por contagem de inimigos vivos"
            help="O bônus vale enquanto a contagem satisfizer a comparação. O próprio inimigo conta enquanto estiver vivo."
            effects={value.effects}
            path={`${path}.effects`}
            errors={errors}
            onChange={(effects) => onChange({ ...value, effects })}
          />
          <GuidedDefenseFields
            initialTrigger={{ kind: 'whileUsedAbilitiesSameElement' }}
            title="Defesa por histórico elemental"
            help="O bônus começa após o primeiro uso elemental deste inimigo no combate. Um uso sem elemento ou de outro elemento desativa a condição."
            effects={value.effects}
            path={`${path}.effects`}
            errors={errors}
            onChange={(effects) => onChange({ ...value, effects })}
          />
        </>
      )}
      {direct && value.effects.some(({ trigger }) => trigger === null) && (
        <fieldset>
          <legend>Custos por efeito</legend>
          <p className="lab-field-help">
            Estes custos são pagos separadamente do custo da habilidade. Se o
            pagamento falhar, o efeito correspondente é omitido.
          </p>
          {value.effects.map(
            (effect, index) =>
              effect.trigger === null && (
                <AbilityEffectCosts
                  key={index}
                  effect={effect}
                  index={index}
                  path={`${path}.effects.${index}.cost`}
                  errors={errors}
                  onChange={(cost) =>
                    onChange({
                      ...value,
                      effects: value.effects.map((entry, i) =>
                        i === index ? { ...entry, cost } : entry,
                      ),
                    })
                  }
                />
              ),
          )}
        </fieldset>
      )}
      {value.effects.map((effect, index) => {
        // O gatilho deste efeito é fixo (FEAT-59).
        if (effect.activation.some(isForbidBoost)) return null
        const kinds = [...reactionKinds]
        if (
          combat &&
          (enemy ? passive : selfReaction) &&
          effect.cost.length === 0 &&
          effect.activation.some(
            ({ kind }) =>
              kind === 'modifierFlat' ||
              kind === 'modifierPercent' ||
              (enemy && kind === 'enemyModifierFlat'),
          )
        ) {
          kinds.push('whileEnemyCount', 'whileUsedAbilitiesSameElement')
        }
        if (kinds.length === 0 && effect.trigger === null) return null
        return (
          <AbilityEffectTrigger
            key={index}
            effect={effect}
            index={index}
            kinds={kinds}
            path={`${path}.effects.${index}.trigger`}
            errors={errors}
            onChange={(trigger) =>
              onChange({
                ...value,
                effects: value.effects.map((entry, i) =>
                  i === index
                    ? syncGuidedDefenseText(entry, {
                        ...entry,
                        trigger,
                      })
                    : entry,
                ),
              })
            }
          />
        )
      })}
      <p>
        Use a importação JSON para configurar outros dados de efeitos, duração e
        restrições de classe.
      </p>
    </div>
  ) : (
    <p>
      Marque “Habilidade executável” na seção Uso para configurar os efeitos.
    </p>
  )
}
