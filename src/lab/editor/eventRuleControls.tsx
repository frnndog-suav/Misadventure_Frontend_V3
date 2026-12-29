import { z } from 'zod'
import { activationSchema, durationSchema } from '../../api/effects'
import { AnySymbolIcon } from '../../ui/AnySymbolIcon'
import type { Activation } from '../../api/effects'
import {
  eventOutcomeSchema,
  eventRequirementSchema,
} from '../../api/randomEvents'
import { ListField, SelectField, TableField, TextField } from './CardForm'
import { GuidedList } from './GuidedList'
import { StepSection, type StepperStep } from '../../ui/StepperModal'
import { initialValue } from './ruleFieldDefaults'
import type { Errors } from './formHelpers'
import { PaymentRestrictionFields, zoneDurationHelp } from './ruleControls'
import {
  questRewardFieldHelp,
  questRewardTypeHelp,
  questRewardsHelp,
} from './questHelp'

const labels: Record<string, string> = {
  head: 'Cabeça',
  torso: 'Torso',
  legs: 'Pernas',
  feet: 'Pés',
  cape: 'Capa',
  weapon: 'Arma',
  shield: 'Escudo',
  accessory: 'Acessório',
  attributes: 'Entregar símbolos de atributo',
  minimum: 'Verificar um mínimo',
  discardFromHand: 'Descartar cartas da mão',
  discardHandDownTo: 'Reduzir a mão até um limite',
  discardWholeHand: 'Descartar toda a mão',
  donateLife: 'Doar vida',
  payGold: 'Pagar ouro',
  spendVigor: 'Gastar Vigor',
  abandonEquipment: 'Abandonar equipamento',
  offerResources: 'Oferecer recursos',
  manipulateAttributeCards: 'Mover cartas de atributo',
  drawRewards: 'Comprar recompensas',
  searchReward: 'Buscar recompensa por ID',
  grantReward: 'Conceder cópias de uma carta',
  effect: 'Aplicar efeito',
  id: 'Identificador do requisito',
  cardId: 'ID da carta',
  amount: 'Valor',
  stat: 'Estatística',
  value: 'Valor mínimo',
  peak: 'Pico',
  element: 'Elemento',
  tags: 'Etiquetas da carta',
  minusHandCount: 'Subtrair o número de cartas na mão',
  vigor: 'Vigor',
  specific: 'Símbolos específicos',
  any: 'Símbolos quaisquer',
  count: 'Quantidade',
  constraint: 'Combinação',
  requirements: 'Cartas exigidas',
  random: 'Seleção aleatória',
  leave: 'Cartas que ficam na mão',
  excludeAttributes: 'Atributos excluídos',
  slots: 'Espaços elegíveis',
  excludeSlots: 'Espaços excluídos',
  exclude: 'Recursos excluídos',
  attribute: 'Atributo',
  resource: 'ID do recurso',
  copies: 'Cópias',
  activation: 'Ativações',
  duration: 'Duração',
  mark: 'Marcação',
  mode: 'Operação',
  base: 'Base de cálculo',
  multiplier: 'Multiplicador',
  phase: 'Fase do evento',
  immediate: 'Imediata',
  whileSourceActive: 'Enquanto a origem estiver ativa',
  infinite: 'Indefinida',
  forOwnTurns: 'Por vezes próprias',
  forRounds: 'Por rodadas',
  untilLeaveZone: 'Até sair da zona',
  whileInThisZone: 'Enquanto estiver nesta zona',
  restrictPayment: 'Restringir pagamentos',
  untilPartyEnd: 'Até o grupo se desfazer',
  untilEndOfTurn: 'Até o fim da vez',
  untilStartOfNextTurn: 'Até o início da próxima vez',
  untilEndOfRound: 'Até o fim da rodada',
  untilEventPhaseEnd: 'Até o fim da fase',
  untilEventEnd: 'Até o fim do evento',
  turns: 'Vezes',
  rounds: 'Rodadas',
  gainGold: 'Ganhar ouro',
  loseGold: 'Perder ouro',
  heal: 'Curar',
  loseLife: 'Perder vida',
  gainPeak: 'Ganhar Pico',
  restoreVigor: 'Restaurar Vigor',
  drawCards: 'Comprar cartas de atributo',
  modifierFlat: 'Alterar modificadores em pontos',
  modifierPercent: 'Alterar modificadores em porcentagem',
  removeDebuffs: 'Remover penalidades',
  removeBuffs: 'Remover bônus',
  changes: 'Modificadores alterados',
  modifier: 'Modificador',
  percent: 'Porcentagem',
  none: 'Sem restrição',
  distinct: 'Diferentes',
  same: 'Iguais',
  self: 'Próprio jogador',
  strength: 'Força',
  dexterity: 'Destreza',
  constitution: 'Constituição',
  intelligence: 'Inteligência',
  wisdom: 'Sabedoria',
  charisma: 'Carisma',
  attack: 'Ataque',
  defense: 'Defesa',
  dodge: 'Esquiva',
  power: 'Poder',
  celerity: 'Celeridade',
  halfHealth: 'Metade da vida',
  halfGold: 'Metade do ouro',
  halfVigor: 'Metade do Vigor',
  allVigor: 'Todo o Vigor',
  highestModifier: 'Maior modificador',
  lowestModifier: 'Menor modificador',
  endurance: 'Resistência',
  spirit: 'Espírito',
  sanity: 'Sanidade',
  luck: 'Sorte',
  accuracy: 'Precisão',
  evasion: 'Esquiva',
  piercing: 'Perfuração',
  reflection: 'Reflexão',
  equipmentInUseCount: 'Equipamentos em uso',
  equipmentInInventoryCount: 'Equipamentos no inventário',
  resourcesInInventoryCount: 'Recursos no inventário',
  relicsAndDocumentsInInventoryCount: 'Relíquias e documentos no inventário',
  attributeDiscardCount: 'Cartas no descarte de atributos',
  millTop: 'Descartar do topo',
  millBottom: 'Descartar do fundo',
  reshuffleDiscard: 'Reembaralhar o descarte',
  reshuffleHand: 'Reembaralhar a mão',
  handToTop: 'Mover da mão para o topo',
  handToBottom: 'Mover da mão para o fundo',
  target: 'Alvo',
  allyInZone: 'Aliado na zona',
  enemy: 'Inimigo',
  revealEnemyInfo: 'Revelar informação do inimigo',
  forbidAttackBoost: 'Impedir Reforço',
  info: 'Informação revelada',
  allEnemies: 'Todos os inimigos',
  modifiers: 'Modificadores',
  abilities: 'Habilidades',
  phases: 'Fases',
  buff: 'Bônus',
  debuff: 'Penalidade',
  anticipation: 'Antecipação',
  encounter: 'Encontro',
  success: 'Êxito',
  setback: 'Revés',
}

const requirementHelp: Record<string, string> = {
  attributes:
    'Os símbolos específicos são alocados primeiro. Os restantes podem contar como símbolos quaisquer.',
  minimum: 'Verifica o valor efetivo sem gastar a estatística.',
  discardFromHand:
    'Descarta cartas que atendem aos atributos e à combinação escolhidos.',
  discardHandDownTo: 'Descarta até deixar a quantidade indicada na mão.',
  discardWholeHand: 'Descarta toda a mão se ela atender ao mínimo.',
  donateLife: 'Reduz os pontos de vida do jogador que paga.',
  payGold: 'Desconta o valor da bolsa do jogador que paga.',
  spendVigor: 'Desconta o valor do Vigor do jogador que paga.',
  abandonEquipment: 'Entrega equipamentos dos espaços selecionados.',
  offerResources: 'Entrega os recursos indicados no requisito.',
  manipulateAttributeCards:
    'Move cartas entre mão, baralho e descarte conforme a operação.',
}

const stepHelp: Record<string, string> = {
  effect:
    'Aplica as ativações na ordem indicada, com a duração e a marcação do efeito.',
  drawRewards: 'Compra cartas do baralho de recompensas aplicável ao evento.',
  searchReward: 'Busca a carta indicada no baralho de recompensas.',
  grantReward: 'Concede a quantidade indicada da carta pelo ID.',
}

const emptyChoiceHelp =
  'Escolha uma opção para ver o que ela faz e quais campos ela pede.'

const eventActivations = new Set([
  'restrictPayment',
  'gainGold',
  'loseGold',
  'heal',
  'loseLife',
  'gainPeak',
  'restoreVigor',
  'modifierFlat',
  'modifierPercent',
  'drawCards',
  'removeDebuffs',
  'removeBuffs',
])
const eventDurations = new Set([
  'whileInThisZone',
  'immediate',
  'forOwnTurns',
  'forRounds',
  'untilLeaveZone',
  'untilEventPhaseEnd',
  'untilEventEnd',
  'whileSourceActive',
  'infinite',
  'untilEndOfTurn',
  'untilStartOfNextTurn',
  'untilEndOfRound',
  'untilPartyEnd',
])
const combatDurations = new Set([
  'immediate',
  'whileInThisZone',
  'untilEndOfTurn',
  'untilStartOfNextTurn',
  'forOwnTurns',
  'untilEndOfRound',
  'forRounds',
  'untilLeaveZone',
  'untilPartyEnd',
])
const persistentActivations = new Set([
  'restrictPayment',
  'modifierFlat',
  'modifierPercent',
])
const outcomeEffectSchema =
  eventOutcomeSchema.shape.steps.element.options[0].shape.effect
const outcomeStepSchema = eventOutcomeSchema.shape.steps.element
const questRewardHelp: Record<string, string> = {
  effect: 'Concede ouro ou Pico com duração imediata e sem marca.',
  gainGold: 'Concede ouro ao finalizar a missão, até o limite da bolsa.',
  gainPeak:
    'A soma dos ganhos explícitos de Pico substitui o ganho padrão da missão.',
}

/** "?" de um campo complementar da recompensa de missão (REQ-233). */
function questFieldHelp(quest: boolean | undefined, path: string) {
  return quest ? questRewardFieldHelp[path.split('.').at(-1) ?? ''] : undefined
}

function localized(key: string) {
  return labels[key] ?? key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
}

function asFields(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function variants(schema: z.ZodUnion): z.ZodType[] {
  return schema.options.flatMap((option) => {
    if (option instanceof z.ZodEnum)
      return option.options.map((key) => z.literal(String(key)))
    return option instanceof z.ZodType ? [option] : []
  })
}

function variantKey(schema: z.ZodType, discriminator: string | undefined) {
  if (schema instanceof z.ZodObject && discriminator)
    return variantKey(schema.shape[discriminator], undefined)
  if (schema instanceof z.ZodLiteral) return String(schema.value)
  return schema.type
}

type FieldProps = {
  schema: z.ZodType
  value: unknown
  set: (value: unknown) => void
  label: string
  path: string
  errors: Errors
  allowHeal?: boolean
  combat?: boolean
  quest?: boolean
  combatEffect?: Record<string, unknown>
}

function UnionControl({
  schema,
  value,
  set,
  label,
  path,
  errors,
  allowHeal,
  combat,
  quest,
  combatEffect,
  part,
}: FieldProps & {
  schema: z.ZodUnion
  /** Só o seletor do tipo ("type") ou só os campos dele ("fields"), para o modal em etapas (REQ-251). */
  part?: 'type' | 'fields'
}) {
  const showSelect = part !== 'fields'
  const showFields = part !== 'type'
  const discriminator =
    schema instanceof z.ZodDiscriminatedUnion
      ? schema.def.discriminator
      : undefined
  const choices = variants(schema).map((option) => ({
    option,
    value: variantKey(option, discriminator),
  }))
  const current = discriminator
    ? choices.find(({ value: key }) => asFields(value)[discriminator] === key)
    : (choices.find(({ option }) => option.safeParse(value).success) ??
      choices.find(
        ({ option }) =>
          (option instanceof z.ZodNumber &&
            (typeof value === 'number' || typeof value === 'string')) ||
          (option instanceof z.ZodObject &&
            value !== null &&
            typeof value === 'object'),
      ))
  function allowed(key: string) {
    if (schema === activationSchema) {
      if (quest) return key === 'gainGold' || key === 'gainPeak'
      if (!eventActivations.has(key) || (key === 'heal' && !allowHeal))
        return false
      if (combat && persistentActivations.has(key)) {
        const duration = asFields(combatEffect?.duration).kind
        return key === 'restrictPayment'
          ? duration === 'whileInThisZone'
          : typeof duration === 'string' &&
              duration !== 'immediate' &&
              combatDurations.has(duration)
      }
    }
    if (combat && path.endsWith('.mark') && key === 'null') return false
    if (schema === durationSchema) {
      if (!combat) return eventDurations.has(key)
      if (!combatDurations.has(key)) return false
      const activations: unknown[] = Array.isArray(combatEffect?.activation)
        ? combatEffect.activation
        : []
      const kinds = activations.map((item) => String(asFields(item).kind))
      if (kinds.includes('restrictPayment')) return key === 'whileInThisZone'
      if (key === 'immediate')
        return !kinds.some((kind) => persistentActivations.has(kind))
    }
    return true
  }
  const effect = asFields(asFields(value).effect)
  const legacyQuestEffect =
    quest &&
    schema === outcomeStepSchema &&
    current?.value === 'effect' &&
    (asFields(effect.duration).kind !== 'immediate' || effect.mark !== null)
  const questHelp =
    quest && current && !legacyQuestEffect
      ? questRewardHelp[current.value]
      : undefined
  const select = (
    <SelectField
      label={label}
      errors={errors}
      path={discriminator ? `${path}.${discriminator}` : path}
      value={current?.value ?? ''}
      emptyLabel={
        combat &&
        current &&
        (schema === durationSchema || path.endsWith('.mark'))
          ? null
          : undefined
      }
      options={choices
        .filter(({ value }) => allowed(value) || value === current?.value)
        .map(({ value }) => ({
          value,
          label:
            { number: 'Valor fixo', object: 'Fórmula', null: 'Sem valor' }[
              value
            ] ?? localized(value),
        }))}
      onChange={(key) => {
        const option = choices.find((choice) => choice.value === key)?.option
        set(
          option instanceof z.ZodNumber
            ? 0
            : option instanceof z.ZodNull
              ? null
              : option
                ? initialValue(option)
                : undefined,
        )
      }}
      explanations={
        quest && schema === outcomeStepSchema ? questRewardTypeHelp : undefined
      }
      help={
        quest && schema === outcomeStepSchema
          ? questRewardFieldHelp.type
          : schema === eventRequirementSchema
            ? current
              ? requirementHelp[current.value]
              : emptyChoiceHelp
            : schema === durationSchema
              ? current?.value === 'whileInThisZone'
                ? zoneDurationHelp
                : combat
                  ? 'A duração determina a marca e as ativações disponíveis neste efeito.'
                  : 'Define por quanto tempo o efeito atua. Imediata aplica a ação uma vez; as demais mantêm o efeito até o prazo escolhido terminar.'
              : (questHelp ??
                (discriminator === 'type' && !legacyQuestEffect
                  ? current
                    ? stepHelp[current.value]
                    : emptyChoiceHelp
                  : discriminator
                    ? undefined
                    : 'Escolha como o valor é definido: valor fixo, fórmula ou sem valor, conforme as opções oferecidas.'))
      }
    />
  )
  if (
    legacyQuestEffect ||
    ((combat || quest) && current && !allowed(current.value))
  )
    return (
      <>
        {showSelect && select}
        <p>
          Configuração legada preservada. Selecione outra opção para
          substituí-la.
        </p>
        {errors.errorText(path, true)}
      </>
    )
  if (
    !current ||
    current.option instanceof z.ZodLiteral ||
    current.option instanceof z.ZodNull
  )
    return showSelect ? select : null
  return (
    <>
      {showSelect && select}
      {!showFields ? null : schema === activationSchema &&
        current.value === 'restrictPayment' ? (
        <>
          <PaymentRestrictionFields
            value={value as Extract<Activation, { kind: 'restrictPayment' }>}
            onChange={set}
          />
          {errors.errorText(path)}
          {errors.errorText(`${path}.costKinds`)}
          {errors.errorText(`${path}.attributes`)}
        </>
      ) : (
        <RuleField
          schema={current.option}
          value={value}
          set={set}
          path={path}
          errors={errors}
          label={current.option instanceof z.ZodNumber ? 'Valor fixo' : label}
          combat={combat}
          quest={quest}
          omit={
            schema === eventRequirementSchema
              ? ['kind', 'id', 'text']
              : discriminator
                ? [discriminator]
                : []
          }
        />
      )}
    </>
  )
}

export function RuleField({
  schema,
  value,
  set,
  label,
  path,
  errors,
  omit = [],
  allowBlank = false,
  fieldLabels,
  allowHeal,
  combat,
  quest,
  combatEffect,
}: FieldProps & {
  omit?: string[]
  allowBlank?: boolean
  fieldLabels?: Record<string, string>
}) {
  if (schema instanceof z.ZodUnion)
    return (
      <UnionControl
        schema={schema}
        value={value}
        set={set}
        label={label}
        path={path}
        errors={errors}
        allowHeal={allowHeal}
        combat={combat}
        quest={quest}
        combatEffect={combatEffect}
      />
    )
  if (schema instanceof z.ZodObject || schema instanceof z.ZodRecord) {
    const record = asFields(value)
    const immediateOutcome =
      schema === outcomeEffectSchema &&
      asFields(record.duration).kind === 'immediate' &&
      record.mark === null
    const immediateHeal =
      !combat &&
      !quest &&
      immediateOutcome &&
      Array.isArray(record.activation) &&
      record.activation.some(
        (activation: unknown) => asFields(activation).kind === 'heal',
      )
    const fields =
      schema instanceof z.ZodObject
        ? Object.entries<z.ZodType>(schema.shape)
        : schema.keyType instanceof z.ZodEnum
          ? schema.keyType.options.map((key): [string, z.ZodType] => [
              String(key),
              schema.valueType as z.ZodType,
            ])
          : []
    return (
      <>
        {immediateHeal && (
          <p>
            Cura imediata, sem marca, para o participante quando este passo é
            executado.
          </p>
        )}
        {fields
          .filter(
            ([key]) =>
              !omit.includes(key) &&
              !(
                quest &&
                schema === outcomeEffectSchema &&
                (key === 'duration' || key === 'mark')
              ) &&
              !(immediateHeal && (key === 'duration' || key === 'mark')) &&
              !(
                combat &&
                schema === outcomeEffectSchema &&
                key === 'mark' &&
                asFields(record.duration).kind === 'immediate' &&
                record.mark === null
              ),
          )
          .map(([key, field]) => (
            <RuleField
              key={key}
              schema={field}
              value={record[key]}
              set={(next) => {
                const updated = { ...record, [key]: next }
                if (schema instanceof z.ZodRecord && next === undefined)
                  delete updated[key]
                if (
                  combat &&
                  schema === outcomeEffectSchema &&
                  key === 'duration'
                ) {
                  updated.mark =
                    asFields(next).kind === 'immediate'
                      ? null
                      : (record.mark ?? 'buff')
                }
                set(updated)
              }}
              fieldLabels={fieldLabels}
              allowHeal={key === 'activation' && immediateOutcome && !combat}
              combat={combat}
              quest={quest}
              combatEffect={
                schema === outcomeEffectSchema ? record : combatEffect
              }
              allowBlank={schema instanceof z.ZodRecord}
              label={
                fieldLabels?.[key] ??
                (key === 'text' ? 'Descrição do efeito' : localized(key))
              }
              path={`${path}.${key}`}
              errors={errors}
            />
          ))}
      </>
    )
  }
  if (schema instanceof z.ZodArray)
    return (
      <ListField
        label={label}
        path={path}
        errors={errors}
        items={Array.isArray(value) ? (value as unknown[]) : []}
        newItem={() =>
          initialValue(schema.element as z.ZodType) ??
          (schema.element instanceof z.ZodUnion ? {} : '')
        }
        onChange={set}
        help={questFieldHelp(quest, path)}
        renderItem={(item, index, update) => (
          <RuleField
            schema={schema.element as z.ZodType}
            value={item}
            set={update}
            fieldLabels={fieldLabels}
            allowHeal={allowHeal}
            combat={combat}
            quest={quest}
            combatEffect={combatEffect}
            label={
              schema.element === activationSchema
                ? 'Tipo de ativação'
                : `${label} ${index + 1}`
            }
            path={`${path}.${index}`}
            errors={errors}
          />
        )}
      />
    )
  if (schema instanceof z.ZodEnum)
    return (
      <SelectField
        label={label}
        path={path}
        errors={errors}
        value={typeof value === 'string' ? value : ''}
        options={schema.options
          .map(String)
          .filter((key) => key !== 'perEnemy' || key === value)
          .filter(
            (key) =>
              !combat ||
              !path.endsWith('.target') ||
              key === 'self' ||
              key === value,
          )
          .map((key) => ({ value: key, label: localized(key) }))}
        help={
          label === 'Modificador'
            ? 'Escolha o valor do personagem que será alterado.'
            : 'Escolha a opção que se aplica a este campo.'
        }
        onChange={(next) => set(next || undefined)}
      />
    )
  if (schema instanceof z.ZodBoolean)
    return (
      <div>
        <label>
          <input
            type="checkbox"
            checked={value === true}
            aria-describedby={errors.describedBy(path)}
            onChange={(event) => set(event.target.checked)}
          />
          {label}
        </label>
        {errors.errorText(path)}
      </div>
    )
  if (schema instanceof z.ZodLiteral) return null
  // O registro parcial dos atributos usa valores opcionais.
  if (schema instanceof z.ZodOptional && schema.unwrap() instanceof z.ZodType)
    return (
      <RuleField
        schema={schema.unwrap() as z.ZodType}
        value={value}
        set={set}
        label={label}
        path={path}
        errors={errors}
        allowBlank
      />
    )
  const field = (
    <TextField
      label={label}
      path={path}
      errors={errors}
      multiline={path.endsWith('.text')}
      help={questFieldHelp(quest, path)}
      value={
        typeof value === 'string' || typeof value === 'number'
          ? String(value)
          : ''
      }
      onChange={(next) => {
        if (schema instanceof z.ZodNumber) {
          // Mantenha a entrada inválida visível para correção.
          const number = Number(next)
          set(
            next.trim() && Number.isFinite(number)
              ? number
              : allowBlank && next === ''
                ? undefined
                : next,
          )
        } else set(next)
      }}
    />
  )
  // REQ-246: o campo de símbolos quaisquer mostra o ícone com o valor atual.
  if (path.endsWith('.any') && schema instanceof z.ZodNumber)
    return (
      <div className="any-symbol-field">
        <AnySymbolIcon count={typeof value === 'number' ? value : 0} />
        {field}
      </div>
    )
  return field
}

/** Resumo de um passo de recompensa da missão, para a tabela (REQ-233). */
function rewardDetail(item: unknown): string {
  const step = asFields(item)
  switch (step.type) {
    case 'effect': {
      const activation = asFields(step.effect).activation
      return (Array.isArray(activation) ? activation : [])
        .map((entry) => {
          const { kind, amount } = asFields(entry)
          return [typeof kind === 'string' ? localized(kind) : '', amount]
            .filter((part) => part !== undefined && part !== '')
            .join(' ')
        })
        .join(', ')
    }
    case 'drawRewards':
      return String(step.count ?? '')
    case 'searchReward':
      return String(step.cardId ?? '')
    case 'grantReward':
      return `${String(step.cardId ?? '')} × ${String(step.copies ?? '')}`
    default:
      return ''
  }
}

const requirementSteps: readonly StepperStep[] = [
  { id: 'description', label: 'Descrição' },
  { id: 'configuration', label: 'Configuração' },
]
const outcomeSteps: readonly StepperStep[] = [
  { id: 'type', label: 'Tipo' },
  { id: 'configuration', label: 'Configuração' },
]
const identityKeys = new Set(['id', 'text', 'kind', 'type'])

function filled(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'object') return Object.keys(value).length > 0
  return true
}

/** Texto de um valor recebido, com os identificadores do contrato em pt-BR (só exibição, nada é calculado). */
function formatValue(value: unknown): string {
  if (typeof value === 'string') return labels[value] ?? value
  if (typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? 'sim' : 'não'
  if (Array.isArray(value))
    return value.map(formatValue).filter(Boolean).join(', ')
  const { kind, ...rest } = asFields(value)
  const parts = Object.entries(rest)
    .filter(([, field]) => filled(field))
    .map(([key, field]) =>
      typeof kind === 'string'
        ? `${localized(key)}: ${formatValue(field)}`
        : `${localized(key)} ${formatValue(field)}`,
    )
  if (typeof kind !== 'string') return parts.join(', ')
  return parts.length > 0
    ? `${formatValue(kind)} (${parts.join(', ')})`
    : formatValue(kind)
}

/** Campos preenchidos do requisito ou passo, como "rótulo: valor", para a coluna Detalhe e o resumo (REQ-251). */
function detailEntries(item: unknown): [string, string][] {
  const entries: [string, string][] = []
  for (const [key, value] of Object.entries(asFields(item))) {
    if (identityKeys.has(key) || !filled(value)) continue
    if (key === 'effect') {
      for (const [field, inner] of Object.entries(asFields(value)))
        if (filled(inner))
          entries.push([
            field === 'text' ? 'Descrição do efeito' : localized(field),
            formatValue(inner),
          ])
      continue
    }
    entries.push([localized(key), formatValue(value)])
  }
  return entries
}

function detailText(item: unknown): string {
  return detailEntries(item)
    .map(([label, value]) => `${label}: ${value}`)
    .join(' · ')
}

function kindText(item: unknown): string {
  const { kind, type } = asFields(item)
  const key = typeof kind === 'string' ? kind : type
  return typeof key === 'string' ? localized(key) : ''
}

function RuleSummary({ title, item }: { title: string; item: unknown }) {
  const entries = detailEntries(item)
  return (
    <StepSection title={title}>
      {entries.length === 0 ? (
        <p>Nenhum campo preenchido.</p>
      ) : (
        <ul>
          {entries.map(([label, value]) => (
            <li key={label}>
              <strong>{label}:</strong> {value}
            </li>
          ))}
        </ul>
      )}
    </StepSection>
  )
}

export function EventRuleList({
  label,
  path,
  value,
  onChange,
  errors,
  combat,
  quest,
}: {
  label: string
  path: string
  value: unknown[]
  onChange: (value: unknown[]) => void
  errors: Errors
  combat?: boolean
  quest?: boolean
}) {
  const requirements = path === 'requirements'
  const schema = requirements ? eventRequirementSchema : outcomeStepSchema
  if (quest)
    return (
      <TableField<unknown>
        label={label}
        noun="recompensa"
        path={path}
        items={value}
        onChange={onChange}
        newItem={() => ({})}
        errors={errors}
        help={questRewardsHelp}
        columns={[
          {
            id: 'type',
            header: 'Tipo de passo',
            cell: (item) => {
              const type = asFields(item).type
              return typeof type === 'string' ? localized(type) : ''
            },
          },
          { id: 'detail', header: 'Detalhe', cell: rewardDetail },
        ]}
        getName={(item) => rewardDetail(item) || 'sem detalhe'}
        renderItem={(item, index, set) => (
          <UnionControl
            quest
            schema={outcomeStepSchema}
            value={asFields(item)}
            set={(next) => set(next ?? {})}
            label="Tipo de passo"
            path={`${path}.${index}`}
            errors={errors}
          />
        )}
      />
    )
  const singular = requirements ? 'requisito' : 'passo'
  return (
    <GuidedList<unknown, unknown>
      label={label}
      singular={singular}
      path={path}
      items={value}
      onChange={onChange}
      errors={errors}
      help={
        requirements
          ? 'Adicione os requisitos na ordem da carta. Use um identificador único e descreva o que o jogador precisa fazer.'
          : 'Adicione os passos na ordem em que devem acontecer. Uma lista vazia resolve sem aplicar passos.'
      }
      empty={() => ({})}
      summary={(item) =>
        requirements
          ? `${String(asFields(item).id ?? '')} · ${String(asFields(item).text ?? '')}`
          : [kindText(item), detailText(item)].filter(Boolean).join(': ')
      }
      columns={[
        ...(requirements
          ? [
              {
                id: 'id',
                header: 'Identificador',
                cell: (item: unknown) => String(asFields(item).id ?? ''),
              },
              {
                id: 'text',
                header: 'Texto',
                cell: (item: unknown) => String(asFields(item).text ?? ''),
              },
            ]
          : []),
        { id: 'kind', header: 'Tipo', cell: kindText },
        { id: 'detail', header: 'Detalhe', cell: detailText },
      ]}
      steps={requirements ? requirementSteps : outcomeSteps}
      aside={(item) => (
        <RuleSummary title={`Resumo do ${singular}`} item={item} />
      )}
      schema={schema as z.ZodType<unknown>}
      fromData={(data) => data}
      examples={
        requirements
          ? [
              {
                id: 'pagar-ouro',
                text: 'Pague 5 de ouro.',
                kind: 'payGold',
                amount: 5,
              },
            ]
          : [
              { type: 'drawRewards', count: 2 },
              {
                type: 'grantReward',
                cardId: 'fixture.healing-potion',
                copies: 1,
              },
            ]
      }
      ready={(item, step) => {
        const row = asFields(item)
        if (step === 1)
          return requirements
            ? String(row.id ?? '').trim() !== '' &&
                String(row.text ?? '').trim() !== ''
            : typeof row.type === 'string' && row.type !== ''
        return schema.safeParse(item).success
      }}
      fields={(item, set, itemPath, step) => {
        const row = asFields(item)
        if (requirements && step === 1)
          return (
            <>
              <TextField
                label="Identificador do requisito"
                path={`${itemPath}.id`}
                value={String(row.id ?? '')}
                onChange={(id) => set({ ...row, id })}
                errors={errors}
              />
              <TextField
                label="Texto do requisito"
                path={`${itemPath}.text`}
                value={String(row.text ?? '')}
                onChange={(text) => set({ ...row, text })}
                errors={errors}
                multiline
              />
            </>
          )
        return (
          <UnionControl
            combat={combat}
            schema={schema}
            part={requirements ? undefined : step === 1 ? 'type' : 'fields'}
            value={row}
            set={(next) =>
              set(
                requirements
                  ? { ...asFields(next), id: row.id, text: row.text }
                  : (next ?? {}),
              )
            }
            label={requirements ? 'Tipo de requisito' : 'Tipo de passo'}
            path={itemPath}
            errors={errors}
          />
        )
      }}
    />
  )
}
