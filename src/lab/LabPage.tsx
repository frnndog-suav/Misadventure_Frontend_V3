import { HelpIcon } from '../ui/HelpIcon'
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/http'
import {
  LabConfigInvalidError,
  useLabConfig,
  useResetLabConfig,
  useUpdateLabConfig,
  type LabConfig,
  type LabConfigInvalidDetails,
  type LabConfigPatch,
} from '../api/labConfig'
import { Tooltip } from '../ui/overlays/Tooltip'
import { enemyBehaviorSchema, type EnemyBehavior } from '../api/vocabulary'
import { behaviorLabels } from '../ui/labels'
import { AiSimulationSection } from './AiSimulationSection'
import {
  aiPriorityKeys,
  aiSimulationKeys,
  behaviorHelp,
  fieldHelp,
  valueGroups,
  type NumericKey,
  targetHelp,
} from './configHelp'
import './LabPage.css'

/** Quadros de listas por Comportamento de inimigo (REQ-60; D-169). */
const enemyPriorityGroups = [
  {
    key: 'enemyAbilityPriorities',
    legend: 'Prioridades de habilidades dos inimigos',
    label: '',
    options:
      'selfBuff, continuous, selfBuffOrContinuous, supportWoundedAlly, highestPower, area (Área), finisher (finalizar)',
    help: behaviorHelp,
  },
  {
    key: 'enemyTargetPriorities',
    legend: 'Prioridades de alvo dos inimigos',
    label: 'Alvo: ',
    options:
      'lowestDefense (menor Defesa), lowestHealth (menor vida), lastAttacker (último atacante), highestThreat (maior ameaça), knockoutChance (pode ser nocauteado), healer (curandeiro)',
    help: targetHelp,
  },
] as const
type EnemyPriorityPath =
  `${(typeof enemyPriorityGroups)[number]['key']}.${EnemyBehavior}`

/** Rótulos dos campos (REQ-06, glossário §2.6). A ordem na tela é a dos grupos (D-80). */
const fieldLabels: Record<NumericKey, string> = {
  minPlayers: 'Jogadores (mínimo)',
  maxPlayers: 'Jogadores (máximo)',
  actionPointsPerTurn: 'Pontos de ação por vez',
  initialPeak: 'Pico inicial',
  initialVigor: 'Vigor inicial',
  baseHealth: 'Vida base',
  initialGold: 'Ouro inicial',
  initialHandSize: 'Mão inicial',
  // FEAT-06 (REQ-27)
  minDeckSize: 'Tamanho mínimo da build',
  lockOneEssential: 'Trava (classe com 1 essencial)',
  lockTwoEssentials: 'Trava (classe com 2 essenciais)',
  mapMaxAttempts: 'Tentativas do gerador de mapa',
  defaultAttack: 'Ataque padrão',
  defaultDefense: 'Defesa padrão',
  defaultAccuracy: 'Precisão padrão',
  defaultEvasion: 'Esquiva padrão',
  defaultCelerity: 'Celeridade padrão',
  defaultPiercing: 'Perfuração padrão',
  defaultReflection: 'Reflexão padrão',
  // FEAT-09 (REQ-39)
  maxCopiesPerCard: 'Cópias máximas por carta no deck',
  tcgFolderCapacity: 'Capacidade da pasta de TCG',
  recoverHealthPercent: 'Recuperar: % da vida máxima',
  recoverVigorPercent: 'Recuperar: % do Pico em Vigor',
  recoverHandSize: 'Recuperar: comprar até (cartas na mão)',
  // FEAT-10 (REQ-43)
  inventoryCapacity: 'Capacidade do inventário',
  purseCapacity: 'Capacidade da bolsa',
  // FEAT-32 (REQ-47)
  vaultCapacity: 'Capacidade do cofre',
  vaultDeckSlots: 'Slots de decks do cofre (a build em uso ocupa um)',
  vaultGoldCapacity: 'Capacidade de ouro do cofre',
  maxCombatCycles: 'Máximo de ciclos de combate',
  combatEscapeThreshold: 'Limiar de fuga em combate',
  combatEscapePeakLoss: 'Perda de Pico ao fugir do combate',
  exhaustionPenaltyPercent: 'Penalidade de Exaustão (%)',
  projectileAccuracyBonusPercent: 'Bônus de Precisão de projétil (%)',
  areaDamagePercent: 'Dano em área (%)',
  shieldProjectileDamagePercent: 'Dano de projétil contra escudo (%)',
  channelInterruptDamagePercent: 'Dano para interromper canalização (%)',
  elementAdvantageBonusPercent: 'Bônus de vantagem elemental (%)',
  elementDisadvantagePenaltyPercent: 'Penalidade de desvantagem elemental (%)',
  // FEAT-52 (REQ-361)
  boostMainPercent: 'Reforço: carta principal, até a 5ª (%)',
  boostSecondaryPercent: 'Reforço: carta secundária, até a 5ª (%)',
  boostExtraMainPercent: 'Reforço: carta principal, da 6ª em diante (%)',
  boostExtraSecondaryPercent: 'Reforço: carta secundária, da 6ª em diante (%)',
  boostQuantityPercent: 'Reforço: por carta além da 1ª, até a 5ª (%)',
  boostPairPercent: 'Reforço: dupla do mesmo atributo (%)',
  boostTriplePercent: 'Reforço: trinca do mesmo atributo (%)',
  boostQuadPercent: 'Reforço: quadra do mesmo atributo (%)',
  boostQuintPercent: 'Reforço: 5 ou mais do mesmo atributo (%)',
  boostMixedPairPercent: 'Reforço: dupla mista (%)',
  boostMaxPercent: 'Reforço: teto do bônus (%)',
  // FEAT-53 (REQ-362)
  techniqueDiscardCount: 'Técnica de classe: cartas descartadas',
  techniqueVigorPercent: 'Técnica de classe: custo (% do Pico em Vigor)',
  techniqueUsesPerTurn: 'Técnica de classe: usos por vez',
  escapeVigorPercent: 'Custo de fuga (% do Pico em Vigor)',
  knockoutHealthPercent: 'Vida no respawn (% da vida máxima)',
  knockoutPeakLossPercent: 'Perda de Pico no nocaute (%)',
  knockoutVigorCapPercent: 'Teto de Vigor no respawn (% do Pico)',
  soloKnockoutGoldLossPercent: 'Perda de ouro da bolsa no nocaute solo (%)',
  soloKnockoutWaitRounds: 'Rodadas de espera no nocaute solo',
  questBoardSize: 'Vagas no quadro de missões',
  maxOpenQuests: 'Limite de missões abertas',
  trialMinPeak: 'Pico mínimo para provação',
  mentorBaseGoldCost: 'Custo base do mentor em ouro',
  trialRandomEventTarget: 'Êxitos em eventos para provação',
  trialCombatTarget: 'Vitórias de pé para provação',
  mentorRandomEventTarget: 'Êxitos em eventos para mentor',
  mentorCombatTarget: 'Vitórias de pé para mentor',
  lockSpecializationAdditional: 'Trava de especialização (atributo adicional)',
  lockSpecializationReinforcement:
    'Trava de especialização (reforço de essencial)',
  zoneQuestPeakGain: 'Pico por missão de zona',
  genericQuestPeakGain: 'Pico por missão genérica',
  // FEAT-16 (REQ-71)
  singlesShowcaseSlots: 'Slots da vitrine de singles',
  singlesDecayMax: 'Decaimento dos singles (D20 até)',
  singlesPoolSize: 'Tamanho do pool de singles',
  marketFactorMinPercent: 'Fator do mercado mínimo (%)',
  marketFactorMaxPercent: 'Fator do mercado máximo (%)',
  singlesStockCommon: 'Estoque de single Comum',
  singlesStockUncommon: 'Estoque de single Incomum',
  singlesStockRare: 'Estoque de single Rara',
  singlesStockEpic: 'Estoque de single Épica',
  singlesStockLegendary: 'Estoque de single Lendária',
  singlesPriceCommon: 'Preço base Comum',
  singlesPriceUncommon: 'Preço base Incomum',
  singlesPriceRare: 'Preço base Rara',
  singlesPriceEpic: 'Preço base Épica',
  singlesPriceLegendary: 'Preço base Lendária',
  scarcityStepPercent: 'Escassez por cópia vendida (%)',
  treasureValueCommon: 'Valor de tesouro Comum',
  treasureValueUncommon: 'Valor de tesouro Incomum',
  treasureValueRare: 'Valor de tesouro Rara',
  treasureValueEpic: 'Valor de tesouro Épica',
  treasureValueLegendary: 'Valor de tesouro Lendária',
  boosterPrice: 'Preço do booster',
  boosterCardCount: 'Cartas por booster',
  boosterSalePrice: 'Venda do booster fechado',
  boosterChanceCommon: 'Chance Comum no booster (milésimos)',
  boosterChanceUncommon: 'Chance Incomum no booster (milésimos)',
  boosterChanceRare: 'Chance Rara no booster (milésimos)',
  boosterChanceEpic: 'Chance Épica no booster (milésimos)',
  boosterChanceLegendary: 'Chance Lendária no booster (milésimos)',
  vaultExpansionSlots: 'Slots por expansão do cofre',
  vaultExpansionBasePrice: 'Preço base da expansão do cofre',
  deckSlotExpansionSlots: 'Slots por expansão de deck',
  deckSlotExpansionBasePrice: 'Preço base do slot de deck',
  tcgFolderExpansionSlots: 'Cartas por expansão da pasta de TCG',
  tcgFolderExpansionBasePrice: 'Preço base da expansão da pasta de TCG',
  purseExpansionPricePercent: 'Preço da expansão da bolsa (% da capacidade)',
  vaultGoldExpansionPricePercent:
    'Preço da expansão do ouro do cofre (% da capacidade)',
  // FEAT-17 (REQ-77)
  repairBaseGold: 'Conserto: ouro base',
  repairGoldPerLevel: 'Conserto: ouro por nível de refino',
  repairMarkPercent: 'Desvalorização por marca de reparo (%)',
  realignGold: 'Realinhar — ouro',
  realignThreshold: 'Realinhar — limiar no D20',
  refineGoldPerLevel: 'Refino: ouro por nível',
  refineThreshold1to3: 'Limiar do refino +1 a +3',
  refineThreshold4to6: 'Limiar do refino +4 a +6',
  refineThreshold7to9: 'Limiar do refino +7 a +9',
  refineThreshold10: 'Limiar do refino +10',
  refineBreakFromLevel: 'Refino quebra a partir do nível',
  refineBonusPercent: 'Bônus por nível de refino (%)',
  enchantElementGold: 'Encantamento de elemento: ouro',
  enchantEffectGold: 'Encantamento de efeito: ouro',
  enchantElementThreshold: 'Limiar do encantamento de elemento',
  enchantEffectThreshold: 'Limiar do encantamento de efeito',
  saleRefinePercent: 'Valorização na venda por refino (%)',
  saleEnchantPercent: 'Valorização na venda por encantamento (%)',
  artificerRepairDiscountPercent: 'Desconto do conserto na Oficina (%)',
  artificerMaxRefineLevel: 'Refino máximo na Oficina',
  artificerD20Bonus: 'Bônus do Artífice no D20',
  // FEAT-18 (REQ-82)
  mountPriceCommon: 'Montaria comum: preço base',
  mountPriceUncommon: 'Montaria incomum: preço base',
  mountPriceRare: 'Montaria rara: preço base',
  mountPriceEpic: 'Montaria épica: preço base',
  mountPriceLegendary: 'Montaria lendária: preço base',
  mountInventorySlots: 'Slots do inventário extra da montaria',
  mountFolderCapacity: 'Capacidade da pasta extra da montaria',
  bossPeakGain: 'Pico de derrotar um Chefe',
  dimensionCompletionPeakGain: 'Pico de concluir a dimensão',
  // FEAT-24 (REQ-125): na tela, depois das prioridades dos ajudantes.
  aiSimulationMaxRuns: 'Simulação da IA: máximo de execuções',
  aiSimulationMaxRounds: 'Simulação da IA: rodadas por execução',
  aiTargetMaxKnockoutsPer100Rounds: 'Meta da IA: nocautes por 100 rodadas',
  aiTargetMaxRoundsToComplete: 'Meta da IA: rodadas até concluir',
  // FEAT-45 (REQ-106): no quadro "Prioridades dos ajudantes".
  aiPriorityTolerancePercent: 'Tolerância entre prioridades (%)',
}

const fieldKeys = Object.keys(fieldLabels) as NumericKey[]

/** Sem acento nem maiúsculas, para a busca (REQ-162). */
const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Botão "?" com o texto de ajuda num tooltip (REQ-162, REQ-137). */
function HelpButton({ label, text }: { label: string; text: string }) {
  return (
    <Tooltip text={text}>
      {(props) => (
        <button
          type="button"
          className="help-badge lab-help"
          aria-label={`Sobre ${label}`}
          {...props}
        >
          <HelpIcon />
        </button>
      )}
    </Tooltip>
  )
}
type AiPriorities = LabConfig['values']['aiPlayerPriorities']

const aiPriorityLabels: Record<AiPriorities[number], string> = {
  avoidKnockout: 'Evitar nocaute',
  dimensionCompletion: 'Avançar a conclusão da dimensão',
  quests: 'Fazer missões',
  peak: 'Ganhar Pico',
  gold: 'Ganhar ouro',
}

type ReserveEntry = LabConfig['values']['reserveDeck'][number]
type ReserveDraft = {
  type: ReserveEntry['type']
  weight: string
  amount: string
  cardId: string
}

function reserveDraft(entry: ReserveEntry): ReserveDraft {
  return {
    type: entry.type,
    weight: String(entry.weight),
    amount: entry.type === 'gold' ? String(entry.amount) : '1',
    cardId: entry.type === 'card' ? entry.cardId : '',
  }
}

function ReserveFields({
  entries,
  limits,
  onChange,
  errors,
}: {
  entries: ReserveDraft[]
  limits: NonNullable<LabConfig['limits']['reserveDeck']>
  onChange: (entries: ReserveDraft[]) => void
  errors: LabConfigInvalidDetails['fields']
}) {
  function message(path: string) {
    const reason = errors.find(({ field }) => field === path)?.reason
    if (reason === 'notInteger') return 'Use um número inteiro.'
    if (reason === 'outOfRange') {
      if (path === 'reserveDeck')
        return `Inclua pelo menos ${limits.minEntries} entrada(s).`
      if (path.endsWith('.weight'))
        return `Use um peso de pelo menos ${limits.minWeight}.`
    }
    if (reason) return 'Valor inválido.'
  }
  return (
    <fieldset aria-describedby="lab-reserveDeck-hint">
      <legend>Deck de reserva</legend>
      <HelpButton label="Deck de reserva" text={behaviorHelp.reserveDeck} />
      <p id="lab-reserveDeck-hint" className="lab-hint">
        Mínimo de entradas: {limits.minEntries}. Peso mínimo: {limits.minWeight}
        .
      </p>
      {message('reserveDeck') && (
        <p className="lab-error">{message('reserveDeck')}</p>
      )}
      {entries.map((entry, index) => {
        const path = `reserveDeck.${index}`
        const update = (next: Partial<ReserveDraft>) =>
          onChange(
            entries.map((old, i) => (i === index ? { ...old, ...next } : old)),
          )
        return (
          <fieldset key={index}>
            <legend>Entrada {index + 1}</legend>
            <label>
              Tipo da entrada {index + 1}
              <select
                value={entry.type}
                onChange={(e) =>
                  update({ type: e.target.value === 'card' ? 'card' : 'gold' })
                }
                aria-describedby={
                  message(path + '.type') ? path + '.type-error' : undefined
                }
              >
                <option value="gold">Ouro</option>
                <option value="card">Carta</option>
              </select>
            </label>
            {message(path + '.type') && (
              <p id={path + '.type-error'} className="lab-error">
                {message(path + '.type')}
              </p>
            )}
            {message(path) && <p className="lab-error">{message(path)}</p>}
            {(
              [
                entry.type === 'gold'
                  ? (['amount', 'Quantidade de ouro da entrada'] as const)
                  : (['cardId', 'Carta da entrada'] as const),
                ['weight', 'Peso da entrada'],
              ] as const
            ).map(([key, label]) => {
              const id = `lab-${path}.${key}`
              const error = message(`${path}.${key}`)
              return (
                <div className="lab-field" key={key}>
                  <label htmlFor={id}>
                    {label} {index + 1}
                  </label>
                  <input
                    id={id}
                    form={configFormId}
                    type={key === 'cardId' ? 'text' : 'number'}
                    value={entry[key]}
                    onChange={(e) => update({ [key]: e.target.value })}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? id + '-error' : undefined}
                  />
                  {error && (
                    <span id={id + '-error'} className="lab-error">
                      {error}
                    </span>
                  )}
                </div>
              )
            })}
            <button
              type="button"
              onClick={() => onChange(entries.filter((_, i) => i !== index))}
            >
              Remover entrada {index + 1}
            </button>
          </fieldset>
        )
      })}
      <button
        type="button"
        onClick={() =>
          onChange([
            ...entries,
            reserveDraft({ type: 'gold', amount: 1, weight: limits.minWeight }),
          ])
        }
      >
        Adicionar entrada
      </button>
    </fieldset>
  )
}

const unavailable = 'Servidor indisponível. Tente novamente.'

/** Erro → texto da área de status (D-01): `message` do §1.4 ou genérico. */
function errorText(error: Error): string {
  return error instanceof ApiError ? error.message : unavailable
}

/** Texto por campo, montado de `reason` + `limits` (D-23). Sem texto: só a `message`. */
function fieldErrorText(
  field: NumericKey,
  reason: LabConfigInvalidDetails['fields'][number]['reason'],
  limits: { min: number; max: number },
): string | null {
  switch (reason) {
    case 'outOfRange':
      return `Use um valor entre ${limits.min} e ${limits.max}.`
    case 'notInteger':
      return 'Use um número inteiro.'
    case 'minAboveMax':
      return field === 'marketFactorMinPercent' ||
        field === 'marketFactorMaxPercent'
        ? 'O fator mínimo do mercado não pode passar do máximo.'
        : 'O mínimo de jogadores não pode passar do máximo.'
    case 'sumMismatch':
      return 'As cinco chances do booster precisam somar 1000 milésimos.'
    case 'unknownKey':
    case 'invalidBody':
    case 'invalidPriorities':
      return null
    default: {
      const _exhaustive: never = reason
      return _exhaustive
    }
  }
}

function isFieldKey(field: string | null): field is NumericKey {
  return field !== null && Object.hasOwn(fieldLabels, field)
}

function ConfigForm({
  config,
  tab,
  onSelect,
}: {
  config: LabConfig
  tab: TabId
  onSelect: (tab: TabId) => void
}) {
  const update = useUpdateLabConfig()
  const reset = useResetLabConfig()
  /** Só o que o jogador digitou e ainda não foi salvo. */
  const [edits, setEdits] = useState<Partial<Record<NumericKey, string>>>({})
  const [reserveEdits, setReserveEdits] = useState<ReserveDraft[] | null>(null)
  const [aiPriorityEdits, setAiPriorityEdits] = useState<AiPriorities | null>(
    null,
  )
  const savedAiPriorities = config.values.aiPlayerPriorities
  const aiPriorities = aiPriorityEdits ?? savedAiPriorities
  const [priorityEdits, setPriorityEdits] = useState<
    Partial<Record<EnemyPriorityPath, string>>
  >({})
  const [lastAction, setLastAction] = useState<'save' | 'reset' | null>(null)
  const [query, setQuery] = useState('')

  const shown = (key: NumericKey) => edits[key] ?? String(config.values[key])

  const patch: LabConfigPatch = {}
  let hasEmpty = false
  for (const key of fieldKeys) {
    if (!config.limits[key] || config.values[key] === undefined) continue
    const text = shown(key)
    if (text.trim() === '') hasEmpty = true
    else if (Number(text) !== config.values[key]) patch[key] = Number(text)
  }
  if (reserveEdits) {
    const reserve = reserveEdits.map(
      ({ type, weight, amount, cardId }): ReserveEntry =>
        type === 'gold'
          ? { type, amount: Number(amount), weight: Number(weight) }
          : { type, cardId, weight: Number(weight) },
    )
    hasEmpty ||= reserveEdits.some(
      ({ type, amount, cardId, weight }) =>
        !weight.trim() || !(type === 'gold' ? amount : cardId).trim(),
    )
    if (JSON.stringify(reserve) !== JSON.stringify(config.values.reserveDeck))
      patch.reserveDeck = reserve
  }
  for (const { key } of enemyPriorityGroups) {
    const saved = config.values[key]
    if (!saved) continue
    const next: Record<EnemyBehavior, string[]> = { ...saved }
    for (const behavior of enemyBehaviorSchema.options) {
      const draft = priorityEdits[`${key}.${behavior}`]
      if (draft === undefined) continue
      next[behavior] = draft
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
    }
    // O backend valida os critérios digitados.
    if (JSON.stringify(next) !== JSON.stringify(saved))
      Object.assign(patch, { [key]: next })
  }
  if (
    aiPriorities.some(
      (priority, index) => priority !== savedAiPriorities[index],
    )
  )
    patch.aiPlayerPriorities = aiPriorities
  const canSave = !hasEmpty && Object.keys(patch).length > 0

  const backendErrors =
    lastAction === 'save' && update.error instanceof LabConfigInvalidError
      ? update.error.fields
      : []
  const fieldErrors: Partial<Record<NumericKey, string>> = {}
  for (const { field, reason } of backendErrors) {
    if (!isFieldKey(field)) continue
    const limits = config.limits[field]
    const text = limits && fieldErrorText(field, reason, limits)
    if (text) fieldErrors[field] = text
  }
  const pending = update.isPending || reset.isPending
  const invalidAiPriorities = backendErrors.some(
    ({ field, reason }) =>
      field === 'aiPlayerPriorities' && reason === 'invalidPriorities',
  )

  function moveAiPriority(index: number, target: number) {
    const next = [...aiPriorities]
    ;[next[index], next[target]] = [next[target], next[index]]
    setAiPriorityEdits(next)
  }

  function clearEdits() {
    setEdits({})
    setReserveEdits(null)
    setPriorityEdits({})
    setAiPriorityEdits(null)
  }

  let status = ''
  if (lastAction === 'save') {
    if (update.isSuccess) status = 'Configuração salva.'
    else if (update.error) status = errorText(update.error)
  } else if (lastAction === 'reset') {
    if (reset.isSuccess) status = 'Padrões restaurados.'
    else if (reset.error) status = errorText(reset.error)
  }

  function renderField(key: NumericKey) {
    const inputId = `lab-${key}`
    const hintId = `${inputId}-hint`
    const errorId = `${inputId}-error`
    const limits = config.limits[key]
    if (!limits || config.values[key] === undefined) return null
    const { min, max } = limits
    const error = fieldErrors[key]
    return (
      <div className="lab-field" key={key}>
        <div className="lab-label-row">
          <label htmlFor={inputId}>{fieldLabels[key]}</label>
          <HelpButton label={fieldLabels[key]} text={fieldHelp[key]} />
        </div>
        <input
          id={inputId}
          form={configFormId}
          type="number"
          value={shown(key)}
          min={min}
          max={max}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          onChange={(e) =>
            setEdits((prev) => ({ ...prev, [key]: e.target.value }))
          }
        />
        <span id={hintId} className="lab-hint">
          {`Padrão: ${config.defaults[key]} · Mín. ${min} · Máx. ${max}`}
        </span>
        {error && (
          <span id={errorId} className="lab-error">
            {error}
          </span>
        )}
      </div>
    )
  }

  const valueKeys = fieldKeys.filter(
    (key) =>
      !([...aiSimulationKeys, ...aiPriorityKeys] as NumericKey[]).includes(key),
  )
  const needle = normalize(query.trim())
  const shownKeys = (keys: readonly NumericKey[]) =>
    keys.filter(
      (key) =>
        config.limits[key] &&
        config.values[key] !== undefined &&
        normalize(fieldLabels[key]).includes(needle),
    )
  const groups = valueGroups
    .map(({ title, keys }) => ({ title, keys: shownKeys(keys) }))
    .filter(({ keys }) => keys.length > 0)
  const isEdited = (key: NumericKey) =>
    edits[key] !== undefined && edits[key] !== String(config.values[key])
  const behaviorPaths = [
    'reserveDeck',
    ...enemyPriorityGroups.map(({ key }) => key),
    'aiPlayerPriorities',
  ]
  const mark = (dirty: boolean, error: boolean): TabMark | undefined =>
    error ? 'error' : dirty ? 'dirty' : undefined
  const marks: TabMarks = {
    valores: mark(
      valueKeys.some(isEdited),
      valueKeys.some((key) => fieldErrors[key]),
    ),
    comportamento: mark(
      behaviorPaths.some((key) => key in patch) ||
        aiPriorityKeys.some(isEdited),
      backendErrors.some(({ field }) =>
        behaviorPaths.some((key) => field?.startsWith(key)),
      ) || aiPriorityKeys.some((key) => fieldErrors[key]),
    ),
    ia: mark(
      aiSimulationKeys.some(isEdited),
      aiSimulationKeys.some((key) => fieldErrors[key]),
    ),
  }

  return (
    <LabLayout
      tab={tab}
      onSelect={onSelect}
      marks={marks}
      valores={
        <>
          <div className="lab-field lab-search">
            <label htmlFor="lab-search">Buscar valor</label>
            <input
              id="lab-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {groups.length === 0 && <p>Nenhum valor encontrado.</p>}
          {groups.map(({ title, keys }) => (
            <fieldset key={title} className="lab-group">
              <legend>{title}</legend>
              <div className="lab-config">{keys.map(renderField)}</div>
            </fieldset>
          ))}
        </>
      }
      ia={<div className="lab-config">{aiSimulationKeys.map(renderField)}</div>}
      bar={
        <>
          <p role="status">{status}</p>
          <form
            id={configFormId}
            className="lab-actions"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              if (!canSave || pending) return
              setLastAction('save')
              update.mutate(patch, { onSuccess: clearEdits })
            }}
          >
            <button type="submit" disabled={!canSave || pending}>
              Salvar
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setLastAction('reset')
                reset.mutate(undefined, { onSuccess: clearEdits })
              }}
            >
              Restaurar padrões
            </button>
          </form>
        </>
      }
      comportamento={
        <div className="lab-config">
          {config.limits.reserveDeck && (
            <ReserveFields
              entries={
                reserveEdits ?? config.values.reserveDeck.map(reserveDraft)
              }
              limits={config.limits.reserveDeck}
              errors={backendErrors}
              onChange={setReserveEdits}
            />
          )}
          {enemyPriorityGroups.map((group) => {
            const { key, legend, options, help } = group
            const saved = config.values[key]
            const defaults = config.defaults[key]
            if (!saved || !defaults) return null
            const optionsId = `lab-${key}-options`
            return (
              <fieldset key={key}>
                <legend>{legend}</legend>
                <HelpButton label={legend} text={behaviorHelp[key]} />
                <p id={optionsId}>Separe por vírgula, em ordem: {options}.</p>
                {enemyBehaviorSchema.options.map((behavior) => {
                  const path = `${key}.${behavior}` as const
                  const id = `lab-${key}-${behavior}`
                  const label = group.label + behaviorLabels[behavior]
                  const invalid = backendErrors.some(
                    ({ field }) =>
                      field === key ||
                      field === path ||
                      field?.startsWith(path + '.'),
                  )
                  return (
                    <div className="lab-field" key={behavior}>
                      <div className="lab-label-row">
                        <label htmlFor={id}>{label}</label>
                        <HelpButton label={label} text={help[behavior]} />
                      </div>
                      <input
                        id={id}
                        form={configFormId}
                        value={
                          priorityEdits[path] ?? saved[behavior].join(', ')
                        }
                        onChange={(e) =>
                          setPriorityEdits({
                            ...priorityEdits,
                            [path]: e.target.value,
                          })
                        }
                        aria-invalid={invalid || undefined}
                        aria-describedby={`${optionsId} ${id}-hint${invalid ? ' ' + id + '-error' : ''}`}
                      />
                      <span id={id + '-hint'} className="lab-hint">
                        Padrão: {defaults[behavior].join(', ')}
                      </span>
                      {invalid && update.error && (
                        <span id={id + '-error'} className="lab-error">
                          {errorText(update.error)}
                        </span>
                      )}
                    </div>
                  )
                })}
              </fieldset>
            )
          })}
          <fieldset
            disabled={pending}
            aria-describedby={
              invalidAiPriorities
                ? 'lab-ai-priorities-hint lab-ai-priorities-error'
                : 'lab-ai-priorities-hint'
            }
          >
            <legend>Prioridades dos ajudantes</legend>
            <HelpButton
              label="Prioridades dos ajudantes"
              text={behaviorHelp.aiPlayerPriorities}
            />
            <p id="lab-ai-priorities-hint" className="lab-hint">
              A primeira prioridade tem precedência. A ordem e a tolerância
              salvas valem para campanhas novas.
            </p>
            <ol>
              {aiPriorities.map((priority, index) => (
                <li key={priority}>
                  <span>{aiPriorityLabels[priority]}</span>
                  <div>
                    <button
                      type="button"
                      aria-label={`Subir: ${aiPriorityLabels[priority]}`}
                      disabled={index === 0}
                      onClick={() => moveAiPriority(index, index - 1)}
                    >
                      Subir
                    </button>{' '}
                    <button
                      type="button"
                      aria-label={`Descer: ${aiPriorityLabels[priority]}`}
                      disabled={index === aiPriorities.length - 1}
                      onClick={() => moveAiPriority(index, index + 1)}
                    >
                      Descer
                    </button>
                  </div>
                </li>
              ))}
            </ol>
            {invalidAiPriorities && (
              <p id="lab-ai-priorities-error" className="lab-error">
                A ordem deve incluir cada uma das cinco prioridades uma vez.
              </p>
            )}
            {aiPriorityKeys.map(renderField)}
          </fieldset>
        </div>
      }
    />
  )
}

const tabs = [
  ['valores', 'Valores do jogo'],
  ['comportamento', 'Comportamento'],
  ['ia', 'IA'],
] as const
type TabId = (typeof tabs)[number][0]
type ConfigTab = TabId
type TabMark = 'dirty' | 'error'
type TabMarks = Partial<Record<ConfigTab, TabMark>>
/** Campos e botões ligados ao formulário da barra pelo atributo `form` (D-80). */
const configFormId = 'lab-config-form'

type LayoutProps = {
  tab: TabId
  onSelect: (tab: TabId) => void
  marks: TabMarks
  valores: ReactNode
  comportamento: ReactNode
  ia: ReactNode
  bar: ReactNode
}

/** Abas do laboratório (REQ-161) e barra fixa da configuração (REQ-163). */
function LabLayout({ tab, onSelect, marks, bar, ...config }: LayoutProps) {
  const refs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({})
  function onKeyDown(e: KeyboardEvent, index: number) {
    const target =
      e.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : e.key === 'ArrowLeft'
          ? (index - 1 + tabs.length) % tabs.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? tabs.length - 1
              : null
    if (target === null) return
    e.preventDefault()
    const id = tabs[target]![0]
    onSelect(id)
    refs.current[id]?.focus()
  }
  function panel(id: TabId, content: ReactNode) {
    return (
      <div
        key={id}
        role="tabpanel"
        id={`lab-panel-${id}`}
        aria-labelledby={`lab-tab-${id}`}
        hidden={tab !== id}
      >
        {content}
      </div>
    )
  }
  return (
    <>
      <div
        role="tablist"
        aria-label="Seções do laboratório"
        className="lab-tabs"
      >
        {tabs.map(([id, label], index) => {
          const mark = marks[id]
          return (
            <button
              key={id}
              ref={(el) => {
                refs.current[id] = el
              }}
              type="button"
              role="tab"
              id={`lab-tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`lab-panel-${id}`}
              aria-label={
                label +
                (mark === 'error'
                  ? ', com erros'
                  : mark === 'dirty'
                    ? ', com alterações'
                    : '')
              }
              tabIndex={tab === id ? 0 : -1}
              onClick={() => onSelect(id)}
              onKeyDown={(e) => onKeyDown(e, index)}
            >
              {label}
              {mark && (
                <span aria-hidden="true" className="lab-tab-mark">
                  {mark === 'error' ? '!' : '•'}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {/* Os painéis de configuração ficam montados para guardar as edições (D-80). */}
      {panel('valores', config.valores)}
      {panel('comportamento', config.comportamento)}
      {panel(
        'ia',
        <>
          {config.ia}
          <AiSimulationSection />
        </>,
      )}
      <section aria-label="Configuração" className="lab-bar">
        {bar}
      </section>
    </>
  )
}

/** Configuração ajustável do jogo (REQ-06), distribuída nas abas (REQ-161). */
function LabConfig({
  tab,
  onSelect,
}: {
  tab: TabId
  onSelect: (tab: TabId) => void
}) {
  const config = useLabConfig()
  if (config.isSuccess)
    return <ConfigForm config={config.data} tab={tab} onSelect={onSelect} />
  return (
    <LabLayout
      tab={tab}
      onSelect={onSelect}
      marks={{}}
      valores={null}
      comportamento={null}
      ia={null}
      bar={
        <p role="status">
          {config.isPending
            ? 'Carregando configuração…'
            : errorText(config.error)}
        </p>
      }
    />
  )
}

/** Tela do laboratório (REQ-05). Só existe no build de dev (D-07). */
export default function LabPage() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('aba')
  const tab = tabs.find(([id]) => id === requested)?.[0] ?? 'valores'
  return (
    <main>
      <h1>Configurações</h1>
      <LabConfig
        tab={tab}
        onSelect={(id) => setParams({ aba: id }, { replace: true })}
      />
    </main>
  )
}
