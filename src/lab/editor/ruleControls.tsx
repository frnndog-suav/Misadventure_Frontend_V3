import { useId } from 'react'
import { elementSchema } from '../../api/catalog'
import {
  activationSchema,
  costSchema,
  durationSchema,
  triggerSchema,
  paymentCostKindSchema,
} from '../../api/effects'
import type { Activation, Effect } from '../../api/effects'
import { attributeSchema } from '../../api/vocabulary'
import { elementLabels } from '../../ui/labels'
import { termCatalog } from '../../ui/terms'
import { RuleField } from './eventRuleControls'
import { initialValue } from './ruleFieldDefaults'
import type { Errors } from './formHelpers'
import { defaultAbilityConfig } from './cardFormValues'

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

function Choices<T extends string>({
  label,
  choices,
  value,
  onChange,
  help,
}: {
  label: string
  choices: readonly Choice<T>[]
  value: string
  onChange: (value: T) => void
  help?: string
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        aria-describedby={help ? `${id}-help` : undefined}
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
      {help && (
        <p id={`${id}-help`} className="lab-field-help">
          {help}
        </p>
      )}
    </div>
  )
}

const basicParts = {
  trigger: [
    ['none', 'Sem gatilho'],
    ['onAbilityUsed', 'Ao usar habilidade'],
    ['onElementAbilityUsed', 'Ao usar habilidade de um elemento'],
    ['onCombatFleeAttempt', 'Ao tentar fugir'],
    ['onEnemyDefeated', 'Ao derrotar inimigos'],
    ['onEnemyCategoryDefeated', 'Ao derrotar inimigo de uma categoria'],
    ['onElementDamageTaken', 'Ao receber dano elemental'],
    ['onElementalAdvantageHit', 'Ao acertar com vantagem elemental'],
    [
      'onAttackedByEnemyBehavior',
      'Ao sofrer ataque de inimigo com um comportamento',
    ],
  ],
  cost: [
    ['none', 'Sem custo'],
    ['consumeSelf', 'Consumir a carta'],
    ['spendVigor', 'Gastar vigor'],
    ['payGold', 'Pagar ouro'],
    ['donateLife', 'Doar vida'],
    ['reducePeak', 'Reduzir o Pico'],
    ['discardFromHand', 'Descartar cartas da mão'],
  ],
  activation: [
    ['none', 'Sem ativação'],
    ['heal', 'Recuperar vida'],
    ['gainGold', 'Ganhar ouro'],
    ['restoreVigor', 'Recuperar vigor'],
    ['modifierFlat', 'Alterar modificador'],
    ['restrictPayment', 'Restringir pagamentos'],
    ['loseGold', 'Perder ouro'],
    ['loseLife', 'Perder vida'],
    ['gainPeak', 'Ganhar Pico'],
    ['drawCards', 'Comprar cartas de atributo'],
    ['modifierPercent', 'Alterar modificadores em porcentagem'],
    ['keepPeakOnKnockout', 'Preservar Pico no nocaute'],
    ['removeBuffs', 'Remover bônus próprios'],
    ['removeDebuffs', 'Remover penalidades próprias'],
    ['loseMount', 'Perder a montaria'],
    ['forbidTrade', 'Impedir comércio'],
    ['fleeTargetOverride', 'Fixar alvo de fuga'],
    ['fleeTargetModifier', 'Alterar alvo de fuga'],
    ['diceResultModifier', 'Alterar resultado do dado'],
  ],
  duration: [
    ['immediate', 'Imediata'],
    ['whileSourceActive', 'Enquanto a carta estiver ativa'],
    ['forOwnTurns', 'Por turnos próprios'],
    ['forRounds', 'Por rodadas'],
    ['infinite', 'Indefinida'],
    ['untilEndOfTurn', 'Até o fim da vez'],
    ['untilStartOfNextTurn', 'Até o início da próxima vez'],
    ['untilEndOfRound', 'Até o fim da rodada'],
    ['untilLeaveZone', 'Até sair da zona'],
    ['untilPartyEnd', 'Até o fim da partida'],
    ['untilKnockout', 'Até o nocaute'],
    ['untilEventEnd', 'Até o fim do evento'],
    ['untilEventPhaseEnd', 'Até o fim da fase do evento'],
  ],
} as const

type Part = keyof typeof basicParts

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
  path,
  errors,
}: EffectControlProps) {
  const list = part === 'cost' || part === 'activation'
  const entries: unknown[] = list && Array.isArray(value) ? value : [value]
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
    if (kind === 'loseMount') return activated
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
        return (
          <div key={index}>
            <Choices
              label={`Tipo de ${label.toLowerCase()}${index ? ` ${index + 1}` : ''}`}
              value={known ? kind : 'legacy'}
              choices={
                known
                  ? choices
                  : [
                      ['legacy', `Configuração do arquivo (${kind})`],
                      ...choices,
                    ]
              }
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
            ) : (
              option &&
              known &&
              kind !== 'removeBuffs' &&
              kind !== 'removeDebuffs' && (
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
              )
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
function MountHealingFields({
  effects,
  onChange,
}: {
  effects: Effect[]
  onChange: (effects: Effect[]) => void
}) {
  const helpId = useId()
  return (
    <fieldset aria-describedby={helpId}>
      <legend>Cura em Preparar</legend>
      <p id={helpId}>
        Recupera vida do próprio usuário fora de combate, até o máximo de vida.
        A cura é imediata e sem marca.
      </p>
      {effects.map((effect, index) => (
        <div key={index}>
          <p>{effect.text}</p>
          {effect.trigger === null &&
            effect.duration.kind === 'immediate' &&
            effect.mark === null &&
            effect.activation.map((activation, activationIndex) =>
              activation.kind === 'heal' ? (
                <label key={activationIndex}>
                  Pontos de vida da cura {index + 1}.{activationIndex + 1}
                  <input
                    type="number"
                    step="any"
                    value={activation.amount ?? ''}
                    onChange={(event) => {
                      const updated = [...effects]
                      const activations = [...effect.activation]
                      activations[activationIndex] = {
                        ...activation,
                        amount: event.target.valueAsNumber,
                      }
                      updated[index] = { ...effect, activation: activations }
                      onChange(updated)
                    }}
                  />
                </label>
              ) : null,
            )}
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([
            ...effects,
            {
              text: 'Recupera pontos de vida.',
              trigger: null,
              cost: [],
              activation: [{ kind: 'heal', amount: 1 }],
              duration: { kind: 'immediate' },
              mark: null,
            },
          ])
        }
      >
        Adicionar cura imediata
      </button>
    </fieldset>
  )
}

export function AbilityControls({
  value,
  onChange,
  mount = false,
}: {
  value: typeof defaultAbilityConfig | null
  onChange: (value: typeof defaultAbilityConfig | null) => void
  mount?: boolean
}) {
  return (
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
      {value && (
        <>
          <label>
            Identificador da habilidade
            <input
              value={value.id}
              onChange={(event) =>
                onChange({ ...value, id: event.target.value })
              }
            />
          </label>
          <Choices
            label="Forma"
            value={value.form}
            choices={[
              ['targeted', 'Direcionada'],
              ['projectile', 'Projétil'],
              ['area', 'Área'],
              ['continuous', 'Contínua'],
              ['channeled', 'Canalizada'],
              ['passive', 'Passiva'],
            ]}
            onChange={(form) =>
              onChange({
                ...value,
                form,
                channel:
                  form === 'channeled'
                    ? { chargesRequired: 1, releaseForm: 'targeted' }
                    : null,
              })
            }
          />
          <Choices
            label="Alvo"
            value={value.target}
            choices={[
              ['self', 'Próprio usuário'],
              ['opponent', 'Oponente'],
              ['ally', 'Aliado'],
              ['allOpponents', 'Todos os oponentes'],
            ]}
            onChange={(target) => onChange({ ...value, target })}
          />
          <Choices
            label="Momento de uso"
            value={value.timing}
            choices={[
              ['combat', 'Em combate'],
              ['outsideCombat', 'Fora de combate'],
              ['both', 'A qualquer momento'],
            ]}
            onChange={(timing) => onChange({ ...value, timing })}
          />
          {mount &&
            value.form === 'targeted' &&
            value.target === 'self' &&
            value.timing === 'outsideCombat' && (
              <MountHealingFields
                effects={value.effects}
                onChange={(effects) => onChange({ ...value, effects })}
              />
            )}
          <Choices
            label="Elemento"
            value={value.element ?? ''}
            choices={[
              ['', 'Sem elemento'],
              ...elementSchema.options.map(
                (element): Choice<typeof element> => [
                  element,
                  elementLabels[element],
                ],
              ),
            ]}
            onChange={(element) =>
              onChange({ ...value, element: element || null })
            }
          />
          <label>
            Poder
            <input
              type="number"
              min={0}
              value={value.power ?? ''}
              onChange={(event) =>
                onChange({
                  ...value,
                  power:
                    event.target.value === ''
                      ? null
                      : event.target.valueAsNumber,
                })
              }
            />
          </label>
          {(
            [
              ['cooldown', 'Recarga', 0],
              ['usesPerTurn', 'Usos por turno', 1],
            ] as const
          ).map(([key, label, min]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                min={min}
                value={value[key]}
                onChange={(event) => {
                  if (event.target.value !== '')
                    onChange({ ...value, [key]: event.target.valueAsNumber })
                }}
              />
            </label>
          ))}
          {value.channel && (
            <>
              <label>
                Cargas necessárias
                <input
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
              </label>
              <Choices
                label="Forma de liberação"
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
          <p>
            Use a importação JSON para configurar custos, efeitos, duração e
            restrições de classe.
          </p>
        </>
      )}
    </>
  )
}
