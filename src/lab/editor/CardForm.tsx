import { HelpIcon } from '../../ui/HelpIcon'
import {
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import {
  abilitySchema,
  elementSchema,
  enemyBehaviorSchema,
  enemyCategorySchema,
  equipmentSlotSchema,
  itemCategorySchema,
  raritySchema,
  zoneTypeSchema,
  type Attribute,
  type AttributeCard,
} from '../../api/catalog'
import {
  ContentInvalidError,
  useCreateCard,
  useDeleteCard,
  useDuplicateCard,
  useEditorAssets,
  useEditorCardsByCollection,
  useEditorLinkedAssets,
  useUploadAsset,
  useEditorCollection,
  useEditorCollections,
  usePublishCard,
  usePublishNewCard,
  useSaveCard,
  type ContentStatus,
  type Asset,
  type EditorCard,
} from '../../api/editor'
import { effectSchema, zoneEffectSchema } from '../../api/effects'
import { ApiError } from '../../api/http'
import { effectMarkLabels, effectPolarityLabels } from '../../ui/labels'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { categoryCatalog } from '../../ui/categories'
import {
  attributeKindLabels,
  behaviorLabels,
  elementLabels,
  enchantmentKindLabels,
  enemyCategoryLabels,
  enemyTypeLabels,
  playerClassLabels,
  rarityLabels,
  zoneActionLabels,
  zoneTypeLabels,
} from '../../ui/labels'
import { termCatalog } from '../../ui/terms'
import { LabToastContainerContext } from '../useLabToast'
import { CardPreview } from './CardPreview'
import { ConfirmDialog } from './ConfirmDialog'
import { ModifiersList, TagsList, TextEntriesList } from './ListEditors'
import { EditorPicker } from './EditorPicker'
import { assetPickerOption } from './assetPickerOption'
import { GuidedList } from './GuidedList'
import { ReadOnlyFields, type ReadOnlyEntry } from '../../ui/ReadOnlyFields'
import { EventRuleList } from './eventRuleControls'
import {
  ZoneReference,
  ZoneReferenceSummary,
  type ZoneReferenceKind,
  type ZoneReferences,
} from './ZoneReference'
import { AbilityControls, EffectPartControl } from './ruleControls'
import { effectOptionHelp, partKindLabel } from './effectOptionHelp'
import {
  abilityFormLabels,
  abilityTargetLabels,
  abilityTimingLabels,
} from './abilityOptionHelp'
import {
  behaviorHelp,
  enemyCategoryHelp,
  itemCategoryHelp,
  rarityHelp,
  slotHelp,
} from './fieldOptionHelp'
import { StepSection } from '../../ui/StepperModal'
import { OptionExplanation } from '../../ui/OptionExplanation'
import { StepperHelp } from './StepperHelp'
import { HelpBadge } from '../../ui/HelpBadge'
import { ListTable, type ListTableColumn } from '../../ui/ListTable'
import { Modal as OverlayModal } from '../../ui/overlays/Modal'
import { InStepper, useInStepper } from '../../ui/stepperContext'
import {
  attributeOptions,
  options,
  useFieldErrors,
  type Errors,
  type FieldErrors,
} from './formHelpers'
import {
  abilityFromCard,
  classOrder,
  defaultAbilityConfig,
  effectPartLabels,
  effectParts,
  effectToForm,
  emptyEffect,
  emptyEnchantment,
  emptyEnemy,
  emptyForm,
  enemyTypeOrder,
  formFromCard,
  modifierOrder,
  parseEffectPart,
  requiredZoneActions,
  sameForm,
  toAbilities,
  previewInput,
  toInput,
  zoneActionOrder,
  type AbilityForm,
  type AttributeForm,
  type CardForm as CardFormValues,
  type CombatEventForm,
  type DimensionForm,
  type EffectForm,
  type EnchantmentForm,
  type EnemyForm,
  type MaterialForm,
  type MountForm,
  type EquipmentForm,
  type RandomEventForm,
  type ItemForm,
  type SlotForm,
  type TypeForm,
  type ZoneForm,
  type QuestForm,
  type QuestStageForm,
  emptyQuestStage,
  allDirections,
} from './cardFormValues'
import {
  questLocationHelp,
  questStageFieldHelp,
  questStageTypeHelp,
  questStagesHelp,
  questSummaryHelp,
} from './questHelp'

const unavailable = 'Servidor indisponível. Tente novamente.'

const statusLabels = {
  draft: 'Rascunho',
  published: 'Publicada',
} satisfies Record<ContentStatus, string>

export function TextField({
  label,
  path,
  value,
  onChange,
  errors,
  multiline = false,
  readOnly = false,
  includeChildErrors = false,
  list,
  labelAction,
  help,
}: {
  label: string
  path: string
  value: string
  onChange: (value: string) => void
  errors: Errors
  multiline?: boolean
  readOnly?: boolean
  includeChildErrors?: boolean
  /** `id` de um `datalist` com sugestões. */
  list?: string
  labelAction?: ReactNode
  help?: string
}) {
  const id = useId()
  const helpId = help ? `${id}-help` : undefined
  const props = {
    id,
    value,
    readOnly,
    list,
    'aria-describedby':
      [helpId, errors.describedBy(path, includeChildErrors)]
        .filter(Boolean)
        .join(' ') || undefined,
    onChange: (event: { target: { value: string } }) =>
      onChange(event.target.value),
  }
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <StepperHelp label={label} help={help} />
      {labelAction}
      {multiline ? <textarea {...props} /> : <input type="text" {...props} />}
      {help && (
        <p id={helpId} className="lab-field-help">
          {help}
        </p>
      )}
      {errors.errorText(path, includeChildErrors)}
    </div>
  )
}

/** Ajuda de "Criatura" num tooltip (REQ-219). */
function CreatureHelp() {
  return (
    <Tooltip text="Use um nome livre para indicar o que a criatura é. Vale misturar criaturas, como em “Rato-leão-pombo”. Efeitos e habilidades podem interagir com uma criatura específica, como dano extra contra Goblins.">
      {(props) => (
        <button
          {...props}
          type="button"
          className="help-badge"
          aria-label="Ajuda sobre Criatura"
        >
          <HelpIcon />
        </button>
      )}
    </Tooltip>
  )
}

export function SelectField<T extends string>({
  label,
  path,
  value,
  options,
  onChange,
  errors,
  emptyLabel = 'Escolha…',
  disabled = false,
  help,
  explanations,
}: {
  label: string
  path: string
  value: T | ''
  options: readonly { value: T; label: string }[]
  onChange: (value: T | '') => void
  errors: Errors
  /** Texto da opção vazia (ex.: "Sem elemento" quando vazio vira `null`). */
  emptyLabel?: string | null
  /** Seleção somente leitura (o `select` não tem `readOnly`). */
  disabled?: boolean
  help?: string
  /** Texto da opção escolhida, abaixo do seletor (REQ-202). */
  explanations?: Readonly<Record<string, string>>
}) {
  const id = useId()
  const helpId = help ? `${id}-help` : undefined
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <StepperHelp label={label} help={help} />
      <select
        id={id}
        value={value}
        disabled={disabled}
        aria-describedby={
          [helpId, errors.describedBy(path)].filter(Boolean).join(' ') ||
          undefined
        }
        onChange={(event) => {
          const next = options.find((o) => o.value === event.target.value)
          onChange(next ? next.value : '')
        }}
      >
        {emptyLabel !== null && <option value="">{emptyLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {help && (
        <p id={helpId} className="lab-field-help">
          {help}
        </p>
      )}
      {explanations && (
        <OptionExplanation value={value} explanations={explanations} />
      )}
      {errors.errorText(path)}
    </div>
  )
}

/** Lista com "Adicionar", "Remover", "Subir" e "Descer" (REQ-21). */
export function ListField<T>({
  label,
  path,
  items,
  onChange,
  newItem,
  renderItem,
  errors,
  maxItems,
  help,
  summary,
}: {
  label: string
  path: string
  items: readonly T[]
  onChange: (items: T[]) => void
  newItem: () => T
  renderItem: (item: T, index: number, set: (item: T) => void) => ReactNode
  errors: Errors
  maxItems?: number
  help?: string
  summary?: (item: T, index: number) => ReactNode
}) {
  const labelId = useId()
  const badges = useInStepper()

  function move(from: number, to: number): void {
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }
  return (
    <fieldset
      aria-labelledby={labelId}
      aria-describedby={errors.describedBy(path)}
    >
      <legend>
        <span id={labelId}>{label}</span>
        {help && !summary && badges && (
          <HelpBadge label={label}>{help}</HelpBadge>
        )}
        {help && summary && (
          <Tooltip text={help}>
            {(props) => (
              <button
                {...props}
                className="help-badge lab-list-help"
                type="button"
                aria-label={'Ajuda sobre ' + label}
              >
                <HelpIcon />
              </button>
            )}
          </Tooltip>
        )}
      </legend>
      {help && !summary && !badges && <p>{help}</p>}
      {errors.errorText(path)}
      {items.length > 0 && (
        <ol className={summary ? 'lab-editor-list' : undefined}>
          {items.map((item, index) => {
            const editor = renderItem(item, index, (value) =>
              onChange(items.map((old, i) => (i === index ? value : old))),
            )
            const controls = (
              <>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, i) => i !== index))}
                >
                  Remover
                </button>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  Subir
                </button>
                <button
                  type="button"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  Descer
                </button>
              </>
            )
            return (
              <li key={index}>
                {summary ? (
                  <>
                    <div className="lab-editor-list-entry">
                      {summary(item, index)}
                      <div className="lab-editor-list-controls">{controls}</div>
                    </div>
                    <div className="lab-editor-list-panel">{editor}</div>
                  </>
                ) : (
                  <>
                    {editor}
                    {controls}
                  </>
                )}
              </li>
            )
          })}
        </ol>
      )}
      <button
        type="button"
        disabled={maxItems !== undefined && items.length >= maxItems}
        onClick={() => onChange([...items, newItem()])}
      >
        Adicionar
      </button>
    </fieldset>
  )
}

/**
 * Lista em tabela com "Ver", "Editar" e "Remover" (REQ-225, D-115): "Adicionar" e
 * "Editar" abrem um modal com os campos do item, que só entra na lista em
 * "Concluir"; "Ver" abre os mesmos campos só para leitura. A ordem se muda pela alça.
 */
export function TableField<T>({
  label,
  noun,
  path,
  items,
  onChange,
  newItem,
  columns,
  getName,
  renderItem,
  errors,
  help,
}: {
  label: string
  /** Singular em minúsculas, para os títulos dos modais e as ações. */
  noun: string
  path: string
  items: readonly T[]
  onChange: (items: T[]) => void
  newItem: () => T
  columns: readonly ListTableColumn<T>[]
  getName: (item: T) => string
  renderItem: (item: T, index: number, set: (item: T) => void) => ReactNode
  errors: Errors
  help: string
}) {
  const [draft, setDraft] = useState<{ index: number; item: T } | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  const labelId = useId()
  return (
    <fieldset
      aria-labelledby={labelId}
      aria-describedby={errors.describedBy(path)}
    >
      <legend>
        <span id={labelId}>{label}</span>
        <HelpBadge label={label}>{help}</HelpBadge>
      </legend>
      {errors.errorText(path)}
      <ListTable
        label={label}
        noun={noun}
        columns={columns}
        items={items}
        getName={getName}
        onChange={onChange}
        onView={setViewing}
        onEdit={(index) => setDraft({ index, item: items[index] })}
        rowDescribedBy={(index) => errors.describedBy(`${path}.${index}`, true)}
        rowNote={(index) => errors.errorText(`${path}.${index}`, true)}
      />
      <button
        type="button"
        onClick={() => setDraft({ index: items.length, item: newItem() })}
      >
        Adicionar
      </button>
      <OverlayModal
        open={viewing !== null && items[viewing] !== undefined}
        title={`Ver ${noun}`}
        onClose={() => setViewing(null)}
      >
        {viewing !== null && items[viewing] !== undefined && (
          <ReadOnlyFields
            entries={columns.map((column): ReadOnlyEntry => [
              column.header,
              column.cell(items[viewing], viewing),
            ])}
          />
        )}
      </OverlayModal>
      <OverlayModal
        open={draft !== null}
        title={`${draft !== null && draft.index < items.length ? 'Editar' : 'Adicionar'} ${noun}`}
        onClose={() => setDraft(null)}
      >
        {draft !== null && (
          <InStepper.Provider value>
            {renderItem(draft.item, draft.index, (item) =>
              setDraft({ ...draft, item }),
            )}
            <div className="lab-actions">
              <button type="button" onClick={() => setDraft(null)}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = [...items]
                  next[draft.index] = draft.item
                  onChange(next)
                  setDraft(null)
                }}
              >
                Concluir
              </button>
            </div>
          </InStepper.Provider>
        )}
      </OverlayModal>
    </fieldset>
  )
}

const polarityOptions = options(['positive', 'negative'], effectPolarityLabels)
const markOptions = options(['buff', 'debuff'], effectMarkLabels)

function EffectFields({
  items,
  onChange,
  polarized = false,
  errors,
  listPath = 'effects',
  disabled = false,
  paymentSource,
  help: intro,
}: {
  items: EffectForm[]
  onChange: (effects: EffectForm[]) => void
  polarized?: boolean
  errors: Errors
  listPath?: string
  disabled?: boolean
  paymentSource?: 'zone' | 'activated' | 'equipment' | 'mount' | 'dimension'
  help?: string
}) {
  const schema = polarized ? zoneEffectSchema : effectSchema
  const { trigger, cost, duration, mark, polarity } = emptyEffect()
  const example = schema.parse({
    text: 'Recupera 5 de vida.',
    trigger: parseEffectPart(trigger),
    cost: parseEffectPart(cost),
    activation: [{ kind: 'heal', amount: 5 }],
    duration: parseEffectPart(duration),
    mark,
    polarity,
  })
  return (
    <GuidedList
      label="Efeitos"
      disabled={disabled}
      help={
        disabled
          ? 'Selecione o tipo Aprimorada para configurar efeitos. Cartas dos demais tipos são salvas sem efeitos.'
          : intro
      }
      singular="efeito"
      path={listPath}
      items={items}
      onChange={onChange}
      empty={emptyEffect}
      errors={errors}
      summary={(effect) => effect.text}
      columns={[
        { id: 'text', header: 'Texto', cell: (effect) => effect.text },
        ...effectParts.map((part) => ({
          id: part,
          header: effectPartLabels[part],
          cell: (effect: EffectForm) => effectPartText(effect, part),
        })),
      ]}
      aside={(effect) => <EffectSummary effect={effect} />}
      view={(effect) => [
        ['Texto', effect.text],
        ...effectParts.map((part): ReadOnlyEntry => [
          effectPartLabels[part],
          effectPartText(effect, part),
        ]),
        polarized
          ? ['Polaridade', effectPolarityLabels[effect.polarity]]
          : [
              'Marcação',
              effect.mark ? effectMarkLabels[effect.mark] : 'Sem marca',
            ],
      ]}
      schema={schema}
      fromData={effectToForm}
      examples={[example]}
      ready={(effect, step) =>
        Boolean(effect.text.trim()) &&
        (step === 1 ||
          effectParts.every(
            (part) =>
              schema.shape[part].safeParse(parseEffectPart(effect[part]))
                .success,
          ))
      }
      fields={(effect, set, path, step) => {
        const cost = parseEffectPart(effect.cost)
        const noTrigger = parseEffectPart(effect.trigger) === null
        const zoneDuration =
          noTrigger &&
          Array.isArray(cost) &&
          ((paymentSource === 'zone' && cost.length === 0) ||
            (paymentSource !== undefined &&
              paymentSource !== 'dimension' &&
              paymentSource !== 'zone' &&
              cost.length > 0))
        return step === 1 ? (
          <TextField
            label="Texto"
            multiline
            help="Texto do efeito como o jogador o lê na carta; só descreve, as regras ficam na configuração. Exemplo: “Recupera 5 de vida.”"
            path={`${path}.text`}
            value={effect.text}
            onChange={(text) => set({ ...effect, text })}
            errors={errors}
          />
        ) : (
          <>
            {effectParts.map((part) => (
              <EffectPartControl
                key={part}
                label={effectPartLabels[part]}
                part={part}
                value={parseEffectPart(effect[part])}
                source={paymentSource}
                errors={errors}
                path={`${path}.${part}`}
                zoneDuration={zoneDuration}
                onChange={(value) =>
                  set({ ...effect, [part]: JSON.stringify(value) })
                }
              />
            ))}
            {polarized ? (
              <SelectField
                label="Polaridade"
                help="Classifica o efeito da zona como positivo ou negativo."
                path={`${path}.polarity`}
                value={effect.polarity}
                options={polarityOptions}
                errors={errors}
                emptyLabel={null}
                explanations={effectOptionHelp.polarity}
                onChange={(polarity) =>
                  set({ ...effect, polarity: polarity || effect.polarity })
                }
              />
            ) : (
              <SelectField
                label="Marcação"
                help="Identifica um efeito que permanece ativo como bônus ou penalidade. Deixe sem marcação para um efeito imediato."
                path={`${path}.mark`}
                value={effect.mark ?? ''}
                options={markOptions}
                errors={errors}
                emptyLabel="Sem marca"
                explanations={effectOptionHelp.mark}
                onChange={(mark) => set({ ...effect, mark: mark || null })}
              />
            )}
          </>
        )
      }}
    />
  )
}

/** Resumo do efeito em edição, ao lado da configuração (REQ-202). */
/** Tipos escolhidos numa parte do efeito, por extenso, para o resumo e a tabela. */
function effectPartText(
  effect: EffectForm,
  part: (typeof effectParts)[number],
) {
  const value = parseEffectPart(effect[part])
  const kinds = (Array.isArray(value) ? value : [value]).map(
    (entry) => (entry as { kind?: string } | null)?.kind ?? 'none',
  )
  return (kinds.length ? kinds : ['none'])
    .map((kind) => partKindLabel(part, kind))
    .join(', ')
}

function EffectSummary({ effect }: { effect: EffectForm }) {
  return (
    <StepSection title="Resumo do efeito">
      <p>{effect.text}</p>
      <ul>
        {effectParts.map((part) => (
          <li key={part}>
            <strong>{effectPartLabels[part]}:</strong>{' '}
            {effectPartText(effect, part)}
          </li>
        ))}
      </ul>
    </StepSection>
  )
}

const abilitySteps = [
  { id: 'description', label: 'Descrição' },
  { id: 'usage', label: 'Uso' },
  { id: 'numbers', label: 'Números e custo' },
  { id: 'effects', label: 'Efeitos' },
]

/** Campos do "Ver" da habilidade, cada um com o valor logo abaixo (REQ-232). */
function abilityView(ability: AbilityForm): ReadOnlyEntry[] {
  const data = toAbilities([ability])?.[0]
  const entries: ReadOnlyEntry[] = [
    ['Nome', ability.name],
    ['Texto', ability.text],
    ['Habilidade executável', data && 'id' in data ? 'Sim' : 'Não'],
  ]
  if (data && 'id' in data)
    entries.push(
      ['Identificador da habilidade', data.id],
      ['Forma', abilityFormLabels[data.form]],
      ['Alvo', abilityTargetLabels[data.target]],
      ['Momento de uso', abilityTimingLabels[data.timing]],
      ['Poder', data.power === null ? '' : String(data.power)],
      ['Recarga', String(data.cooldown)],
      ['Usos por turno', String(data.usesPerTurn)],
      ['Elemento', data.element ? elementLabels[data.element] : 'Sem elemento'],
      [
        'Custo da habilidade',
        data.cost.length
          ? data.cost.map(({ kind }) => partKindLabel('cost', kind)).join(', ')
          : 'Sem custo',
      ],
      ['Efeitos', data.effects.map(({ text }) => text).join('\n')],
    )
  return entries
}

function AbilityFields({
  items,
  onChange,
  errors,
  listPath = 'abilities',
  label = 'Habilidades',
  mount = false,
  equipment = false,
  enemy = false,
  sourceCardId,
}: {
  items: AbilityForm[]
  onChange: (abilities: AbilityForm[]) => void
  errors: Errors
  listPath?: string
  label?: string
  mount?: boolean
  equipment?: boolean
  enemy?: boolean
  /** Id da carta em edição, usado por «Enquanto esta habilidade contínua estiver ativa». */
  sourceCardId?: string
}) {
  const hasOtherContinuous = (path: string) => {
    const edited = Number(path.split('.').at(-1))
    return items.some(({ executable }, index) => {
      if (index === edited || executable === undefined) return false
      const config: unknown = JSON.parse(executable)
      return (
        typeof config === 'object' &&
        config !== null &&
        'form' in config &&
        config.form === 'continuous'
      )
    })
  }
  return (
    <GuidedList
      label={label}
      singular="habilidade"
      path={listPath}
      items={items}
      onChange={onChange}
      empty={(): AbilityForm => ({ name: '', text: '' })}
      errors={errors}
      summary={(ability) => `${ability.name} · ${ability.text}`}
      columns={[
        { id: 'name', header: 'Nome', cell: (ability) => ability.name },
        { id: 'text', header: 'Texto', cell: (ability) => ability.text },
        {
          id: 'power',
          header: 'Poder',
          cell: (ability) => {
            const config: unknown = ability.executable
              ? JSON.parse(ability.executable)
              : null
            const power =
              typeof config === 'object' && config !== null && 'power' in config
                ? config.power
                : null
            return typeof power === 'number' ? String(power) : '—'
          },
        },
      ]}
      steps={abilitySteps}
      view={abilityView}
      schema={abilitySchema}
      fromData={abilityFromCard}
      examples={[
        { name: 'Sentinela', text: 'Observa os arredores.' },
        {
          ...defaultAbilityConfig,
          id: 'golpe',
          name: 'Golpe',
          text: 'Ataca o oponente.',
          power: 2,
        },
      ]}
      ready={(ability, step) => {
        const data = toAbilities([ability])?.[0]
        return (
          data !== undefined &&
          (step === 1 || abilitySchema.safeParse(data).success)
        )
      }}
      fields={(ability, set, path, step) =>
        step === 1 ? (
          <>
            <TextField
              label="Nome"
              help="Nome da habilidade como aparece na carta e no combate; cada habilidade tem o seu. Exemplo: “Golpe”."
              path={`${path}.name`}
              value={ability.name}
              onChange={(name) => set({ ...ability, name })}
              errors={errors}
            />
            <TextField
              label="Texto"
              multiline
              help="Texto que o jogador lê na carta; só descreve, as regras ficam na configuração. Exemplo: “Ataca o oponente.”"
              path={`${path}.text`}
              value={ability.text}
              onChange={(text) => set({ ...ability, text })}
              errors={errors}
            />
          </>
        ) : (
          <AbilityControls
            step={step}
            mount={mount}
            equipment={equipment}
            enemy={enemy}
            abilityActiveCardId={
              hasOtherContinuous(path) ? sourceCardId : undefined
            }
            path={path}
            errors={errors}
            value={ability.executable ? JSON.parse(ability.executable) : null}
            onChange={(config) =>
              set({
                ...ability,
                executable: config ? JSON.stringify(config) : undefined,
              })
            }
          />
        )
      }
    />
  )
}

function MaterialsField({
  path,
  items,
  onChange,
  errors,
  references,
  table = false,
}: {
  path: string
  items: MaterialForm[]
  onChange: (items: MaterialForm[]) => void
  errors: Errors
  references?: ZoneReferences
  /** Em tabela, com "Ver", "Editar" e "Remover" (refino do equipamento, REQ-225). */
  table?: boolean
}) {
  const renderItem = (
    material: MaterialForm,
    index: number,
    setMaterial: (material: MaterialForm) => void,
  ) => (
    <>
      {references ? (
        <ZoneReference
          kind="material"
          label={`Material ${index + 1}`}
          path={`${path}.${index}.cardId`}
          value={material.cardId}
          excluded={items
            .filter((_, i) => i !== index)
            .map(({ cardId }) => cardId)}
          onChange={(cardId) => setMaterial({ ...material, cardId })}
          references={references}
          errors={errors}
        />
      ) : (
        <TextField
          label={`Material ${index + 1}`}
          path={`${path}.${index}.cardId`}
          value={material.cardId}
          onChange={(cardId) => setMaterial({ ...material, cardId })}
          errors={errors}
          help={table ? materialIdHelp : undefined}
        />
      )}
      <TextField
        label={`Quantidade ${index + 1}`}
        path={`${path}.${index}.quantity`}
        value={material.quantity}
        onChange={(quantity) => setMaterial({ ...material, quantity })}
        errors={errors}
        help={table ? materialQuantityHelp : undefined}
      />
    </>
  )
  if (table)
    return (
      <TableField<MaterialForm>
        label="Materiais"
        noun="material"
        path={path}
        items={items}
        onChange={onChange}
        newItem={() => ({ cardId: '', quantity: '' })}
        errors={errors}
        help={refinementMaterialsHelp}
        columns={[
          { id: 'material', header: 'Material', cell: (item) => item.cardId },
          {
            id: 'quantity',
            header: 'Quantidade',
            cell: (item) => item.quantity,
          },
        ]}
        getName={(item) => item.cardId || 'sem identificador'}
        renderItem={renderItem}
      />
    )
  return (
    <ListField<MaterialForm>
      label="Materiais"
      path={path}
      items={items}
      onChange={onChange}
      newItem={() => ({ cardId: '', quantity: '' })}
      errors={errors}
      help="A ordem organiza a exibição dos materiais exigidos."
      summary={(material, index) => (
        <ZoneReferenceSummary
          value={material.cardId}
          cards={references?.cards}
          placeholder={'Material ' + (index + 1)}
          detail={material.quantity && '× ' + material.quantity}
        />
      )}
      renderItem={renderItem}
    />
  )
}

const refinementMaterialsHelp =
  'Materiais que cada tentativa de refino consome, com a quantidade de cada um (README 25.2). Uma tentativa leva um conjunto; só o ouro escala com o nível. Exemplo: 1 minério de ferro e 1 gema bruta.'
const materialIdHelp =
  'Identificador da carta de material que cada tentativa de refino consome. Exemplo: fixture.iron-ore.'
const materialQuantityHelp =
  'Quantas unidades desse material cada tentativa consome. Exemplo: 2.'
const refinementMaxLevelHelp =
  'Nível mais alto a que o equipamento pode ser refinado (README 5.1, 25.2). Exemplo: 10 deixa refinar até +10.'

const enchantmentKindOptions = options(
  ['element', 'effect'] as const,
  enchantmentKindLabels,
)

/** "Encantamentos" do ferreiro (REQ-78): elemento com bônus, ou efeitos e habilidades. */
function EnchantmentFields({
  items,
  onChange,
  errors,
  references,
}: {
  items: EnchantmentForm[]
  onChange: (items: EnchantmentForm[]) => void
  errors: Errors
  references: ZoneReferences
}) {
  return (
    <ListField<EnchantmentForm>
      label="Encantamentos"
      path="blacksmith.enchantments"
      items={items}
      onChange={onChange}
      newItem={emptyEnchantment}
      summary={(enchantment, index) =>
        enchantment.name || enchantment.id || 'Encantamento ' + (index + 1)
      }
      errors={errors}
      help="Adicione um encantamento e preencha os campos da entrada. A ordem define como as ofertas aparecem."
      renderItem={(enchantment, index, set) => {
        const path = `blacksmith.enchantments.${index}`
        return (
          <fieldset>
            <legend>
              Encantamento {index + 1}
              {enchantment.name && ` · ${enchantment.name}`}
            </legend>
            <TextField
              label={`Identificador do encantamento ${index + 1}`}
              path={`${path}.id`}
              value={enchantment.id}
              onChange={(id) => set({ ...enchantment, id })}
              errors={errors}
            />
            <TextField
              label="Nome"
              path={`${path}.name`}
              value={enchantment.name}
              onChange={(name) => set({ ...enchantment, name })}
              errors={errors}
            />
            <SelectField
              label="Tipo"
              path={`${path}.kind`}
              value={enchantment.kind}
              options={enchantmentKindOptions}
              onChange={(kind) =>
                set({ ...enchantment, kind: kind || enchantment.kind })
              }
              errors={errors}
              emptyLabel={null}
            />
            {enchantment.kind === 'element' ? (
              <>
                <SelectField
                  label="Elemento"
                  path={`${path}.element`}
                  value={enchantment.element}
                  options={elementOptions}
                  onChange={(element) => set({ ...enchantment, element })}
                  errors={errors}
                />
                <TextField
                  label="Bônus (%)"
                  path={`${path}.bonusPercent`}
                  value={enchantment.bonusPercent}
                  onChange={(bonusPercent) =>
                    set({ ...enchantment, bonusPercent })
                  }
                  errors={errors}
                />
              </>
            ) : (
              <>
                <EffectFields
                  items={enchantment.effects}
                  onChange={(effects) => set({ ...enchantment, effects })}
                  errors={errors}
                  listPath={`${path}.effects`}
                />
                <AbilityFields
                  items={enchantment.abilities}
                  onChange={(abilities) => set({ ...enchantment, abilities })}
                  errors={errors}
                  listPath={`${path}.abilities`}
                />
              </>
            )}
            <MaterialsField
              path={`${path}.materials`}
              items={enchantment.materials}
              onChange={(materials) => set({ ...enchantment, materials })}
              errors={errors}
              references={references}
            />
          </fieldset>
        )
      }}
    />
  )
}

const rarityOptions = options(raritySchema.options, rarityLabels)
const zoneTypeOptions = options(zoneTypeSchema.options, zoneTypeLabels)
const attributeKindOptions = options(
  Object.keys(attributeKindLabels) as AttributeCard['attributeKind'][],
  attributeKindLabels,
)

const arrowDirections = [
  { label: 'Norte', symbol: '↑' },
  { label: 'Leste', symbol: '→' },
  { label: 'Sul', symbol: '↓' },
  { label: 'Oeste', symbol: '←' },
]

function ZoneArrows({
  values,
  set,
  errors,
}: {
  values: ZoneForm
  set: (values: ZoneForm) => void
  errors: Errors
}) {
  const urban = values.zoneType === 'urban'
  const active = urban
    ? [0, 1, 2, 3]
    : values.arrowSides.map((side) => allDirections.indexOf(side))

  function update(chosen: number[]) {
    const next = [...chosen].sort((a, b) => a - b)
    const arrowLayout =
      next.length === 2 ? (next[1] - next[0] === 2 ? 'straight' : 'corner') : ''
    set({
      ...values,
      connectionArrows: String(next.length),
      arrowLayout,
      arrowSides: next.map((index) => allDirections[index]),
    })
  }

  function randomize() {
    if (urban) return
    // Sugestão local de autoria. O sorteio da partida é feito pela API.
    const randomIndex = (length: number) =>
      Math.floor(
        (crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * length,
      )
    const count = 1 + randomIndex(arrowDirections.length)
    const remaining = [0, 1, 2, 3]
    const next = Array.from(
      { length: count },
      () => remaining.splice(randomIndex(remaining.length), 1)[0],
    )
    update(next)
  }

  return (
    <fieldset
      aria-describedby={
        [
          errors.describedBy('connectionArrows'),
          errors.describedBy('arrowLayout'),
        ]
          .filter(Boolean)
          .join(' ') || undefined
      }
    >
      <legend>Setas de conexão</legend>
      <div className="lab-zone-arrows">
        {arrowDirections.map(({ label, symbol }, index) => {
          const pressed = active.includes(index)
          return (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-pressed={pressed}
              disabled={urban}
              aria-disabled={pressed && active.length === 1 ? true : undefined}
              onClick={() => {
                if (pressed && active.length === 1) return
                update(
                  pressed
                    ? active.filter((direction) => direction !== index)
                    : [...active, index],
                )
              }}
            >
              {symbol}
            </button>
          )
        })}
        <div className="lab-zone-arrow-card" aria-hidden="true">
          {values.title || 'Zona'}
        </div>
      </div>
      <p aria-live="polite">
        {active.length === 1 ? '1 seta' : active.length + ' setas'}
        {active.length === 2 &&
          (values.arrowLayout === 'corner' ? ' · Vizinhas' : ' · Opostas')}
        {urban && ' · Zonas Urbanas têm quatro setas.'}
      </p>
      <button type="button" onClick={randomize}>
        Sortear setas
      </button>
      {errors.errorText('connectionArrows')}
      {errors.errorText('arrowLayout')}
    </fieldset>
  )
}

const universalZoneActions = [
  'move',
  'recover',
  'prepare',
  'adjustDeck',
  'negotiate',
] as const
const contextualZoneActions = [
  'takeQuest',
  'continueQuest',
  'finishQuest',
  'takeTrialQuest',
  'abandonQuest',
  'artificerWorkshop',
  'completeDimension',
] as const

const zoneActionHelp: Record<keyof typeof zoneActionLabels, string> = {
  move: 'Ação universal. Na partida, as travessias disponíveis e a autorização da API determinam quando é possível movimentar.',
  recover: 'Permite recuperar recursos do personagem.',
  prepare: 'Permite organizar e usar os recursos do personagem.',
  adjustDeck: 'Permite alterar a composição do deck.',
  negotiate: 'Permite negociar com outro integrante do grupo.',
  abandonQuest:
    'Disponível em qualquer zona, na própria vez, fora de combate, para quem tem uma missão em aberto.',
  artificerWorkshop:
    'Dá acesso aos serviços da Oficina quando Artífice está ativo.',
  startEvent: 'Revela um evento do deck da zona. Toda zona oferece esta ação.',
  scavenge: 'Permite procurar recursos na zona.',
  useVault: 'Dá acesso ao cofre. Obrigatória em zona Urbana.',
  takeQuest: 'Disponível conforme as missões oferecidas pelo deck da zona.',
  continueQuest:
    'Disponível na zona indicada pela etapa de uma missão em aberto.',
  finishQuest:
    'Disponível ao cumprir os requisitos na zona indicada pela missão. Provação e mentor podem ser finalizadas em qualquer zona Urbana ou Habitada.',
  takeTrialQuest:
    'Disponível em qualquer zona Urbana ou Habitada quando o jogador cumpre os requisitos da provação.',
  completeDimension:
    'Permite concluir a dimensão quando o requisito é cumprido.',
  visitBlacksmith: 'Abre os serviços do Ferreiro configurado na zona.',
  visitMarket: 'Abre o Mercado configurado na zona.',
  trainWithMentor:
    'Dá acesso à missão do mentor. Obrigatória em zonas Urbanas e Habitadas.',
  saveRespawnPoint:
    'Define onde o personagem volta após cair. Exclusiva e obrigatória em zona Urbana.',
}

function ZoneReferenceList({
  label,
  itemLabel,
  kind,
  path,
  items,
  onChange,
  errors,
  references,
  help,
  disabled,
}: {
  label: string
  itemLabel: string
  kind: ZoneReferenceKind
  path: string
  items: string[]
  onChange: (items: string[]) => void
  errors: Errors
  references: ZoneReferences
  help: string
  disabled?: boolean
}) {
  return (
    <ListField
      label={label}
      path={path}
      items={items}
      onChange={onChange}
      errors={errors}
      help={help}
      maxItems={disabled ? 0 : undefined}
      newItem={() => ''}
      summary={(value, index) => (
        <ZoneReferenceSummary
          value={value}
          cards={references.cards}
          placeholder={itemLabel + ' ' + (index + 1)}
        />
      )}
      renderItem={(value, index, update) => (
        <ZoneReference
          label={`${itemLabel} ${index + 1}`}
          path={`${path}.${index}`}
          kind={kind}
          value={value}
          excluded={items.filter((_, i) => i !== index)}
          onChange={update}
          references={references}
          errors={errors}
          disabled={disabled}
        />
      )}
    />
  )
}

interface ZoneContext {
  collectionId: string
  cardId: string | null
  status: ContentStatus
}

const registration = {
  quest: { label: 'Cadastrar missão', type: 'zoneQuest' },
  stock: { label: 'Cadastrar item', type: 'item' },
  mount: { label: 'Cadastrar montaria', type: 'mount' },
  material: { label: 'Cadastrar material', type: 'item' },
} as const

function ZoneFields({
  values,
  set,
  errors,
  context,
  identifier,
}: {
  values: ZoneForm
  set: (values: ZoneForm) => void
  errors: Errors
  context: ZoneContext
  identifier: ReactNode
}) {
  const { collectionId, cardId, status } = context
  const collections = useEditorCollections()
  const collectionIds = [
    collectionId,
    ...(collections.data ?? [])
      .map(({ id }) => id)
      .filter((id) => id !== collectionId),
  ]
  const queries = useEditorCardsByCollection(collectionIds)
  const cards = queries.flatMap(({ data }) => data ?? [])
  const assignedQuests = new Set(
    cards.flatMap(({ status, card }) =>
      status === 'published' &&
      card.type === 'zone' &&
      card.collectionId === collectionId &&
      card.id !== cardId
        ? (card.questDeck ?? [])
        : [],
    ),
  )
  const [registering, setRegistering] = useState<{
    kind: ZoneReferenceKind
    trigger: HTMLInputElement | null
  } | null>(null)
  const references: ZoneReferences = {
    cards,
    loading:
      collections.isPending || queries.some(({ isPending }) => isPending),
    failed: collections.isError || queries.some(({ isError }) => isError),
    registrationLabel: (kind) => registration[kind].label,
    register: (kind, trigger) => setRegistering({ kind, trigger }),
    eligible: ({ card, status: referenceStatus }, kind) => {
      switch (kind) {
        case 'quest':
          return (
            card.type === 'zoneQuest' &&
            card.collectionId === collectionId &&
            (status === 'draft' ||
              (referenceStatus === 'published' && !assignedQuests.has(card.id)))
          )
        case 'stock':
          return (
            card.type === 'item' &&
            card.stockPrice !== null &&
            (card.itemCategory === 'consumable' ||
              card.itemCategory === 'material' ||
              card.itemCategory === 'tool')
          )
        case 'mount':
          return card.type === 'mount'
        case 'material':
          return card.type === 'item' && card.itemCategory === 'material'
      }
    },
  }
  const required = [
    ...requiredZoneActions(values.zoneType),
    ...universalZoneActions,
  ]
  const automatic = new Set<keyof typeof zoneActionLabels>(
    contextualZoneActions,
  )

  function renderAction(action: keyof typeof zoneActionLabels) {
    const mandatory = required.includes(action)
    const path = `zoneActions.${action}`
    return (
      <div key={action}>
        <CheckboxField
          label={zoneActionLabels[action]}
          checked={mandatory || values.zoneActions.includes(action)}
          disabled={mandatory}
          describedBy={errors.describedBy(path)}
          help={zoneActionHelp[action]}
          onChange={(checked) =>
            set({
              ...values,
              zoneActions: zoneActionOrder.filter((entry) =>
                entry === action ? checked : values.zoneActions.includes(entry),
              ),
              ...(!checked &&
                action === 'visitMarket' && {
                  marketStock: [],
                  marketSingles: false,
                  marketMounts: [],
                }),
              ...(!checked &&
                action === 'visitBlacksmith' && {
                  blacksmithEnchantments: [],
                }),
            })
          }
        />
        {errors.errorText(path)}
      </div>
    )
  }
  const stableAllowed =
    values.zoneType === 'rural' || values.zoneType === 'inhabited'
  return (
    <>
      <fieldset>
        <legend>Identificação da zona</legend>
        <TextField
          label="Título"
          path="title"
          value={values.title}
          onChange={(title) => set({ ...values, title })}
          errors={errors}
        />
        <SelectField
          label="Tipo de zona"
          path="zoneType"
          value={values.zoneType}
          options={zoneTypeOptions}
          onChange={(zoneType) =>
            set({
              ...values,
              zoneType,
              ...(zoneType === 'urban' && {
                connectionArrows: '4',
                arrowLayout: '',
                arrowSides: [...allDirections],
              }),
            })
          }
          errors={errors}
        />
        <TextField
          label="Local"
          path="location"
          value={values.location}
          onChange={(location) => set({ ...values, location })}
          errors={errors}
        />
        {identifier}
      </fieldset>
      <ZoneArrows values={values} set={set} errors={errors} />
      <fieldset>
        <legend>Ações obrigatórias</legend>
        {zoneActionOrder
          .filter((action) => required.includes(action))
          .map(renderAction)}
      </fieldset>
      <fieldset aria-describedby={errors.describedBy('zoneActions')}>
        <legend>Ações de zona</legend>
        {errors.errorText('zoneActions')}
        {zoneActionOrder
          .filter(
            (action) =>
              !required.includes(action) &&
              !automatic.has(action) &&
              action !== 'saveRespawnPoint',
          )
          .map(renderAction)}
      </fieldset>
      <fieldset>
        <legend>Ações automáticas</legend>
        <p>A disponibilidade destas ações depende do contexto da partida.</p>
        <ul className="lab-zone-automatic">
          {contextualZoneActions.map((action) => (
            <li key={action}>
              <Tooltip text={zoneActionHelp[action]}>
                {(props) => (
                  <span {...props} tabIndex={0}>
                    {zoneActionLabels[action]}
                  </span>
                )}
              </Tooltip>
              {errors.errorText(`zoneActions.${action}`)}
            </li>
          ))}
        </ul>
      </fieldset>
      <ZoneReferenceList
        label="Deck de missões"
        itemLabel="Missão"
        kind="quest"
        path="questDeck"
        items={values.questDeck ?? []}
        onChange={(questDeck) => set({ ...values, questDeck })}
        errors={errors}
        references={references}
        help="A ordem define a sequência inicial do deck desta zona."
      />
      {values.zoneActions.includes('visitMarket') && (
        <fieldset
          className="lab-zone-service"
          aria-describedby={errors.describedBy('market')}
        >
          <legend>Mercado</legend>
          {errors.errorText('market')}
          <CheckboxField
            label="Vende singles"
            checked={values.marketSingles}
            onChange={(marketSingles) => set({ ...values, marketSingles })}
            help="A vitrine de singles oferece cartas avulsas e repõe as ofertas conforme o estoque da partida."
          />
          <ZoneReferenceList
            label="Estoque"
            itemLabel="Carta"
            kind="stock"
            path="market.stock"
            items={values.marketStock}
            onChange={(marketStock) => set({ ...values, marketStock })}
            errors={errors}
            references={references}
            help="Itens com preço de estoque ficam à venda sem limite de quantidade. A ordem define a sequência das ofertas."
          />
          <ZoneReferenceList
            label="Estábulo"
            itemLabel="Montaria"
            kind="mount"
            path="market.mounts"
            items={stableAllowed ? values.marketMounts : []}
            onChange={(marketMounts) => set({ ...values, marketMounts })}
            errors={errors}
            references={references}
            help="Em zonas Rurais e Habitadas, as montarias ficam à venda sem limite de quantidade, na ordem da lista."
            disabled={!stableAllowed}
          />
        </fieldset>
      )}
      {values.zoneActions.includes('visitBlacksmith') && (
        <fieldset
          className="lab-zone-service"
          aria-describedby={errors.describedBy('blacksmith')}
        >
          <legend>Ferreiro</legend>
          {errors.errorText('blacksmith')}
          <EnchantmentFields
            items={values.blacksmithEnchantments}
            onChange={(blacksmithEnchantments) =>
              set({ ...values, blacksmithEnchantments })
            }
            errors={errors}
            references={references}
          />
        </fieldset>
      )}
      {registering && (
        <ZoneRegistration
          kind={registering.kind}
          trigger={registering.trigger}
          collectionId={collectionId}
          onClose={() => setRegistering(null)}
          publishedQuest={
            status === 'published' && registering.kind === 'quest'
          }
        />
      )}
      <EffectFields
        items={values.effects}
        onChange={(effects) => set({ ...values, effects })}
        errors={errors}
        polarized
        paymentSource="zone"
      />
    </>
  )
}

function AttributeFields({
  values,
  set,
  errors,
}: {
  values: AttributeForm
  set: (values: AttributeForm) => void
  errors: Errors
}) {
  return (
    <>
      <TextField
        label="Nome"
        path="name"
        value={values.name}
        onChange={(name) => set({ ...values, name })}
        errors={errors}
      />
      <TextField
        label="Texto de ambientação"
        path="flavorText"
        value={values.flavorText}
        onChange={(flavorText) => set({ ...values, flavorText })}
        errors={errors}
        multiline
      />
      <SelectField
        label="Raridade"
        path="rarity"
        value={values.rarity}
        options={rarityOptions}
        explanations={rarityHelp}
        onChange={(rarity) => set({ ...values, rarity })}
        errors={errors}
      />
      <ListField
        label="Atributos"
        help={
          values.attributeKind === 'basic'
            ? 'A carta Básica aceita um atributo. Use Remover nas escolhas excedentes antes de salvar.'
            : 'Use Adicionar para incluir um atributo. Altere a escolha no seletor ou use Remover para retirá-la.'
        }
        path="attributes"
        items={values.attributes}
        maxItems={values.attributeKind === 'basic' ? 1 : undefined}
        onChange={(attributes) => set({ ...values, attributes })}
        newItem={(): Attribute | '' => ''}
        errors={errors}
        renderItem={(attribute, index, setAttribute) => (
          <SelectField
            label={`Atributo ${index + 1}`}
            path={`attributes.${index}`}
            value={attribute}
            options={attributeOptions}
            onChange={setAttribute}
            errors={errors}
          />
        )}
      />
      <TextField
        label="Ajuste de preço"
        help="Multiplica o preço base da raridade na compra avulsa e no cálculo do valor de venda no Mercado. Use 1 para manter o preço base ou 1.2 para aumentá-lo em 20% antes dos demais fatores."
        path="priceMultiplier"
        value={values.priceMultiplier}
        onChange={(priceMultiplier) => set({ ...values, priceMultiplier })}
        errors={errors}
      />
      <EffectFields
        disabled={values.attributeKind !== 'enhanced'}
        items={values.effects}
        onChange={(effects) => set({ ...values, effects })}
        errors={errors}
      />
    </>
  )
}

/** Campos dentro mostram a ajuda como "?" no rótulo, como no stepper (REQ-204). */
function HelpBadges({ children }: { children: ReactNode }) {
  return (
    <InStepper.Provider value>
      <div className="help-badges">{children}</div>
    </InStepper.Provider>
  )
}

const priceAdjustmentHelp =
  'Multiplica o preço base da raridade na compra avulsa e no valor de venda no Mercado (README 24). Use 1 para manter o preço base. Exemplo: 1.2 aumenta o preço em 20%.'
const peakRequirementHelp =
  'Pico mínimo para equipar e usar o equipamento e as habilidades dele (README 5.1, 7.3). Abaixo dele, o jogador não equipa; se o Pico cair com o item equipado, ele fica no slot, mas sem bônus nem ativações. Vazio: sem requisito. Exemplo: 30 só deixa equipar com Pico 30 ou mais.'
const classRestrictionHelp =
  'Classes que podem equipar este equipamento (README 5.1, 17.3). Quem não é de uma delas não o equipa. Nenhuma marcada: qualquer classe. Exemplo: Guerreiro e Monge marcados deixam só essas classes equipar.'
const blocksShieldHelp =
  'Só vale para armas (README 5.1): ao equipar esta arma, o slot de escudo fica ocupado e o jogador perde um slot. Se já houver escudo equipado, ele vai para o inventário, e a troca só é permitida com espaço livre. Exemplo: marcado numa espada de duas mãos.'
const saveDraftHelp =
  'Grava a carta como rascunho no Editor, sem entrar no jogo (README 27, Apêndice B T1). O rascunho pode ser editado e excluído. Exemplo: salve uma carta pela metade para terminar depois.'
const publishHelp =
  'A API valida e publica a carta: ela entra no catálogo e nas partidas, e o identificador não pode mais mudar (README 27, Apêndice B T1). Exemplo: publique depois de conferir a prévia ao lado.'
const scavengeToolHelp =
  'Ferramenta que o jogador precisa ter no inventário para Vasculhar e encontrar esta carta no deck de recompensas (README 12.6); a carta mostra o ícone e o texto dessa ferramenta. Deixe vazio se ela não é coletável. Exemplo: picareta.'

function CheckboxField({
  label,
  checked,
  onChange,
  describedBy,
  disabled = false,
  help,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  describedBy?: string
  disabled?: boolean
  help?: string
}) {
  const badges = useInStepper()
  const content = (helpId?: string) => (
    <>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-describedby={
          [describedBy, helpId].filter(Boolean).join(' ') || undefined
        }
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </>
  )
  if (help && badges) {
    return (
      <>
        <label>{content()}</label>
        <StepperHelp label={label} help={help} />
      </>
    )
  }
  return help ? (
    <Tooltip text={help}>
      {(props) => (
        <label {...props} tabIndex={disabled ? 0 : undefined}>
          {content(props['aria-describedby'])}
        </label>
      )}
    </Tooltip>
  ) : (
    <label>{content()}</label>
  )
}

const requirementTexts = {
  label: 'Texto do requisito',
  empty: 'Informe o texto do requisito.',
  duplicate: 'Já existe um requisito com este texto.',
}
const collectionTexts = {
  label: 'ID da coleção',
  empty: 'Informe o ID da coleção.',
  duplicate: 'Esta coleção já está na lista.',
}

const slotOptions = options(
  equipmentSlotSchema.options,
  Object.fromEntries(
    equipmentSlotSchema.options.map((s) => [s, categoryCatalog[s].label]),
  ) as Record<(typeof equipmentSlotSchema.options)[number], string>,
)
const itemCategoryOptions = options(
  itemCategorySchema.options,
  Object.fromEntries(
    itemCategorySchema.options.map((c) => [c, categoryCatalog[c].label]),
  ) as Record<(typeof itemCategorySchema.options)[number], string>,
)
function EquipmentFields({
  values,
  set,
  errors,
  tags,
  cardId,
}: {
  values: EquipmentForm
  set: (values: EquipmentForm) => void
  errors: Errors
  tags: readonly string[]
  cardId: string
}) {
  return (
    <>
      <TextField
        label="Nome"
        path="name"
        value={values.name}
        onChange={(name) => set({ ...values, name })}
        errors={errors}
      />
      <TextField
        label="Texto de ambientação"
        path="flavorText"
        value={values.flavorText}
        onChange={(flavorText) => set({ ...values, flavorText })}
        errors={errors}
        multiline
      />
      <SelectField
        label="Raridade"
        path="rarity"
        value={values.rarity}
        options={rarityOptions}
        explanations={rarityHelp}
        onChange={(rarity) => set({ ...values, rarity })}
        errors={errors}
      />
      <SelectField
        label="Slot"
        path="slot"
        value={values.slot}
        options={slotOptions}
        explanations={slotHelp}
        onChange={(slot) => set({ ...values, slot })}
        errors={errors}
      />
      <TagsList
        values={values.tags}
        set={(next) => set({ ...values, tags: next })}
        suggestions={tags}
        errors={errors}
      />
      <ModifiersList
        values={values.modifiers}
        set={(modifiers) => set({ ...values, modifiers })}
        errors={errors}
      />
      <HelpBadges>
        <TextField
          label="Pico mínimo"
          help={peakRequirementHelp}
          path="peakRequirement"
          value={values.peakRequirement}
          onChange={(peakRequirement) => set({ ...values, peakRequirement })}
          errors={errors}
        />
        <fieldset aria-describedby={errors.describedBy('classRestriction')}>
          <legend>Restrição de classe</legend>
          <HelpBadge label="Restrição de classe">
            {classRestrictionHelp}
          </HelpBadge>
          {errors.errorText('classRestriction')}
          {classOrder.map((playerClass) => (
            <CheckboxField
              key={playerClass}
              label={playerClassLabels[playerClass]}
              checked={values.classRestriction.includes(playerClass)}
              onChange={(checked) =>
                set({
                  ...values,
                  classRestriction: classOrder.filter((c) =>
                    c === playerClass
                      ? checked
                      : values.classRestriction.includes(c),
                  ),
                })
              }
            />
          ))}
        </fieldset>
        <CheckboxField
          label="Bloqueia escudo"
          help={blocksShieldHelp}
          checked={values.blocksShield}
          onChange={(blocksShield) => set({ ...values, blocksShield })}
        />
        <TextField
          label="Ajuste de preço"
          help={priceAdjustmentHelp}
          path="priceMultiplier"
          value={values.priceMultiplier}
          onChange={(priceMultiplier) => set({ ...values, priceMultiplier })}
          errors={errors}
        />
        <TextField
          label="Coletada com"
          help={scavengeToolHelp}
          path="scavengeTool"
          value={values.scavengeTool}
          onChange={(scavengeTool) => set({ ...values, scavengeTool })}
          errors={errors}
        />
      </HelpBadges>
      <AbilityFields
        equipment
        sourceCardId={cardId}
        items={values.abilities}
        onChange={(abilities) => set({ ...values, abilities })}
        errors={errors}
      />
      <EffectFields
        items={values.effects}
        onChange={(effects) => set({ ...values, effects })}
        errors={errors}
        paymentSource="equipment"
        help="Efeitos próprios do equipamento: cada um diz quando ativa, o que custa, o que faz e por quanto tempo."
      />
      <p className="lab-section-intro">
        Define se este equipamento pode ser refinado no Ferreiro, até que nível
        e com quais materiais.
      </p>
      <CheckboxField
        label="Refino"
        checked={values.refinement.enabled}
        onChange={(enabled) =>
          set({ ...values, refinement: { ...values.refinement, enabled } })
        }
      />
      {values.refinement.enabled && (
        <HelpBadges>
          <TextField
            label="Nível máximo"
            help={refinementMaxLevelHelp}
            path="refinement.maxLevel"
            value={values.refinement.maxLevel}
            onChange={(maxLevel) =>
              set({ ...values, refinement: { ...values.refinement, maxLevel } })
            }
            errors={errors}
          />
          <MaterialsField
            table
            path="refinement.materials"
            items={values.refinement.materials}
            onChange={(materials) =>
              set({
                ...values,
                refinement: { ...values.refinement, materials },
              })
            }
            errors={errors}
          />
        </HelpBadges>
      )}
      <p className="lab-section-intro">
        Define se este equipamento pode ser encantado no Ferreiro, quantos
        encantamentos aceita, de que tipo e a partir de que refino.
      </p>
      <HelpBadges>
        <CheckboxField
          label="Encantamento"
          help="Marcado: o equipamento aceita encantamentos e você define os slots abaixo. Desmarcado: o Ferreiro não o encanta. Exemplo: marcado com 1 slot de elemento deixa o jogador pôr um bônus elemental."
          checked={values.enchantment.enabled}
          onChange={(enabled) =>
            set({ ...values, enchantment: { ...values.enchantment, enabled } })
          }
        />
        {values.enchantment.enabled && (
          <TableField<SlotForm>
            noun="slot"
            label="Slots"
            help="Cada slot é uma vaga de encantamento, com o tipo aceito e o refino mínimo. O equipamento só recebe tantos encantamentos quantos slots tiver. Exemplo: um slot de elemento a partir do refino +3."
            path="enchantment.slots"
            items={values.enchantment.slots}
            onChange={(slots) =>
              set({ ...values, enchantment: { ...values.enchantment, slots } })
            }
            newItem={() => ({ kind: '', minRefinement: '' })}
            errors={errors}
            columns={[
              {
                id: 'kind',
                header: 'Tipo',
                cell: (slot) =>
                  slot.kind ? enchantmentKindLabels[slot.kind] : '—',
              },
              {
                id: 'minRefinement',
                header: 'Refino mínimo',
                cell: (slot) => slot.minRefinement,
              },
            ]}
            getName={(slot) =>
              slot.kind ? enchantmentKindLabels[slot.kind] : 'sem tipo'
            }
            renderItem={(slot, index, setSlot) => (
              <>
                <SelectField
                  label={`Tipo ${index + 1}`}
                  help="Tipo de encantamento que este slot aceita: elemento (bônus de elemento) ou efeito/habilidade. Define qual oferta do Ferreiro cabe aqui. Exemplo: Elemento."
                  path={`enchantment.slots.${index}.kind`}
                  value={slot.kind}
                  options={enchantmentKindOptions}
                  onChange={(kind) => setSlot({ ...slot, kind })}
                  errors={errors}
                />
                <TextField
                  label={`Refino mínimo ${index + 1}`}
                  help="Nível de refino a partir do qual o slot funciona. Se o refino cair abaixo, o encantamento fica desligado até o requisito voltar. Exemplo: 3 vale a partir do +3."
                  path={`enchantment.slots.${index}.minRefinement`}
                  value={slot.minRefinement}
                  onChange={(minRefinement) =>
                    setSlot({ ...slot, minRefinement })
                  }
                  errors={errors}
                />
              </>
            )}
          />
        )}
      </HelpBadges>
    </>
  )
}

function ItemFields({
  values,
  set,
  errors,
  tags,
}: {
  values: ItemForm
  set: (values: ItemForm) => void
  errors: Errors
  tags: readonly string[]
}) {
  const { data: collections } = useEditorCollections()
  return (
    <>
      <TextField
        label="Nome"
        path="name"
        value={values.name}
        onChange={(name) => set({ ...values, name })}
        errors={errors}
      />
      <TextField
        label="Texto de ambientação"
        path="flavorText"
        value={values.flavorText}
        onChange={(flavorText) => set({ ...values, flavorText })}
        errors={errors}
        multiline
      />
      <SelectField
        label="Raridade"
        path="rarity"
        value={values.rarity}
        options={rarityOptions}
        explanations={rarityHelp}
        onChange={(rarity) => set({ ...values, rarity })}
        errors={errors}
      />
      <CheckboxField
        label="Item de conclusão"
        checked={values.completionItem}
        onChange={(completionItem) => set({ ...values, completionItem })}
        describedBy={errors.describedBy('completionItem')}
      />
      {errors.errorText('completionItem')}
      <SelectField
        label="Categoria"
        path="itemCategory"
        value={values.itemCategory}
        options={itemCategoryOptions}
        explanations={itemCategoryHelp}
        onChange={(itemCategory) => set({ ...values, itemCategory })}
        errors={errors}
      />
      <TagsList
        values={values.tags}
        set={(next) => set({ ...values, tags: next })}
        suggestions={tags}
        errors={errors}
      />
      <EffectFields
        items={values.effects}
        onChange={(effects) => set({ ...values, effects })}
        errors={errors}
        paymentSource="activated"
      />
      <TextField
        label="Tipo de ferramenta"
        path="toolKind"
        value={values.toolKind}
        onChange={(toolKind) => set({ ...values, toolKind })}
        errors={errors}
      />
      <fieldset aria-describedby={errors.describedBy('scavengeZoneTypes')}>
        <legend>Vasculha em</legend>
        {errors.errorText('scavengeZoneTypes')}
        {zoneTypeSchema.options.map((zoneType) => (
          <CheckboxField
            key={zoneType}
            label={zoneTypeLabels[zoneType]}
            checked={values.scavengeZoneTypes.includes(zoneType)}
            onChange={(checked) =>
              set({
                ...values,
                scavengeZoneTypes: zoneTypeSchema.options.filter((t) =>
                  t === zoneType
                    ? checked
                    : values.scavengeZoneTypes.includes(t),
                ),
              })
            }
          />
        ))}
      </fieldset>
      <TextField
        label="Coletada com"
        help={scavengeToolHelp}
        path="scavengeTool"
        value={values.scavengeTool}
        onChange={(scavengeTool) => set({ ...values, scavengeTool })}
        errors={errors}
      />
      <TextField
        label="Ajuste de preço"
        help={priceAdjustmentHelp}
        path="priceMultiplier"
        value={values.priceMultiplier}
        onChange={(priceMultiplier) => set({ ...values, priceMultiplier })}
        errors={errors}
      />
      <TextField
        label="Preço de estoque"
        help="Preço base em ouro por compra de um lote no estoque do Mercado. Exemplo: uma base de 3 ouros vira 4 ouros com o fator de 115%, arredondando para cima. Deixe vazio para um item sem oferta de estoque. Só consumíveis, materiais e ferramentas podem ter esse preço."
        path="stockPrice"
        value={values.stockPrice}
        onChange={(stockPrice) => set({ ...values, stockPrice })}
        errors={errors}
      />
      <TextField
        label="Lote"
        help="Quantidade de cópias por compra no estoque e por lote na revenda. Exemplo: com lote 10, o jogador recebe 10 flechas por compra e vende em grupos de 10. O lote começa em 1 e só pode ser maior com preço de estoque."
        path="stockQuantity"
        value={values.stockQuantity}
        onChange={(stockQuantity) => set({ ...values, stockQuantity })}
        errors={errors}
      />
      <SelectField
        label="Coleção do booster"
        help="Define de qual coleção saem as cartas quando o jogador abre o booster. Exemplo: ao escolher Bosque, o booster sorteia entre as cartas publicadas elegíveis de Bosque. Todo booster precisa de uma coleção. Para as demais categorias, deixe em Nenhuma."
        path="boosterCollectionId"
        value={values.boosterCollectionId}
        options={(collections ?? []).map((c) => ({
          value: c.id,
          label: c.name,
        }))}
        onChange={(boosterCollectionId) =>
          set({ ...values, boosterCollectionId })
        }
        errors={errors}
        emptyLabel="Nenhuma"
      />
      <CheckboxField
        label="Receita"
        checked={values.recipeEnabled}
        onChange={(recipeEnabled) => set({ ...values, recipeEnabled })}
        describedBy={errors.describedBy('recipe')}
      />
      {errors.errorText('recipe')}
      {values.recipeEnabled && (
        <>
          <TextField
            label="Equipamento criado"
            path="recipe.equipmentId"
            value={values.recipeEquipmentId}
            onChange={(recipeEquipmentId) =>
              set({ ...values, recipeEquipmentId })
            }
            errors={errors}
          />
          <MaterialsField
            path="recipe.materials"
            items={values.recipeMaterials}
            onChange={(recipeMaterials) => set({ ...values, recipeMaterials })}
            errors={errors}
          />
          <TextField
            label="Ouro"
            path="recipe.gold"
            value={values.recipeGold}
            onChange={(recipeGold) => set({ ...values, recipeGold })}
            errors={errors}
          />
          <CheckboxField
            label="Consumida ao criar"
            checked={values.recipeConsumed}
            onChange={(recipeConsumed) => set({ ...values, recipeConsumed })}
          />
        </>
      )}
    </>
  )
}

const enemyCategoryOptions = options(
  enemyCategorySchema.options,
  enemyCategoryLabels,
)
const elementOptions = options(elementSchema.options, elementLabels)
const behaviorOptions = options(enemyBehaviorSchema.options, behaviorLabels)

/** "Coisa boa", "Coisa ruim" e "Sem fuga", comuns aos dois eventos. */
function OutcomeFields<T extends RandomEventForm | CombatEventForm>({
  values,
  set,
  errors,
}: {
  values: T
  set: (values: T) => void
  errors: Errors
}) {
  return (
    <>
      <TextField
        label="Coisa boa"
        path="goodOutcome.text"
        value={values.goodOutcome}
        onChange={(goodOutcome) => set({ ...values, goodOutcome })}
        errors={errors}
        multiline
      />
      <TextField
        label="Coisa ruim"
        path="badOutcome.text"
        value={values.badOutcome}
        onChange={(badOutcome) => set({ ...values, badOutcome })}
        errors={errors}
        multiline
      />
      <CheckboxField
        label="Sem fuga"
        checked={values.noEscape}
        describedBy={errors.describedBy('noEscape')}
        onChange={(noEscape) => set({ ...values, noEscape })}
      />
      {errors.errorText('noEscape')}
    </>
  )
}

function RandomEventFields({
  values,
  set,
  errors,
}: {
  values: RandomEventForm
  set: (values: RandomEventForm) => void
  errors: Errors
}) {
  const rules = values.rules
  return (
    <>
      <TextField
        label="Título"
        path="title"
        value={values.title}
        onChange={(title) => set({ ...values, title })}
        errors={errors}
      />
      <TextField
        label="Texto de ambientação"
        path="flavorText"
        value={values.flavorText}
        onChange={(flavorText) => set({ ...values, flavorText })}
        errors={errors}
        multiline
      />
      {!rules && (
        <TextEntriesList
          title="Requisitos"
          help="Requisitos são as condições, em texto, que o jogador precisa cumprir para resolver o evento (README 14.1). Use + para adicionar. Passe o cursor sobre um requisito para editar ou apagar, e arraste a alça (ou use o teclado) para reordenar."
          noun="requisito"
          texts={requirementTexts}
          path="requirements"
          values={values.requirements}
          set={(requirements) => set({ ...values, requirements })}
          errors={errors}
        />
      )}
      <section aria-label="Regras executáveis">
        <h3>Regras executáveis</h3>
        <p className="lab-section-intro">
          Marcado: o jogo resolve o evento sozinho, com requisitos pagáveis,
          passos ordenados da coisa boa e da coisa ruim e o limiar de fuga; os
          requisitos em texto viram requisitos executáveis. Desmarcado: o evento
          só mostra os requisitos em texto, e os requisitos executáveis, os
          passos e o limiar configurados aqui são descartados (README 14.1).
        </p>
        <CheckboxField
          label="Usar regras executáveis"
          checked={rules !== undefined}
          onChange={(checked) =>
            set({
              ...values,
              rules: checked
                ? {
                    requirements: values.requirements.map((text) => ({
                      text,
                    })),
                    goodSteps: [],
                    badSteps: [],
                    threshold: '',
                  }
                : undefined,
            })
          }
        />
        {rules && (
          <>
            {(
              [
                ['requirements', 'requirements', 'Requisitos executáveis'],
                ['goodSteps', 'goodOutcome.steps', 'Passos da coisa boa'],
                ['badSteps', 'badOutcome.steps', 'Passos da coisa ruim'],
              ] as const
            ).map(([key, path, label]) => (
              <EventRuleList
                key={path}
                label={label}
                path={path}
                value={rules[key]}
                onChange={(value) =>
                  set({ ...values, rules: { ...rules, [key]: value } })
                }
                errors={errors}
              />
            ))}
            <TextField
              label="Limiar de fuga (vazio usa o padrão)"
              path="escapeThreshold"
              value={rules.threshold}
              onChange={(threshold) =>
                set({ ...values, rules: { ...rules, threshold } })
              }
              errors={errors}
            />
          </>
        )}
      </section>
      <OutcomeFields values={values} set={set} errors={errors} />
    </>
  )
}

/** Campos de um inimigo; os rótulos levam "do inimigo {n}" (D-45). */
function EnemyFields({
  enemy,
  index,
  set,
  errors,
  finalBoss = false,
}: {
  enemy: EnemyForm
  index: number
  set: (enemy: EnemyForm) => void
  errors: Errors
  finalBoss?: boolean
}) {
  const n = index + 1
  const suffix = ` do inimigo ${n}${finalBoss ? ' do chefe final' : ''}`
  const path = (field: string) =>
    `${finalBoss ? 'completion.finalBoss.' : ''}enemies.${index}.${field}`
  return (
    <>
      <TextField
        label={`Nome${suffix}`}
        path={path('name')}
        value={enemy.name}
        onChange={(name) => set({ ...enemy, name })}
        errors={errors}
      />
      <TextField
        label={`Texto de ambientação${suffix}`}
        path={path('flavorText')}
        value={enemy.flavorText}
        onChange={(flavorText) => set({ ...enemy, flavorText })}
        errors={errors}
        multiline
      />
      <TextField
        label={`Quantidade${suffix}`}
        path={path('count')}
        value={enemy.count}
        onChange={(count) => set({ ...enemy, count })}
        errors={errors}
      />
      <fieldset aria-describedby={errors.describedBy(path('enemyTypes'))}>
        <legend>{`Tipos${suffix}`}</legend>
        {errors.errorText(path('enemyTypes'))}
        {enemyTypeOrder.map((enemyType) => (
          <CheckboxField
            key={enemyType}
            label={enemyTypeLabels[enemyType]}
            checked={enemy.enemyTypes.includes(enemyType)}
            onChange={(checked) =>
              set({
                ...enemy,
                enemyTypes: enemyTypeOrder.filter((t) =>
                  t === enemyType ? checked : enemy.enemyTypes.includes(t),
                ),
              })
            }
          />
        ))}
      </fieldset>
      <TextField
        label={`Criatura${suffix}`}
        labelAction={<CreatureHelp />}
        path={path('creature')}
        value={enemy.creature}
        onChange={(creature) => set({ ...enemy, creature })}
        errors={errors}
      />
      <SelectField
        label={`Categoria${suffix}`}
        path={path('enemyCategory')}
        value={enemy.enemyCategory}
        options={enemyCategoryOptions}
        explanations={enemyCategoryHelp}
        onChange={(enemyCategory) => set({ ...enemy, enemyCategory })}
        errors={errors}
      />
      <SelectField
        label={`Elemento${suffix}`}
        path={path('element')}
        value={enemy.element}
        options={elementOptions}
        onChange={(element) => set({ ...enemy, element })}
        errors={errors}
        emptyLabel="Sem elemento"
      />
      <TextField
        label={`Vida${suffix}`}
        path={path('health')}
        value={enemy.health}
        onChange={(health) => set({ ...enemy, health })}
        errors={errors}
      />
      {modifierOrder.map((modifier) => (
        <TextField
          key={modifier}
          label={`${termCatalog[modifier].name}${suffix}`}
          path={path(`modifiers.${modifier}`)}
          value={enemy.modifiers[modifier]}
          onChange={(value) =>
            set({
              ...enemy,
              modifiers: { ...enemy.modifiers, [modifier]: value },
            })
          }
          errors={errors}
        />
      ))}
      <TextField
        label={`Vigor${suffix}`}
        path={path('vigor')}
        value={enemy.vigor}
        onChange={(vigor) => set({ ...enemy, vigor })}
        errors={errors}
      />
      <AbilityFields
        enemy
        label={`Habilidades${suffix}`}
        listPath={path('abilities')}
        items={enemy.abilities}
        onChange={(abilities) => set({ ...enemy, abilities })}
        errors={errors}
      />
      <TextField
        label={`Regras de combate${suffix} (JSON)`}
        path={path('combatRules')}
        value={enemy.combatRules ?? ''}
        onChange={(combatRules) => set({ ...enemy, combatRules })}
        errors={errors}
        multiline
        includeChildErrors
      />
      <SelectField
        label={`Comportamento${suffix}`}
        path={path('behavior')}
        value={enemy.behavior}
        options={behaviorOptions}
        explanations={behaviorHelp}
        onChange={(behavior) => set({ ...enemy, behavior })}
        errors={errors}
      />
    </>
  )
}

function CombatEventFields({
  values,
  set,
  errors,
}: {
  values: CombatEventForm
  set: (values: CombatEventForm) => void
  errors: Errors
}) {
  return (
    <>
      <TextField
        label="Título"
        path="title"
        value={values.title}
        onChange={(title) => set({ ...values, title })}
        errors={errors}
      />
      <TextField
        label="Texto de ambientação"
        path="flavorText"
        value={values.flavorText}
        onChange={(flavorText) => set({ ...values, flavorText })}
        errors={errors}
        multiline
      />
      <ListField
        label="Inimigos"
        path="enemies"
        items={values.enemies}
        onChange={(enemies) => set({ ...values, enemies })}
        newItem={emptyEnemy}
        errors={errors}
        renderItem={(enemy, index, setEnemy) => (
          <EnemyFields
            enemy={enemy}
            index={index}
            set={setEnemy}
            errors={errors}
          />
        )}
      />
      <TextField
        label="Limiar de fuga (vazio usa o padrão)"
        path="escapeThreshold"
        value={values.escapeThreshold ?? ''}
        onChange={(escapeThreshold) => set({ ...values, escapeThreshold })}
        errors={errors}
      />
      {values.goodSteps === undefined && (
        <button type="button" onClick={() => set({ ...values, goodSteps: [] })}>
          Definir vitória sem passos
        </button>
      )}
      <EventRuleList
        label="Passos da vitória"
        path="goodOutcome.steps"
        value={values.goodSteps ?? []}
        onChange={(goodSteps) => set({ ...values, goodSteps })}
        errors={errors}
        combat
      />
      {values.badSteps === undefined && (
        <button type="button" onClick={() => set({ ...values, badSteps: [] })}>
          Definir derrota sem passos
        </button>
      )}
      <EventRuleList
        label="Passos da derrota"
        path="badOutcome.steps"
        value={values.badSteps ?? []}
        onChange={(badSteps) => set({ ...values, badSteps })}
        errors={errors}
        combat
      />
      <OutcomeFields values={values} set={set} errors={errors} />
    </>
  )
}

function CompletionFields({
  completion,
  set,
  errors,
}: {
  completion: DimensionForm['completion']
  set: (completion: DimensionForm['completion']) => void
  errors: Errors
}) {
  return (
    <fieldset aria-describedby={errors.describedBy('completion')}>
      <legend>Conclusão</legend>
      {errors.errorText('completion')}
      <CheckboxField
        label="Tem conclusão"
        checked={completion !== null}
        onChange={(checked) =>
          set(
            checked
              ? {
                  zoneTitle: '',
                  requirement: [],
                  grandPrize: { cards: [], gold: '0' },
                  finalBoss: null,
                }
              : null,
          )
        }
      />
      {completion && (
        <>
          <TextField
            label="Zona de conclusão"
            path="completion.zoneTitle"
            value={completion.zoneTitle}
            onChange={(zoneTitle) => set({ ...completion, zoneTitle })}
            errors={errors}
          />
          <ListField
            label="Requisito"
            path="completion.requirement"
            items={completion.requirement}
            onChange={(requirement) => set({ ...completion, requirement })}
            newItem={() => ({ cardId: '', count: '1' })}
            errors={errors}
            renderItem={(item, index, update) => (
              <>
                <TextField
                  label={`Item de conclusão ${index + 1}`}
                  path={`completion.requirement.${index}.cardId`}
                  value={item.cardId}
                  onChange={(cardId) => update({ ...item, cardId })}
                  errors={errors}
                />
                <TextField
                  label={`Quantidade ${index + 1}`}
                  path={`completion.requirement.${index}.count`}
                  value={item.count}
                  onChange={(count) => update({ ...item, count })}
                  errors={errors}
                />
              </>
            )}
          />
          <fieldset
            aria-describedby={errors.describedBy('completion.grandPrize')}
          >
            <legend>Prêmio máximo</legend>
            {errors.errorText('completion.grandPrize')}
            <ListField
              label="Cartas do prêmio máximo"
              path="completion.grandPrize.cards"
              items={completion.grandPrize.cards}
              onChange={(cards) =>
                set({
                  ...completion,
                  grandPrize: { ...completion.grandPrize, cards },
                })
              }
              newItem={() => ({ cardId: '', copies: '1' })}
              errors={errors}
              renderItem={(item, index, update) => (
                <>
                  <TextField
                    label={`Carta ${index + 1} do prêmio máximo`}
                    path={`completion.grandPrize.cards.${index}.cardId`}
                    value={item.cardId}
                    onChange={(cardId) => update({ ...item, cardId })}
                    errors={errors}
                  />
                  <TextField
                    label={`Quantidade ${index + 1} do prêmio máximo`}
                    path={`completion.grandPrize.cards.${index}.copies`}
                    value={item.copies}
                    onChange={(copies) => update({ ...item, copies })}
                    errors={errors}
                  />
                </>
              )}
            />
            <TextField
              label="Ouro do prêmio máximo"
              path="completion.grandPrize.gold"
              value={completion.grandPrize.gold}
              onChange={(gold) =>
                set({
                  ...completion,
                  grandPrize: { ...completion.grandPrize, gold },
                })
              }
              errors={errors}
            />
          </fieldset>
          <FinalBossFields
            boss={completion.finalBoss}
            set={(finalBoss) => set({ ...completion, finalBoss })}
            errors={errors}
          />
        </>
      )}
    </fieldset>
  )
}

type FinalBossForm = NonNullable<DimensionForm['completion']>['finalBoss']

function FinalBossFields({
  boss,
  set,
  errors,
}: {
  boss: FinalBossForm
  set: (boss: FinalBossForm) => void
  errors: Errors
}) {
  return (
    <fieldset aria-describedby={errors.describedBy('completion.finalBoss')}>
      <legend>Chefe final</legend>
      {errors.errorText('completion.finalBoss')}
      <CheckboxField
        label="Tem chefe final"
        checked={boss !== null}
        onChange={(checked) =>
          set(
            checked
              ? { title: '', flavorText: '', enemies: [], noEscape: false }
              : null,
          )
        }
      />
      {boss && (
        <>
          <TextField
            label="Título do chefe final"
            path="completion.finalBoss.title"
            value={boss.title}
            onChange={(title) => set({ ...boss, title })}
            errors={errors}
          />
          <TextField
            label="Texto de ambientação do chefe final"
            path="completion.finalBoss.flavorText"
            value={boss.flavorText}
            onChange={(flavorText) => set({ ...boss, flavorText })}
            errors={errors}
            multiline
          />
          <ListField
            label="Inimigos do chefe final"
            path="completion.finalBoss.enemies"
            items={boss.enemies}
            onChange={(enemies) => set({ ...boss, enemies })}
            newItem={emptyEnemy}
            errors={errors}
            renderItem={(enemy, index, update) => (
              <EnemyFields
                enemy={enemy}
                index={index}
                set={update}
                errors={errors}
                finalBoss
              />
            )}
          />
          <CheckboxField
            label="Sem fuga"
            checked={boss.noEscape}
            onChange={(noEscape) => set({ ...boss, noEscape })}
            describedBy={errors.describedBy('completion.finalBoss.noEscape')}
          />
          {errors.errorText('completion.finalBoss.noEscape')}
          <TextField
            label="Limiar de fuga do chefe final (vazio usa o padrão)"
            path="completion.finalBoss.escapeThreshold"
            value={boss.escapeThreshold ?? ''}
            onChange={(escapeThreshold) => set({ ...boss, escapeThreshold })}
            errors={errors}
          />
        </>
      )}
    </fieldset>
  )
}

/** Carta de Dimensão (REQ-31); "Zona de chegada" vazia = `null` (sorteada). */
function DimensionFields({
  values,
  set,
  errors,
}: {
  values: DimensionForm
  set: (values: DimensionForm) => void
  errors: Errors
}) {
  return (
    <>
      <TextField
        label="Nome"
        path="name"
        value={values.name}
        onChange={(name) => set({ ...values, name })}
        errors={errors}
      />
      <TextField
        label="Texto de ambientação"
        path="flavorText"
        value={values.flavorText}
        onChange={(flavorText) => set({ ...values, flavorText })}
        errors={errors}
        multiline
      />
      <TextField
        label="Ordem de lançamento"
        path="releaseOrder"
        value={values.releaseOrder}
        onChange={(releaseOrder) => set({ ...values, releaseOrder })}
        errors={errors}
      />
      <TextEntriesList
        title="Coleções estendidas"
        help="Coleções cujas cartas esta dimensão acrescenta ao jogo, pelo ID da coleção (README 27). Use + para adicionar. Passe o cursor sobre uma coleção para editar ou apagar, e arraste a alça (ou use o teclado) para reordenar."
        noun="coleção estendida"
        texts={collectionTexts}
        path="extendedCollectionIds"
        values={values.extendedCollectionIds}
        set={(extendedCollectionIds) =>
          set({ ...values, extendedCollectionIds })
        }
        errors={errors}
      />
      <TextEntriesList
        title="Reprints"
        help="Coleções já lançadas que esta dimensão reimprime, pelo ID da coleção. A carta reimpressa é a mesma carta e mantém a raridade (README 27 e 24.3). Use + para adicionar, e passe o cursor sobre uma coleção para editar ou apagar."
        noun="reprint"
        texts={collectionTexts}
        path="reprintCollectionIds"
        values={values.reprintCollectionIds}
        set={(reprintCollectionIds) => set({ ...values, reprintCollectionIds })}
        errors={errors}
      />
      <TextField
        label="Zona de chegada"
        path="arrivalZoneTitle"
        value={values.arrivalZoneTitle}
        onChange={(arrivalZoneTitle) => set({ ...values, arrivalZoneTitle })}
        errors={errors}
      />
      <EffectFields
        paymentSource="dimension"
        items={values.effects}
        onChange={(effects) => set({ ...values, effects })}
        errors={errors}
        polarized
      />
      <ZoneDeckFields
        path="rewardDecks"
        label="Decks de recompensas"
        items={values.rewardDecks}
        onChange={(rewardDecks) => set({ ...values, rewardDecks })}
        errors={errors}
      />
      <CompletionFields
        completion={values.completion}
        set={(completion) => set({ ...values, completion })}
        errors={errors}
      />
      <ZoneDeckFields
        path="eventDecks"
        label="Decks de eventos"
        items={values.eventDecks ?? []}
        onChange={(eventDecks) => set({ ...values, eventDecks })}
        errors={errors}
      />
    </>
  )
}

/** Montaria (REQ-83, README 26): sem categoria; o backend confere as combinações (D-38). */
function MountFields({
  values,
  set,
  errors,
}: {
  values: MountForm
  set: (values: MountForm) => void
  errors: Errors
}) {
  return (
    <>
      <TextField
        label="Nome"
        path="name"
        value={values.name}
        onChange={(name) => set({ ...values, name })}
        errors={errors}
      />
      <TextField
        label="Texto de ambientação"
        path="flavorText"
        value={values.flavorText}
        onChange={(flavorText) => set({ ...values, flavorText })}
        errors={errors}
        multiline
      />
      <SelectField
        label="Raridade"
        path="rarity"
        value={values.rarity}
        options={rarityOptions}
        explanations={rarityHelp}
        onChange={(rarity) => set({ ...values, rarity })}
        errors={errors}
      />
      <fieldset aria-describedby={errors.describedBy('mountTypes')}>
        <legend>Tipos</legend>
        {errors.errorText('mountTypes')}
        {enemyTypeOrder.map((enemyType) => (
          <CheckboxField
            key={enemyType}
            label={enemyTypeLabels[enemyType]}
            checked={values.mountTypes.includes(enemyType)}
            onChange={(checked) =>
              set({
                ...values,
                mountTypes: enemyTypeOrder.filter((t) =>
                  t === enemyType ? checked : values.mountTypes.includes(t),
                ),
              })
            }
          />
        ))}
      </fieldset>
      <TextField
        label="Criatura"
        labelAction={<CreatureHelp />}
        path="creature"
        value={values.creature}
        onChange={(creature) => set({ ...values, creature })}
        errors={errors}
      />
      <EffectFields
        items={values.effects}
        onChange={(effects) => set({ ...values, effects })}
        errors={errors}
        paymentSource="mount"
      />
      <AbilityFields
        mount
        items={values.abilities}
        onChange={(abilities) => set({ ...values, abilities })}
        errors={errors}
      />
    </>
  )
}

function ZoneDeckFields({
  path,
  label,
  items,
  onChange,
  errors,
}: {
  path: 'rewardDecks' | 'eventDecks'
  label: string
  items: DimensionForm['rewardDecks']
  onChange: (decks: DimensionForm['rewardDecks']) => void
  errors: Errors
}) {
  return (
    <ListField
      label={label}
      path={path}
      items={items}
      onChange={onChange}
      newItem={(): DimensionForm['rewardDecks'][number] => ({
        zoneType: '',
        cards: [],
      })}
      errors={errors}
      renderItem={(deck, index, setDeck) => {
        const suffix = ` do deck ${index + 1}${path === 'eventDecks' ? ' de eventos' : ''}`
        const deckPath = `${path}.${index}`
        return (
          <>
            <SelectField
              label={`Tipo de zona${suffix}`}
              path={`${deckPath}.zoneType`}
              value={deck.zoneType}
              options={zoneTypeOptions}
              onChange={(zoneType) => setDeck({ ...deck, zoneType })}
              errors={errors}
            />
            <ListField
              label={`Cartas${suffix}`}
              path={`${deckPath}.cards`}
              items={deck.cards}
              onChange={(cards) => setDeck({ ...deck, cards })}
              newItem={() => ({ cardId: '', copies: '' })}
              errors={errors}
              renderItem={(entry, j, setEntry) => (
                <>
                  <TextField
                    label={`Carta ${j + 1}${suffix}`}
                    path={`${deckPath}.cards.${j}.cardId`}
                    value={entry.cardId}
                    onChange={(cardId) => setEntry({ ...entry, cardId })}
                    errors={errors}
                  />
                  <TextField
                    label={`Cópias da carta ${j + 1}${suffix}`}
                    path={`${deckPath}.cards.${j}.copies`}
                    value={entry.copies}
                    onChange={(copies) => setEntry({ ...entry, copies })}
                    errors={errors}
                  />
                </>
              )}
            />
          </>
        )
      }}
    />
  )
}

const questStageTypeOptions = [
  { value: 'interaction', label: 'Interação' },
  { value: 'objectives', label: 'Objetivos' },
  { value: 'randomEvent', label: 'Evento aleatório' },
  { value: 'combatEvent', label: 'Combate' },
] as const satisfies readonly {
  value: QuestStageForm['type']
  label: string
}[]

const questLocationOptions = [
  { value: 'zoneType', label: 'Tipo da zona' },
  { value: 'zoneTitle', label: 'Título da zona' },
] as const

/** Destino da etapa por extenso, para a tabela (REQ-233). */
function questStageDestination(stage: QuestStageForm): string {
  if (stage.locationType === 'zoneTitle') return stage.title
  const zoneType = zoneTypeOptions.find(({ value }) => value === stage.zoneType)
  return zoneType ? zoneType.label : ''
}

/** Campos do tipo da carta (REQ-21, REQ-233). */
function QuestFields({
  values,
  set,
  errors,
}: {
  values: QuestForm
  set: (value: QuestForm) => void
  errors: Errors
}) {
  const stageHelp = questStageFieldHelp
  return (
    <>
      <TextField
        label="Título"
        path="title"
        value={values.title}
        onChange={(title) => set({ ...values, title })}
        errors={errors}
      />
      <TextField
        label="Resumo"
        path="summary"
        value={values.summary}
        onChange={(summary) => set({ ...values, summary })}
        errors={errors}
        multiline
        labelAction={<HelpBadge label="Resumo">{questSummaryHelp}</HelpBadge>}
      />
      <TableField<QuestStageForm>
        label="Etapas da missão"
        noun="etapa"
        path="stages"
        items={values.stages}
        onChange={(stages) => set({ ...values, stages })}
        newItem={emptyQuestStage}
        errors={errors}
        help={questStagesHelp}
        columns={[
          {
            id: 'type',
            header: 'Tipo',
            cell: (stage) =>
              questStageTypeOptions.find(({ value }) => value === stage.type)
                ?.label ?? '',
          },
          { id: 'text', header: 'Texto', cell: (stage) => stage.text },
          {
            id: 'destination',
            header: 'Destino',
            cell: questStageDestination,
          },
        ]}
        getName={(stage) => stage.text || 'sem texto'}
        renderItem={(stage, index, update) => {
          const path = `stages.${index}`
          return (
            <>
              <SelectField
                label="Tipo de etapa"
                path={`${path}.type`}
                value={stage.type}
                options={questStageTypeOptions}
                emptyLabel={null}
                help={stageHelp.type}
                explanations={questStageTypeHelp}
                onChange={(type) => {
                  if (type) update({ ...stage, type })
                }}
                errors={errors}
              />
              <TextField
                label="Texto da etapa"
                path={`${path}.text`}
                value={stage.text}
                onChange={(text) => update({ ...stage, text })}
                errors={errors}
                multiline
                help={stageHelp.text}
              />
              <SelectField
                label="Identificar destino por"
                path={`${path}.location.type`}
                value={stage.locationType}
                options={questLocationOptions}
                emptyLabel={null}
                help={stageHelp.locationType}
                explanations={questLocationHelp}
                onChange={(locationType) => {
                  if (locationType) update({ ...stage, locationType })
                }}
                errors={errors}
              />
              {stage.locationType === 'zoneTitle' ? (
                <TextField
                  label="Título da zona de destino"
                  path={`${path}.location.title`}
                  value={stage.title}
                  onChange={(title) => update({ ...stage, title })}
                  errors={errors}
                  help={stageHelp.title}
                />
              ) : (
                <SelectField
                  label="Tipo da zona de destino"
                  path={`${path}.location.zoneType`}
                  value={stage.zoneType}
                  options={zoneTypeOptions}
                  onChange={(zoneType) => update({ ...stage, zoneType })}
                  errors={errors}
                  help={stageHelp.zoneType}
                />
              )}
              {stage.type === 'objectives' && (
                <>
                  <TextField
                    label="Êxitos em eventos"
                    path={`${path}.randomEventSuccesses`}
                    value={stage.randomEventSuccesses}
                    onChange={(randomEventSuccesses) =>
                      update({ ...stage, randomEventSuccesses })
                    }
                    errors={errors}
                    help={stageHelp.randomEventSuccesses}
                  />
                  <TextField
                    label="Vitórias de pé"
                    path={`${path}.combatVictories`}
                    value={stage.combatVictories}
                    onChange={(combatVictories) =>
                      update({ ...stage, combatVictories })
                    }
                    errors={errors}
                    help={stageHelp.combatVictories}
                  />
                </>
              )}
              {stage.type === 'randomEvent' && (
                <TextField
                  label="ID do evento da coleção"
                  path={`${path}.eventCardId`}
                  value={stage.eventCardId}
                  onChange={(eventCardId) => update({ ...stage, eventCardId })}
                  errors={errors}
                  help={stageHelp.eventCardId}
                />
              )}
              {stage.type === 'combatEvent' && (
                <TextField
                  label="Combate embutido (JSON)"
                  path={`${path}.combat`}
                  value={stage.combat}
                  onChange={(combat) => update({ ...stage, combat })}
                  errors={errors}
                  multiline
                  includeChildErrors
                  help={stageHelp.combat}
                />
              )}
            </>
          )
        }}
      />
      <EventRuleList
        label="Recompensas"
        path="rewards"
        value={values.rewards}
        onChange={(rewards) => set({ ...values, rewards })}
        errors={errors}
        quest
      />
    </>
  )
}

function TypeFields({
  values,
  set,
  errors,
  tags,
  context,
  identifier,
}: {
  values: CardFormValues
  set: (values: CardFormValues) => void
  errors: Errors
  tags: readonly string[]
  context: ZoneContext
  identifier: ReactNode
}) {
  const setType = (next: TypeForm): void =>
    set({ ...next, artAssetId: values.artAssetId })
  switch (values.type) {
    case 'zoneQuest':
      return <QuestFields values={values} set={setType} errors={errors} />
    case 'zone':
      return (
        <ZoneFields
          values={values}
          set={setType}
          errors={errors}
          context={context}
          identifier={identifier}
        />
      )
    case 'attribute':
      return <AttributeFields values={values} set={setType} errors={errors} />
    case 'equipment':
      return (
        <EquipmentFields
          values={values}
          set={setType}
          errors={errors}
          tags={tags}
          cardId={context.cardId ?? `${context.collectionId}.${values.slug}`}
        />
      )
    case 'item':
      return (
        <ItemFields values={values} set={setType} errors={errors} tags={tags} />
      )
    case 'randomEvent':
      return <RandomEventFields values={values} set={setType} errors={errors} />
    case 'combatEvent':
      return <CombatEventFields values={values} set={setType} errors={errors} />
    case 'dimension':
      return <DimensionFields values={values} set={setType} errors={errors} />
    case 'mount':
      return <MountFields values={values} set={setType} errors={errors} />
    default: {
      const _exhaustive: never = values
      return _exhaustive
    }
  }
}

/** Carta aberta no formulário: salva (`cardId`) ou nova (`null`). */
export interface OpenedCard {
  cardId: string | null
  status: ContentStatus
  values: CardFormValues
  imageUrl?: string | null
  /** Texto inicial da área de status (ex.: "Cópia criada.", REQ-23). */
}

/** Nome da carta nos diálogos do REQ-23: "Nome" ou "Título" do tipo. */
function cardName(values: CardFormValues): string {
  return 'name' in values ? values.name : values.title
}

/** Diálogo aberto pelos botões do REQ-23. */
type Confirming = null | 'publish' | 'delete'

function ZoneRegistration({
  kind,
  collectionId,
  onClose,
  publishedQuest,
  trigger,
}: {
  kind: ZoneReferenceKind
  collectionId: string
  onClose: () => void
  publishedQuest: boolean
  trigger: HTMLInputElement | null
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const setToastContainer = useContext(LabToastContainerContext)
  const headingId = useId()
  const { label, type } = registration[kind]
  const [savedDraft, setSavedDraft] = useState(false)
  const [initial] = useState(() => {
    const values = emptyForm(type)
    return kind === 'material' && values.type === 'item'
      ? { ...values, itemCategory: 'material' as const }
      : values
  })
  useEffect(() => {
    const dialog = ref.current
    if (dialog === null) return
    dialog.showModal()
    setToastContainer(dialog)
    return () => {
      setToastContainer(null)
      dialog.close()
      trigger?.focus()
    }
  }, [setToastContainer, trigger])
  return createPortal(
    <dialog
      ref={ref}
      className="lab-guided-dialog lab-zone-registration"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault()
        if (event.target === event.currentTarget) {
          ref.current
            ?.querySelector<HTMLButtonElement>('[data-cancel-registration]')
            ?.click()
        }
      }}
    >
      <h3 id={headingId}>{label}</h3>
      {kind === 'quest' && (
        <p>A etapa deve apontar para uma zona já cadastrada nesta coleção.</p>
      )}
      {kind === 'stock' && (
        <p>
          Para aparecer no Estoque, o item precisa ser consumível, material ou
          ferramenta e ter preço de estoque.
        </p>
      )}
      {kind === 'material' && (
        <p>O Ferreiro aceita apenas itens da categoria Material.</p>
      )}
      {publishedQuest && (
        <p>Publique a missão para vinculá-la a esta zona publicada.</p>
      )}
      <CardForm
        collectionId={collectionId}
        opened={{ cardId: null, status: 'draft', values: initial }}
        onSaved={(_, status) => {
          if (publishedQuest && status === 'draft') setSavedDraft(true)
          else onClose()
        }}
        onDuplicated={() => {}}
        onDeleted={() => {}}
        onDirtyChange={() => {}}
        registrationCancel={{ onClose, savedDraft }}
      />
    </dialog>,
    trigger?.closest('.lab-editor') ?? document.body,
  )
}

/**
 * Formulário de carta (REQ-21 e REQ-187). Depois de salvar uma
 * edição, mostra a carta devolvida sem recarregar.
 * `onDirtyChange` leva as alterações não salvas à guarda do editor (REQ-24,
 * D-43).
 */
export function CardForm({
  collectionId,
  opened,
  onSaved,
  onDuplicated,
  onDeleted,
  onDirtyChange,
  registrationCancel,
}: {
  collectionId: string
  opened: OpenedCard
  onSaved: (cardId: string, status: ContentStatus) => void
  /** O backend criou a cópia; quem abriu o formulário abre a cópia. */
  onDuplicated: (copy: EditorCard) => void
  /** A carta foi apagada; quem abriu o formulário o fecha. */
  onDeleted: () => void
  onDirtyChange: (dirty: boolean) => void
  registrationCancel?: { onClose: () => void; savedDraft: boolean }
}) {
  const isNew = opened.cardId === null
  const titleId = useId()
  const [cardId, setCardId] = useState(opened.cardId)
  const [status, setStatus] = useState(opened.status)
  const [initial, setInitial] = useState(opened.values)
  const [savedImageUrl, setSavedImageUrl] = useState(opened.imageUrl ?? null)
  const [values, setValues] = useState(opened.values)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>([])
  const [confirming, setConfirming] = useState<Confirming>(null)
  const create = useCreateCard()
  const save = useSaveCard(isNew)
  const publish = usePublishCard()
  const publishNew = usePublishNewCard()
  const artTrigger = useRef<HTMLButtonElement>(null)
  const artDialog = useRef<HTMLDialogElement>(null)
  const duplicate = useDuplicateCard()
  const remove = useDeleteCard()
  const upload = useUploadAsset()
  const [uploadedArt, setUploadedArt] = useState<Asset | null>(null)
  const busy =
    upload.isPending ||
    create.isPending ||
    save.isPending ||
    publish.isPending ||
    publishNew.isPending ||
    duplicate.isPending ||
    remove.isPending
  const errors = useFieldErrors(fieldErrors)
  // sugestões de etiqueta: a consulta já existe para a seção "Coleções" (cache)
  const tags = useEditorCollection(collectionId).data?.tags ?? []

  const dirty = !sameForm(values, initial)
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])

  const linkedLibrary = useEditorLinkedAssets()
  const legacyLibrary = useEditorAssets(linkedLibrary.isError)
  const library = linkedLibrary.data ?? legacyLibrary.data ?? []
  const usesLinkedArt =
    values.type !== 'attribute' ||
    (values.attributeKind !== '' &&
      (values.attributeKind !== 'basic' || values.attributeArt === 'exclusive'))
  const assets =
    uploadedArt !== null && !library.some(({ id }) => id === uploadedArt.id)
      ? [...library, uploadedArt]
      : library
  const art = usesLinkedArt
    ? assets.find((asset) => asset.id === values.artAssetId)
    : undefined
  const linkedNames = new Map(
    linkedLibrary.data?.map(({ id, linkedCards }) => [
      id,
      linkedCards.map(({ name }) => name),
    ]),
  )
  const artOptions = assets.map((asset) =>
    assetPickerOption(asset, linkedNames.get(asset.id)),
  )

  const input = toInput(values)
  const imageUrl = usesLinkedArt
    ? (art?.url ??
      (values.artAssetId === initial.artAssetId ? savedImageUrl : null))
    : null
  const saveDisabled = input === null || busy
  const publishDisabled =
    busy ||
    status !== 'draft' ||
    (isNew ? input === null : cardId === null || dirty)

  function openArt(): void {
    artDialog.current?.showModal()
  }

  function closeArt(): void {
    artDialog.current?.close()
    artTrigger.current?.focus()
  }

  function onSuccess(result: EditorCard): void {
    const next = formFromCard(result.card)
    setInitial(next)
    setSavedImageUrl(result.card.imageUrl)
    setValues(next)
    setCardId(result.card.id)
    setStatus(result.status)
    onDirtyChange(false)
    onSaved(result.card.id, result.status)
  }

  /** Limpa os erros por campo antes de um envio. */
  function startRequest(): void {
    setFieldErrors([])
  }

  function onConfirm(): void {
    const action = confirming
    setConfirming(null)
    if (action === null) return
    startRequest()
    if (action === 'publish' && isNew && input !== null) {
      publishNew.mutate(
        {
          collectionId,
          cardId,
          input: cardId === null || dirty ? input : null,
          onDraft: (draft) => {
            setCardId(draft.card.id)
            setInitial(values)
            setSavedImageUrl(draft.card.imageUrl)
            onDirtyChange(false)
          },
        },
        {
          onSuccess,
          onError,
        },
      )
    } else if (action === 'publish' && cardId !== null) {
      publish.mutate(cardId, {
        onSuccess,
        onError,
      })
    } else if (action === 'delete' && cardId !== null) {
      remove.mutate(cardId, { onSuccess: onDeleted, onError })
    }
  }

  function onDuplicate(): void {
    if (cardId === null) return
    startRequest()
    duplicate.mutate(cardId, { onSuccess: onDuplicated, onError })
  }

  function onError(error: Error): void {
    setFieldErrors(error instanceof ContentInvalidError ? error.fields : [])
  }

  function onSubmit(event: FormEvent): void {
    event.preventDefault()
    if (registrationCancel) event.stopPropagation()
    if (input === null || busy) return
    startRequest()
    if (cardId === null) {
      create.mutate({ collectionId, input }, { onSuccess, onError })
    } else {
      save.mutate({ cardId, input }, { onSuccess, onError })
    }
  }

  const identifier = (
    <>
      <TextField
        label="Identificador"
        path="slug"
        value={values.slug}
        onChange={(slug) => setValues({ ...values, slug })}
        errors={errors}
        readOnly={status === 'published'}
      />
      <p>{`Id: ${collectionId}.${values.slug}`}</p>
      <p>{`Situação: ${statusLabels[status]}`}</p>
    </>
  )

  return (
    <div className="lab-card-detail">
      <section aria-labelledby={titleId}>
        <h2 id={titleId}>Carta</h2>
        <form className="lab-card-fields" noValidate onSubmit={onSubmit}>
          {values.type !== 'zone' && identifier}
          {values.type === 'attribute' && (
            <SelectField
              label="Tipo"
              path="attributeKind"
              value={values.attributeKind}
              options={attributeKindOptions}
              onChange={(attributeKind) =>
                setValues({
                  ...values,
                  attributeKind,
                  attributeArt:
                    attributeKind === 'basic' || attributeKind === ''
                      ? values.attributeArt
                      : 'exclusive',
                })
              }
              errors={errors}
            />
          )}
          <fieldset className="lab-card-art">
            <legend>Arte</legend>
            {values.type === 'attribute' &&
              values.attributeKind === 'basic' && (
                <SelectField
                  label="Classificação da arte"
                  path="attributeArt"
                  value={values.attributeArt}
                  options={[
                    { value: 'standard', label: 'Padrão' },
                    { value: 'exclusive', label: 'Exclusiva' },
                  ]}
                  onChange={(attributeArt) => {
                    if (attributeArt === '') return
                    setValues({
                      ...values,
                      attributeArt,
                      artAssetId:
                        attributeArt === 'standard' ? '' : values.artAssetId,
                    })
                  }}
                  errors={errors}
                  emptyLabel={null}
                />
              )}
            {usesLinkedArt && (
              <div className="lab-art-field">
                {linkedLibrary.isPending && (
                  <p role="status">Carregando artes…</p>
                )}
                {legacyLibrary.isError && (
                  <p role="status">Não foi possível carregar as artes.</p>
                )}
                <EditorPicker
                  label="Arte"
                  listLabel="Artes disponíveis"
                  selectedId={values.artAssetId}
                  options={[
                    {
                      id: '',
                      value: 'Sem arte',
                      label: 'Sem arte',
                      keywords: ['Sem arte'],
                    },
                    ...artOptions,
                  ]}
                  onChoose={(artAssetId) =>
                    setValues((current) => ({ ...current, artAssetId }))
                  }
                  emptyMessage="Nenhuma arte encontrada."
                  describedBy={errors.describedBy('artAssetId')}
                />
                {errors.errorText('artAssetId')}
                <label>
                  Enviar imagem
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    disabled={busy}
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      event.target.value = ''
                      if (file === undefined) return
                      upload.mutate(
                        {
                          file,
                          origin: {
                            alias: cardName(values),
                            id: values.slug.trim()
                              ? `${collectionId}.${values.slug.trim()}`
                              : '',
                          },
                        },
                        {
                          onSuccess: (asset) => {
                            setUploadedArt(asset)
                            setValues((current) => ({
                              ...current,
                              artAssetId:
                                current.type === 'attribute' &&
                                current.attributeArt === 'standard'
                                  ? current.artAssetId
                                  : asset.id,
                            }))
                          },
                        },
                      )
                    }}
                  />
                </label>
                {upload.isPending && <p aria-live="polite">Enviando imagem…</p>}
                {upload.isError && (
                  <p role="alert">
                    {upload.error instanceof ApiError
                      ? upload.error.message
                      : unavailable}
                  </p>
                )}
              </div>
            )}
            {imageUrl === null ? (
              <p className="lab-art-empty">Esta carta não tem arte vinculada</p>
            ) : (
              <div className="lab-art-preview">
                <button
                  type="button"
                  ref={artTrigger}
                  aria-label="Ampliar arte da carta"
                  aria-haspopup="dialog"
                  onClick={openArt}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    openArt()
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.key === 'ContextMenu' ||
                      (event.shiftKey && event.key === 'F10')
                    ) {
                      event.preventDefault()
                      openArt()
                    }
                  }}
                >
                  <img src={imageUrl} alt="Arte da carta" />
                </button>
                <dialog
                  ref={artDialog}
                  className="lab-art-dialog"
                  aria-label={`Carta ampliada: ${cardName(values)}`}
                  onClick={closeArt}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    closeArt()
                  }}
                  onCancel={(event) => {
                    event.preventDefault()
                    closeArt()
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault()
                      event.stopPropagation()
                      closeArt()
                    }
                  }}
                >
                  <img src={imageUrl} alt="Arte da carta" />
                </dialog>
              </div>
            )}
          </fieldset>
          <TypeFields
            values={values}
            set={setValues}
            errors={errors}
            tags={tags}
            identifier={identifier}
            context={{ collectionId, cardId, status }}
          />
          <div className="lab-actions">
            <Tooltip text="O rascunho fica disponível no Editor.">
              {(props) => (
                <span
                  {...props}
                  className="lab-action-help"
                  tabIndex={saveDisabled ? 0 : undefined}
                  role={saveDisabled ? 'group' : undefined}
                  aria-label={
                    saveDisabled ? 'Ajuda para salvar rascunho' : undefined
                  }
                >
                  <button
                    type="submit"
                    disabled={saveDisabled}
                    aria-describedby={props['aria-describedby']}
                  >
                    Salvar rascunho
                  </button>
                </span>
              )}
            </Tooltip>
            <HelpBadge label="rascunho">{saveDraftHelp}</HelpBadge>
            <Tooltip text="A API valida a publicação. Se aprovada, a carta fica disponível no catálogo e no jogo.">
              {(props) => (
                <span
                  {...props}
                  className="lab-action-help"
                  tabIndex={publishDisabled ? 0 : undefined}
                  role={publishDisabled ? 'group' : undefined}
                  aria-label={
                    publishDisabled ? 'Ajuda para publicar' : undefined
                  }
                >
                  <button
                    type="button"
                    disabled={publishDisabled}
                    aria-describedby={props['aria-describedby']}
                    onClick={() => setConfirming('publish')}
                  >
                    Publicar
                  </button>
                </span>
              )}
            </Tooltip>
            <HelpBadge label="publicação">{publishHelp}</HelpBadge>
            <button
              type="button"
              disabled={isNew || cardId === null || busy}
              onClick={onDuplicate}
            >
              Duplicar
            </button>
            <button
              type="button"
              className="lab-danger"
              disabled={isNew || cardId === null || busy}
              onClick={() => setConfirming('delete')}
            >
              Excluir carta
            </button>
          </div>
          {registrationCancel && (
            <button
              type="button"
              data-cancel-registration
              disabled={busy}
              onClick={registrationCancel.onClose}
            >
              {registrationCancel.savedDraft || cardId !== null
                ? 'Voltar à zona'
                : 'Cancelar'}
            </button>
          )}
        </form>
        {confirming === 'publish' && (
          <ConfirmDialog
            title={`Publicar “${cardName(isNew ? values : initial)}”?`}
            text="Depois de publicada, a carta entra no catálogo e nas partidas, e o identificador não pode mais mudar."
            confirmLabel="Publicar"
            cancelLabel="Cancelar"
            onConfirm={onConfirm}
            onCancel={() => setConfirming(null)}
          />
        )}
        {confirming === 'delete' && (
          <ConfirmDialog
            title={`Excluir “${cardName(initial)}”?`}
            text="A carta será apagada. Não dá para desfazer."
            confirmLabel="Excluir"
            cancelLabel="Cancelar"
            onConfirm={onConfirm}
            onCancel={() => setConfirming(null)}
          />
        )}
      </section>
      {registrationCancel === undefined && (
        <CardPreview
          input={previewInput(values)}
          collectionId={collectionId}
          imageUrl={imageUrl}
        />
      )}
    </div>
  )
}
