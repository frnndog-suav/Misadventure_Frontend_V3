import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  modifierSchema,
  useCatalogCards,
  useClasses,
  type Card,
  type ClassDefinition,
  type EquipmentSlot,
} from '../../api/catalog'
import { combatActionTypes } from '../../api/combat'
import type { MarketOperation } from '../../api/market'
import type { BlacksmithOperation } from '../../api/blacksmith'
import { ApiError } from '../../api/http'
import {
  acknowledgeDimensionCompletion,
  ActionNotAllowedError,
  getParty,
  useEndSession,
  useParty,
  usePartyAction,
  useStartSession,
  type CardCopies,
  type Party,
  type PartyAction,
  type PartyActionRequest,
  type PartyActionResponse,
  type PartyMember,
  type PartyStatus,
  type RecoverAction,
  type VaultOperation,
} from '../../api/parties'
import {
  randomEventActionTypes,
  type RandomEventAction,
} from '../../api/randomEvents'
import { AttributeCardPreview } from '../../ui/cards/AttributeCardPreview'
import { CardBinder, type BinderSection } from './CardBinder'
import { actionCatalog } from '../../ui/terms'
import { formatSavedAt } from '../../ui/formatSavedAt'
import { Term } from '../../ui/Term'
import { Modal } from '../../ui/overlays/Modal'
import { Popover } from '../../ui/overlays/Popover'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { ResourceIcon } from '../../ui/ResourceIcon'
import { ZoneAction } from '../../ui/ZoneAction'
import { NothingSpentYet, ZoneScreen } from './ZoneScreen'
import { ZoneChoice } from './ZoneChoice'
import type { MemberActions } from './ZoneMembers'
import type { ResourceId } from '../../ui/resourceIcons'
import { PartyMap } from './PartyMap'
import { TradeDecision, TradeOffer, type NegotiateAction } from './TradeOffer'
import { handPayCommands, type PickedCopies } from './eventPayment'
import { HelperSheet } from './HelperSheet'
import { FoundCard } from './FoundCard'
import { WatchBar } from './WatchBar'
import {
  noticeText,
  skippedSummary,
  watchedParty,
  watchSteps,
  type WatchStep,
} from './turnWatch'
import { useTurnWatch, type WatchLog } from './useTurnWatch'
import { attackRefusalText } from './attackRefusal'
import { useBoostChoice, type BoostChoice } from './boostChoice'
import { CombatArena } from './CombatArena'
import {
  arenaView,
  combatantNames,
  combatPlayback,
  type CombatPlayback,
} from './combatPlayback'
import { EffectsPanel, type ActivateEffect } from './EffectsPanel'
import { nameOf, specializationOf } from './cardNames'
import { Objectives } from './Objectives'
import { equipmentStateSuffix } from './equipmentState'
import {
  EventPhases,
  RandomEventEncounter,
  RandomEventResult,
  type RandomEventOutcome,
} from './RandomEventPanel'
import { receiveSpaceText } from './receiveSpace'
import { RewardChoice } from './RewardChoice'
import { CombatQuestProgress, QuestPanel } from './QuestPanel'
import { actionIconCatalog } from '../../ui/actionIcons'
import { resourceCatalog } from '../../ui/resourceIcons'
import { HighlightedText } from '../../ui/toast/HighlightedText'
import { ToastStack, type ToastItem } from '../../ui/toast/ToastStack'
import { useToastMemory } from '../../ui/toast/useToastMemory'
import { BoosterResult } from './BoosterResult'
import { MarketPanel, MarketResult } from './MarketPanel'
import {
  BlacksmithPanel,
  BlacksmithResult,
  type BlacksmithSource,
} from './BlacksmithPanel'
import { byCardId, invalidQuantity, isIntFrom } from './fieldRules'
import { NumberField } from './fields'
import {
  CombatOutcome,
  CombatReport,
  PrepareAbilities,
  TriggeredEffectPanel,
} from './CombatPanel'
import { CombatRecruitment, CombatRecruitmentStage } from './CombatRecruitment'
import { ModifierList } from './ModifierList'
import { EffectChoiceDialog } from './EffectChoice'
import { EscapeBanner } from './EscapeBanner'
import { SpecializationActions } from './SpecializationActions'
import { HostSummary } from './HostSummary'
import { PaymentDissolve } from './PaymentDissolve'
import type { PaymentBoxes } from './paymentBoxes'
import {
  TechniqueBar,
  type TechniqueChoice,
  type UseTechnique,
} from './TechniqueBar'
import { MemberAvatar } from './MemberAvatar'
import { classGlyph, turnTitle } from './memberLabels'
import { TurnOverlay } from './TurnOverlay'
import { formatPlayTime } from '../../ui/formatPlayTime'
import { usePlayTime } from './usePlayTime'
import { homeReturnTo } from '../home/homeReturn'
import { EquipmentViewer } from './EquipmentViewer'
import { InventorySlots, SideInventory } from './InventorySlots'
import { MemberHand } from './MemberHand'
import { TurnDrum } from './TurnDrum'
import {
  interactionSuffix,
  useInteractionMenu,
  type InteractionControls,
} from './interaction'

type Cards = ReadonlyMap<string, Card>

/** Booster pela categoria do item no catálogo: dado de exibição (D-62 item 4). */
function isBooster(card: Card | undefined): boolean {
  return card?.type === 'item' && card.itemCategory === 'booster'
}

function eventReceiptCardIds(
  payments: NonNullable<Party['randomEventEncounter']>['payments'],
): string[] {
  return payments.flatMap(
    ({ handCards, movedAttributeCards, equipment, resources }) =>
      [
        ...(handCards ?? []),
        ...(movedAttributeCards ?? []),
        ...(equipment ?? []),
        ...(resources ?? []),
      ].map(({ cardId }) => cardId),
  )
}

/** Cartas do mercado e do último resultado (REQ-73, REQ-74). */
function marketCardIds(player: PartyMember['player']): string[] {
  const { market, lastMarketVisit } = player
  return [
    ...(market === null
      ? []
      : [
          ...market.stock.map(({ cardId }) => cardId),
          ...market.boosters.map(({ cardId }) => cardId),
          ...(market.showcase ?? []).flatMap(({ offer }) =>
            offer === null ? [] : [offer.cardId],
          ),
          ...market.sellOffers.map(({ cardId }) => cardId),
          ...(market.stable?.offers.map(({ cardId }) => cardId) ?? []),
          ...(market.stable?.currentMount
            ? [market.stable.currentMount.cardId]
            : []),
        ]),
    ...(lastMarketVisit === null
      ? []
      : lastMarketVisit.results.flatMap((result) =>
          'cardId' in result ? [result.cardId] : [],
        )),
  ]
}

/** Cartas que a seção e o resultado mostram (REQ-80, REQ-81). */
function blacksmithCardIds(player: PartyMember['player']): string[] {
  const { blacksmith: view, lastBlacksmithVisit: visit } = player
  const services = view === null ? [] : [view.blacksmith, view.workshop]
  return [
    ...services.flatMap((service) =>
      (service?.equipment ?? []).flatMap((entry) => [
        entry.cardId,
        ...entry.refineSteps.flatMap((s) => s.materials.map((m) => m.cardId)),
      ]),
    ),
    ...(view?.enchantments ?? []).flatMap((e) =>
      e.enchantment.materials.map((m) => m.cardId),
    ),
    ...(view?.recipes ?? []).flatMap((r) => [
      r.cardId,
      r.equipmentId,
      ...r.materials.map((m) => m.cardId),
    ]),
    ...(visit?.results ?? []).flatMap((r) =>
      r.operation === 'craft' ? [r.recipeCardId, r.equipmentId] : [r.cardId],
    ),
  ]
}

/** Ids das cartas cujos nomes a partida mostra (REQ-30). */
function cardIdsOf(party: Party): string[] {
  return [
    party.dimension.dimensionCardId,
    party.dimension.startingCityZoneId,
    ...party.dimension.map.zones.map(({ zoneId }) => zoneId),
    ...(party.objectives?.current?.steps.flatMap((step) =>
      step.type === 'gatherItems' ? step.items.map(({ cardId }) => cardId) : [],
    ) ?? []),
    ...[
      party.pendingTrade?.offered,
      party.pendingTrade?.requested,
      party.tradeOptions?.initiator,
      ...(party.tradeOptions?.targets ?? []),
    ].flatMap((side) => side?.items.map(({ cardId }) => cardId) ?? []),
    ...eventReceiptCardIds(party.randomEventEncounter?.payments ?? []),
    ...(party.lastCombatResult ? [party.lastCombatResult.cardId] : []),
    ...(party.effectChoice?.options.flatMap((option) =>
      'cardId' in option ? [option.cardId] : [],
    ) ?? []),
    ...(party.lastDimensionCompletion?.members.flatMap(({ cards }) =>
      cards.map(({ cardId }) => cardId),
    ) ?? []),
    ...party.pendingRewards.flatMap(({ cardId, discardOptions }) => [
      cardId,
      ...discardOptions.map((option) => option.cardId),
    ]),
    ...party.members.flatMap(({ player }) => [
      player.zoneId,
      player.respawnZoneId,
      ...(player.lastKnockout ? [player.lastKnockout.respawnZoneId] : []),
      ...player.hand,
      ...(player.attributeDiscardPile?.map(({ cardId }) => cardId) ?? []),
      ...player.build.map(({ cardId }) => cardId),
      ...(player.buildAvailability?.adjustDeck.map(({ cardId }) => cardId) ??
        []),
      ...(player.buildAvailability?.editBuild.map(({ cardId }) => cardId) ??
        []),
      ...player.tcgFolder.map(({ cardId }) => cardId),
      ...player.inventory.map(({ cardId }) => cardId),
      ...player.completionItems.map(({ cardId }) => cardId),
      ...(player.mount === null
        ? []
        : [
            player.mount.cardId,
            ...player.mount.inventory.map(({ cardId }) => cardId),
            ...player.mount.tcgFolder.map(({ cardId }) => cardId),
          ]),
      ...player.statuses
        .map(({ sourceCardId }) => sourceCardId)
        .filter((id) => id !== null),
      ...player.activatableEffects.map(({ cardId }) => cardId),
      ...Object.values(player.equipment).filter((id) => id !== null),
      ...player.vault.slots.map(({ cardId }) => cardId),
      ...player.vault.decks.flat().map(({ cardId }) => cardId),
      ...player.scavengeTargets,
      ...(player.lastRewardDelivery ? [player.lastRewardDelivery.cardId] : []),
      ...(player.lastRandomEvent === null
        ? []
        : [
            player.lastRandomEvent.cardId,
            ...eventReceiptCardIds(player.lastRandomEvent.payments),
          ]),
      ...(player.lastScavenge === null ? [] : [player.lastScavenge.cardId]),
      ...(player.lastScavenge?.extra ? [player.lastScavenge.extra.cardId] : []),
      ...(player.lastBoosterOpening
        ? [
            player.lastBoosterOpening.boosterCardId,
            ...player.lastBoosterOpening.cards.map(({ cardId }) => cardId),
          ]
        : []),
      ...marketCardIds(player),
      ...blacksmithCardIds(player),
    ]),
  ]
}

/** Pedido de "Levar"/"Trazer" (REQ-85), sem o `type` e o `operation` fixos. */
type MountTransfer = {
  direction: 'toMount' | 'fromMount'
  space: 'inventory' | 'tcgFolder'
  cardId: string
  quantity: number
  inventorySlotIndex?: number
}

/** "Equipar"/"Guardar" do host com `prepare` (REQ-45); `null` nos outros casos. */
type PrepareControls = {
  onTransfer: (request: MountTransfer) => void
  onEquip?: (cardId: string) => void
  onUnequip?: (slot: EquipmentSlot, cardId: string) => void
  onOpenBooster?: (cardId: string) => void
  onActivate: ActivateEffect
  /** "Usar {nome}" do mini menu (REQ-296). */
  onUseAbility: (action: PartyAction) => void
  allyName: (id: string) => string
  pending: boolean
}

/** Intenções do mini menu (REQ-296) a partir dos controles de `prepare` do host. */
function interactionsOf(
  member: PartyMember,
  cards: Cards,
  prepare: PrepareControls | null,
): InteractionControls | null {
  return prepare && member.isHost
    ? {
        host: member,
        cards,
        pending: prepare.pending,
        onActivate: prepare.onActivate,
        onUseAbility: prepare.onUseAbility,
        onUnequip: prepare.onUnequip,
        allyName: prepare.allyName,
      }
    : null
}

/**
 * "Levar {nome} para a montaria" / "Trazer {nome} da montaria" (REQ-85), com o
 * campo "Quantidade de {nome}" quando há mais de uma cópia. Slot de equipamento
 * (`equipment`): envia 1 e o índice do slot, sem campo.
 */
function TransferControl({
  name,
  total,
  equipment,
  request,
  onTransfer,
  pending,
}: {
  name: string
  total: number
  equipment: boolean
  request: Omit<MountTransfer, 'quantity'>
  onTransfer: (request: MountTransfer) => void
  pending: boolean
}) {
  const [value, setValue] = useState(String(total))
  const [invalid, setInvalid] = useState(false)
  const withField = !equipment && total > 1
  function send(): void {
    if (equipment) return onTransfer({ ...request, quantity: 1 })
    const quantity = withField ? value : '1'
    const ok = isIntFrom(quantity, 1)
    setInvalid(!ok)
    if (ok) onTransfer({ ...request, quantity: Number(quantity) })
  }
  return (
    <>
      {withField && (
        <NumberField
          label={`Quantidade de ${name}`}
          value={value}
          onChange={setValue}
          min={1}
          error={invalid ? invalidQuantity : ''}
        />
      )}
      <button type="button" onClick={send} disabled={pending}>
        {request.direction === 'toMount'
          ? `Levar ${name} para a montaria`
          : `Trazer ${name} da montaria`}
      </button>
    </>
  )
}

/**
 * Seção do host com o estado do jogador (REQ-30). Equipamentos, inventário,
 * montaria, build e pastas ficam nos modais do HUD (REQ-146); a mão, na borda
 * inferior da mesa (REQ-128). A do ajudante é a `HelperSheet`.
 */
function MemberState({
  member,
  classes,
  cards,
  prepare,
  rewardPending,
  quests,
}: {
  member: PartyMember
  classes: ClassDefinition[]
  cards: Cards
  prepare: PrepareControls | null
  rewardPending: boolean
  quests: ReactNode
}) {
  const { player } = member
  const knockout = player.lastKnockout
  const titleId = `member-${member.id}`
  const completionItemsId = `completion-items-${member.id}`
  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId}>{member.characterName}</h2>
      {quests}
      <h3 id={completionItemsId}>Itens de conclusão</h3>
      {player.completionItems.length === 0 ? (
        <p>Nenhum item de conclusão.</p>
      ) : (
        <ul aria-labelledby={completionItemsId}>
          {player.completionItems.map(({ cardId, quantity }) => (
            <li key={cardId}>
              {quantity}× {nameOf(cards, cardId)}
            </li>
          ))}
        </ul>
      )}
      {player.playerClasses.map(({ playerClass, deckLockMet }) => (
        <p key={playerClass}>
          Classe:{' '}
          {classes.find((c) => c.playerClass === playerClass)?.name ?? '…'}{' '}
          {deckLockMet ? '(trava cumprida)' : '(trava não cumprida)'}
        </p>
      ))}
      {player.specializations.map(
        ({ classId, specializationId, deckLockMet }) => {
          const definition = classes.find(
            (entry) => entry.playerClass === classId,
          )
          const specialization = specializationOf(
            classes,
            classId,
            specializationId,
          )
          return (
            <Fragment key={classId}>
              <p>
                Especialização: {specialization?.name ?? specializationId} ·{' '}
                {definition?.name ?? classId}{' '}
                {deckLockMet ? '(trava cumprida)' : '(trava não cumprida)'}
              </p>
              {specialization?.description && (
                <p>{specialization.description}</p>
              )}
            </Fragment>
          )
        },
      )}
      <p>
        Vida {player.health}/{player.maxHealth}
      </p>
      {player.down && (
        <p role="status">
          {rewardPending
            ? 'Caído · aguardando a escolha de recompensa'
            : 'Caído'}
        </p>
      )}
      {player.skipNextTurn && <p>Perde a próxima vez.</p>}
      {knockout && (
        <section aria-label="Último nocaute" key={knockout.id}>
          <p role="status">
            Retornou a {nameOf(cards, knockout.respawnZoneId)} com{' '}
            {knockout.healthRestored} PV na rodada {knockout.roundAfterRespawn}.
          </p>
          <p>
            Perdas do nocaute na rodada {knockout.roundAtKnockout}: Pico{' '}
            {knockout.peakLost} · Vigor {knockout.vigorLost} · Ouro da bolsa{' '}
            {knockout.purseGoldLost}.
          </p>
        </section>
      )}
      <p>Vida base {player.baseHealth}</p>
      <p>Pico {player.peak}</p>
      <p>Vigor {player.vigor}</p>
      <p>
        Ouro {player.gold} (bolsa para {player.purseCapacity})
      </p>
      <ul aria-label="Modificadores">
        {modifierSchema.options.map((m) => (
          <li key={m}>
            {player.effectiveModifiers[m]} <Term id={m} />
          </li>
        ))}
      </ul>
      <ul aria-label="Modificadores da classe">
        {modifierSchema.options.map((m) => (
          <li key={m}>
            {player.modifiers[m]} <Term id={m} />
          </li>
        ))}
      </ul>
      <EffectsPanel
        player={player}
        cards={cards}
        classes={classes}
        pending={prepare?.pending ?? false}
        onActivate={prepare?.onActivate}
        allyName={prepare?.allyName}
      />
      <p>Zona atual: {nameOf(cards, player.zoneId)}</p>
      <p>Ponto de respawn: {nameOf(cards, player.respawnZoneId)}</p>
      {Object.values(player.expansions).some((count) => count > 0) && (
        <p>{`Expansões: cofre ${player.expansions.vaultSlots}, slots de deck ${player.expansions.deckSlots}, pasta de TCG ${player.expansions.tcgFolder}, bolsa ${player.expansions.purse}, ouro do cofre ${player.expansions.vaultGold}`}</p>
      )}
    </section>
  )
}

/**
 * Inventário e montaria (REQ-44, REQ-45, REQ-84, REQ-85). O do host é o modal
 * "Inventário", em grade (REQ-309); o de um ajudante fica na ficha, em lista,
 * com os equipamentos, que o host já vê na lateral.
 */
function MemberInventory({
  member,
  cards,
  prepare,
}: {
  member: PartyMember
  cards: Cards
  prepare: PrepareControls | null
}) {
  const { player } = member
  const inventoryId = `inventory-${member.id}`
  const mountId = `mount-${member.id}`
  const mountInventoryId = `mount-inventory-${member.id}`
  const interactions = interactionsOf(member, cards, prepare)
  return (
    <>
      <h3 id={inventoryId} tabIndex={-1}>
        Inventário ({player.inventory.length} de {player.inventoryCapacity}{' '}
        slots)
      </h3>
      {player.inventory.length === 0 && <p>Inventário vazio.</p>}
      <InventorySlots
        labelledBy={inventoryId}
        entries={player.inventory}
        capacity={player.inventoryCapacity}
        cards={cards}
        interactions={interactions}
        controls={({ cardId, quantity, equipmentState }, i) => (
          <>
            {/* Tipo da carta do catálogo: dado de exibição, não regra (D-58). */}
            {prepare?.onEquip && cards.get(cardId)?.type === 'equipment' && (
              <button
                type="button"
                onClick={() => prepare.onEquip?.(cardId)}
                disabled={prepare.pending}
              >
                Equipar {nameOf(cards, cardId)}
              </button>
            )}
            {/* Categoria do item do catálogo: dado de exibição, não regra (D-58, D-62 item 4). */}
            {prepare?.onOpenBooster && isBooster(cards.get(cardId)) && (
              <button
                type="button"
                onClick={() => prepare.onOpenBooster?.(cardId)}
                disabled={prepare.pending}
              >
                Abrir {nameOf(cards, cardId)}
              </button>
            )}
            {prepare && player.mount !== null && (
              <TransferControl
                key={`${cardId}-${quantity}`}
                name={nameOf(cards, cardId)}
                total={quantity}
                equipment={equipmentState !== undefined}
                request={{
                  direction: 'toMount',
                  space: 'inventory',
                  cardId,
                  ...(equipmentState !== undefined && {
                    inventorySlotIndex: i,
                  }),
                }}
                onTransfer={prepare.onTransfer}
                pending={prepare.pending}
              />
            )}
          </>
        )}
      />
      {player.mount === null ? (
        <p>Sem montaria.</p>
      ) : (
        <div className="inventory-mount">
          <MountHeading
            id={mountId}
            cardId={player.mount.cardId}
            cards={cards}
            interactions={interactions}
          />
          <h4 id={mountInventoryId}>
            Inventário extra ({player.mount.inventory.length} de{' '}
            {player.mount.inventoryCapacity} slots)
          </h4>
          {player.mount.inventory.length === 0 && (
            <p>Inventário extra vazio.</p>
          )}
          <InventorySlots
            labelledBy={mountInventoryId}
            entries={player.mount.inventory}
            capacity={player.mount.inventoryCapacity}
            cards={cards}
            interactions={null}
            controls={({ cardId, quantity, equipmentState }, i) =>
              prepare && (
                <TransferControl
                  key={`${cardId}-${quantity}`}
                  name={nameOf(cards, cardId)}
                  total={quantity}
                  equipment={equipmentState !== undefined}
                  request={{
                    direction: 'fromMount',
                    space: 'inventory',
                    cardId,
                    ...(equipmentState !== undefined && {
                      inventorySlotIndex: i,
                    }),
                  }}
                  onTransfer={prepare.onTransfer}
                  pending={prepare.pending}
                />
              )
            }
          />
        </div>
      )}
    </>
  )
}

/**
 * A "Pasta TCG" do host (REQ-146, REQ-310): build, pasta e pasta extra nas
 * divisórias, com Levar/Trazer na carta escolhida (REQ-85).
 */
function HostBinder({
  member,
  cards,
  prepare,
}: {
  member: PartyMember
  cards: Cards
  prepare: PrepareControls | null
}) {
  const { player } = member
  const { mount } = player
  const total = (list: CardCopies[]) =>
    list.reduce((sum, { copies }) => sum + copies, 0)
  const transfer =
    (direction: MountTransfer['direction'], controls: PrepareControls) =>
    (cardId: string, copies: number) => (
      <TransferControl
        key={`${cardId}-${copies}`}
        name={nameOf(cards, cardId)}
        total={copies}
        equipment={false}
        request={{ direction, space: 'tcgFolder', cardId }}
        onTransfer={controls.onTransfer}
        pending={controls.pending}
      />
    )
  const sections: BinderSection[] = [
    {
      id: 'build',
      label: `Build (${player.buildSize} cartas)`,
      copies: player.build,
      capacity: null,
    },
    {
      id: 'folder',
      label: `Pasta (${total(player.tcgFolder)} de ${player.tcgFolderCapacity})`,
      copies: player.tcgFolder,
      capacity: player.tcgFolderCapacity,
      control: prepare && mount ? transfer('toMount', prepare) : undefined,
    },
  ]
  if (mount !== null)
    sections.push({
      id: 'mount',
      label: `Pasta extra (${total(mount.tcgFolder)} de ${mount.tcgFolderCapacity})`,
      copies: mount.tcgFolder,
      capacity: mount.tcgFolderCapacity,
      control: prepare ? transfer('fromMount', prepare) : undefined,
    })
  return <CardBinder sections={sections} cards={cards} />
}

/** Título da montaria; com efeito ou habilidade, vira a carta com destaque e mini menu (REQ-296). */
function MountHeading({
  id,
  cardId,
  cards,
  interactions,
}: {
  id: string
  cardId: string
  cards: Cards
  interactions: InteractionControls | null
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  const name = nameOf(cards, cardId)
  const { active, open, onKeyDown, menu } = useInteractionMenu(
    ref,
    interactions,
    name,
    (a) => a.source === 'mount' && a.cardId === cardId,
    (a) => a.mountAbility === true,
  )
  const text = `Montaria: ${name}`
  return (
    <>
      <h3
        id={id}
        ref={ref}
        {...(active && {
          tabIndex: 0,
          'aria-label': text + interactionSuffix,
          'data-interaction': '',
          onClick: open,
          onKeyDown,
        })}
      >
        {text}
      </h3>
      {menu}
    </>
  )
}

const recoverOptions: {
  option: RecoverAction['option']
  label: string
  icon: string
}[] = [
  {
    option: 'drawToHand',
    label: 'Comprar cartas',
    icon: actionIconCatalog.attributeSelect.icon,
  },
  {
    option: 'shuffleHand',
    label: 'Mão no deck',
    icon: resourceCatalog.attributeDeck.icon,
  },
  {
    option: 'shuffleDiscard',
    label: 'Descarte no deck',
    icon: actionIconCatalog.discard.icon,
  },
  {
    option: 'none',
    label: 'Só recuperar',
    icon: resourceCatalog.health.icon,
  },
]

/** Botão de ação da partida com a descrição do catálogo em tooltip (REQ-150). */
function ActionButton({
  action,
  ...props
}: { action: keyof typeof actionCatalog } & ComponentProps<'button'>) {
  return (
    <Tooltip text={actionCatalog[action]}>
      {(trigger) => <button type="button" {...props} {...trigger} />}
    </Tooltip>
  )
}

/**
 * Texto de cada motivo de recusa do "Ajustar deck" (REQ-42) e do Preparar
 * (REQ-45); outro motivo → só a `message`. `name`: a carta de `details.cardId`
 * (REQ-42) ou a do pedido (REQ-45).
 */
function reasonText(error: ActionNotAllowedError, name: string): string {
  switch (error.reason) {
    case 'buildBelowMinimum':
      return 'A build ficou abaixo do mínimo de cartas.'
    case 'notOwned':
      return `Você não tem cópias suficientes de ${name}.`
    case 'copyLimitExceeded':
      return `${name} passou do limite de cópias no deck.`
    case 'tcgFolderFull':
      return 'Não há espaço na pasta de TCG para as cartas que saíram da build.'
    case 'attributeNotInDiscard':
      return 'Nenhuma carta do atributo pedido no descarte.'
    case 'peakRequirementNotMet':
      return `Seu Pico não alcança o requisito de ${name}.`
    case 'classRestricted':
      return `Nenhuma das suas classes pode usar ${name}.`
    case 'shieldBlocked':
      return 'A arma em uso não deixa usar escudo.'
    case 'inventoryFull':
      return 'Não há espaço no inventário para o que sairia do equipamento.'
    // FEAT-32: os textos do Usar cofre ficam em `vaultReasonText` (REQ-52);
    // o Vasculhar só tem texto para inventoryFull, tratado à parte (REQ-51).
    case 'notConnected':
    case 'noActionPoints':
    case 'notInInventory':
    case 'notEquipment':
    case 'slotEmpty':
    case 'zoneActionUnavailable':
    case 'notInTcgFolder':
    case 'notStorable':
    case 'notInVault':
    case 'vaultFull':
    case 'notEnoughGold':
    case 'vaultGoldFull':
    case 'notEnoughVaultGold':
    case 'purseFull':
    case 'notAttribute':
    case 'deckSlotsFull':
    case 'deckNotFound':
    case 'notScavengeable':
    case 'equipmentNotInUse':
    case 'effectNotFound':
    case 'notActivatable':
    case 'notActivatableYet':
    case 'notEnoughVigor':
    case 'notEnoughLife':
    case 'notEnoughPeak':
    case 'paymentInvalid':
    case 'paymentRestricted':
    case 'minimumNotMet':
    case 'choicePending':
    case 'eventDeckEmpty':
    case 'staleEncounter':
    case 'wrongEventPhase':
    case 'eventPaymentStarted':
    case 'escapeForbidden':
    case 'requirementPaid':
    case 'requirementNotPayable':
    case 'requirementsNotPaid':
    case 'eventMinimumNotMet':
    case 'staleReward':
    case 'rewardDoesNotFit':
    case 'combatInProgress':
    case 'staleCombat':
    case 'staleCombatTurn':
    case 'wrongCombatPhase':
    case 'combatTargetUnavailable':
    case 'combatAbilityUnavailable':
    case 'playerDown':
    case 'combatDecisionExpired':
    case 'combatRecruitmentClosed':
    case 'combatDecisionNotOwned':
    case 'combatCandidateIneligible':
    case 'combatOrderInvalid':
    case 'combatDecisionPending':
    case 'staleTriggeredEffectChoice':
    case 'triggeredEffectUnavailable':
    case 'staleEffectChoice':
    case 'effectChoiceInvalid':
    case 'targetUnavailable':
      return ''
    case 'questOfferUnavailable':
    case 'questNotOpen':
    case 'questWrongStage':
    case 'questWrongZone':
    case 'questObjectivesIncomplete':
    case 'questLimitReached':
    case 'genericQuestAlreadyOpen':
    case 'questClassIneligible':
    case 'questSpecializationIneligible':
    case 'questPeakTooLow':
    case 'notInMarketStock': // FEAT-16: textos do mercado em marketReasonText (REQ-74)
    case 'notMarketBooster':
    case 'singlesUnavailable':
    case 'showcaseSlotNotFound':
    case 'showcaseSlotEmpty':
    case 'notLotMultiple':
    case 'artificerInactive': // FEAT-17: textos do ferreiro em blacksmithReasonText (REQ-81)
    case 'equipmentNotFound':
    case 'notBroken':
    case 'equipmentBroken':
    case 'notRefinable':
    case 'refinementMaterialsMissing':
    case 'refineLevelMax':
    case 'refineLevelTooHigh':
    case 'realignNotAvailable':
    case 'notRealignable':
    case 'alreadyRealigned':
    case 'modifierIndexInvalid':
    case 'enchantNotAvailable':
    case 'enchantmentNotOffered':
    case 'notEnchantable':
    case 'enchantSlotUnavailable':
    case 'replaceIndexRequired':
    case 'replaceIndexInvalid':
    case 'recipeMissing':
    case 'materialsMissing':
    case 'noMount': // FEAT-18: texto próprio no ramo de cada ação.
    case 'mountAlreadyOwned':
    case 'mountNotOffered':
    case 'noCompletion':
    case 'notCompletionZone':
    case 'completionRequirementNotMet':
    case 'mountNotEmpty':
    case 'notYourTurn':
    case 'staleTradeRevision':
    case 'notAmplifiable':
    case 'amplifyUnitsExceeded':
    case 'notEnoughAmplifyCost':
    case 'boostCardNotInHand':
    case 'boostCardNotEligible':
    case 'boostForbidden':
    case 'techniqueUnavailable':
    case 'notInHand':
    case 'tradeTargetUnavailable':
    case 'tradeOfferUnavailable':
    case 'staleTrade':
      return error.message
    case 'notBooster':
      return `${name} não é um booster.`
    case 'boosterEmpty':
      return 'A coleção deste booster não tem cartas disponíveis.'
    default: {
      const _exhaustive: never = error.reason
      return _exhaustive
    }
  }
}

/** Erro de uma ação com motivo (REQ-42, REQ-45): `message` + texto do motivo. */
function refusalText(error: Error, name: string): string {
  if (error instanceof ActionNotAllowedError) {
    const reason = reasonText(error, name)
    return reason === '' ? error.message : `${error.message} ${reason}`
  }
  return errorText(error)
}

/** Recusa do Transferir (REQ-85): `message` + texto do motivo; outro motivo → só a `message`. */
function transferRefusalText(
  error: Error,
  direction: MountTransfer['direction'],
  name: string,
): string {
  if (!(error instanceof ActionNotAllowedError)) return errorText(error)
  const toMount = direction === 'toMount'
  const reason =
    error.reason === 'noMount'
      ? 'Você não tem montaria.'
      : error.reason === 'notOwned'
        ? `Não há essas cópias de ${name} ali.`
        : error.reason === 'inventoryFull'
          ? toMount
            ? 'Não há espaço no inventário extra.'
            : 'Não há espaço no inventário.'
          : error.reason === 'tcgFolderFull'
            ? toMount
              ? 'Não há espaço na pasta extra.'
              : 'Não há espaço na pasta de TCG.'
            : ''
  return reason === '' ? error.message : `${error.message} ${reason}`
}

const invalidCopies = 'Use um número inteiro a partir de 0.'

function availabilityText(maxCopies: number | null | undefined): string[] {
  if (maxCopies === undefined) return []
  return [
    maxCopies === null
      ? 'Oferta ilimitada'
      : `Disponíveis para a build: ${maxCopies}`,
  ]
}

/** Ajusta a build com a oferta disponível para a ação (REQ-42, REQ-184). */
function AdjustDeck({
  player,
  cards,
  onSave,
  pending,
  error,
}: {
  player: PartyMember['player']
  cards: Cards
  onSave: (build: CardCopies[]) => void
  pending: boolean
  error: string
}) {
  const copiesIn = (list: CardCopies[], cardId: string): number =>
    list.find((entry) => entry.cardId === cardId)?.copies ?? 0
  const availability = player.buildAvailability?.adjustDeck
  const cardIds = (
    availability?.map(({ cardId }) => cardId) ?? [
      ...new Set([
        ...player.build.map(({ cardId }) => cardId),
        ...player.tcgFolder.map(({ cardId }) => cardId),
        ...(player.mount?.tcgFolder.map(({ cardId }) => cardId) ?? []),
      ]),
    ]
  ).sort(byCardId)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const valueOf = (cardId: string) =>
    draft[cardId] ?? String(copiesIn(player.build, cardId))
  const [invalid, setInvalid] = useState<string[]>([])

  function save(): void {
    const wrong = cardIds.filter((id) => !isIntFrom(valueOf(id), 0))
    setInvalid(wrong)
    if (wrong.length > 0) return
    onSave(
      cardIds
        .map((cardId) => ({ cardId, copies: Number(valueOf(cardId)) }))
        .filter(({ copies }) => copies >= 1),
    )
  }

  return (
    <section aria-labelledby="adjust-deck-title">
      <h2 id="adjust-deck-title">Ajustar deck</h2>
      <div className="zone-screen__offers">
        <ul className="offer-grid">
          {cardIds.map((cardId) => {
            const name = nameOf(cards, cardId)
            const fieldId = `adjust-${cardId}`
            const errorId = `${fieldId}-error`
            const isInvalid = invalid.includes(cardId)
            return (
              <li key={cardId}>
                <p>{name}</p>
                <AttributeCardPreview card={cards.get(cardId)} />
                <p>Na build: {copiesIn(player.build, cardId)}</p>
                {availabilityText(
                  availability?.find((entry) => entry.cardId === cardId)
                    ?.maxCopies,
                ).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <p>Na pasta: {copiesIn(player.tcgFolder, cardId)}</p>
                {player.mount !== null && (
                  <p>
                    Na pasta extra: {copiesIn(player.mount.tcgFolder, cardId)}
                  </p>
                )}
                <label htmlFor={fieldId}>Cópias na build de {name}</label>
                <input
                  id={fieldId}
                  type="number"
                  min={0}
                  disabled={pending}
                  value={valueOf(cardId)}
                  onChange={(e) =>
                    setDraft({ ...draft, [cardId]: e.target.value })
                  }
                  aria-invalid={isInvalid}
                  aria-describedby={isInvalid ? errorId : undefined}
                />
                {isInvalid && <p id={errorId}>{invalidCopies}</p>}
              </li>
            )
          })}
        </ul>
      </div>
      <div className="zone-screen__list">
        <p>Escolha quantas cópias de cada carta vão para a build.</p>
        {error !== '' && <p>{error}</p>}
        <NothingSpentYet />
        <button
          type="button"
          className="campaign-primary zone-screen__confirm"
          onClick={save}
          disabled={pending}
        >
          Salvar build
        </button>
      </div>
    </section>
  )
}

/**
 * Texto de cada motivo de recusa do Usar cofre (REQ-52); outro motivo → ''
 * (só a `message`). `name`: a carta de `details.cardId` ou a da operação recusada.
 */
function vaultReasonText(error: ActionNotAllowedError, name: string): string {
  switch (error.reason) {
    case 'notInInventory':
      return `${name} não está no inventário nessa quantidade.`
    case 'notInTcgFolder':
      return `Não há essas cópias de ${name} na pasta de TCG.`
    case 'notStorable':
      return `${name} não pode ir para o cofre.`
    case 'notInVault':
      return `Não há essa quantidade de ${name} no cofre.`
    case 'vaultFull':
      return 'O cofre está cheio.'
    case 'notEnoughGold':
      return 'Não há ouro suficiente na bolsa.'
    case 'vaultGoldFull':
      return 'O ouro passaria da capacidade do cofre.'
    case 'notEnoughVaultGold':
      return 'Não há ouro suficiente no cofre.'
    case 'purseFull':
      return 'O ouro passaria da capacidade da bolsa.'
    case 'notAttribute':
      return `${name} não é carta de atributo.`
    case 'deckSlotsFull':
      return 'Não há slot de deck livre.'
    case 'deckNotFound':
      return 'Esse deck guardado não existe.'
    case 'inventoryFull':
      return 'Não há espaço no inventário.'
    case 'tcgFolderFull':
    case 'buildBelowMinimum':
    case 'notOwned':
    case 'copyLimitExceeded':
    case 'attributeNotInDiscard':
      return reasonText(error, name)
    case 'peakRequirementNotMet':
    case 'classRestricted':
    case 'shieldBlocked':
    case 'notConnected':
    case 'noActionPoints':
    case 'notEquipment':
    case 'slotEmpty':
    case 'zoneActionUnavailable':
    case 'notScavengeable':
    case 'equipmentNotInUse':
    case 'effectNotFound':
    case 'notActivatable':
    case 'notActivatableYet':
    case 'notEnoughVigor':
    case 'notEnoughLife':
    case 'notEnoughPeak':
    case 'paymentInvalid':
    case 'paymentRestricted':
    case 'minimumNotMet':
    case 'choicePending':
    case 'eventDeckEmpty':
    case 'staleEncounter':
    case 'wrongEventPhase':
    case 'eventPaymentStarted':
    case 'escapeForbidden':
    case 'requirementPaid':
    case 'requirementNotPayable':
    case 'requirementsNotPaid':
    case 'eventMinimumNotMet':
    case 'staleReward':
    case 'rewardDoesNotFit':
    case 'combatInProgress':
    case 'staleCombat':
    case 'staleCombatTurn':
    case 'wrongCombatPhase':
    case 'combatTargetUnavailable':
    case 'combatAbilityUnavailable':
    case 'playerDown':
    case 'combatDecisionExpired':
    case 'combatRecruitmentClosed':
    case 'combatDecisionNotOwned':
    case 'combatCandidateIneligible':
    case 'combatOrderInvalid':
    case 'combatDecisionPending':
    case 'staleTriggeredEffectChoice':
    case 'triggeredEffectUnavailable':
    case 'staleEffectChoice':
    case 'effectChoiceInvalid':
    case 'targetUnavailable':
      return ''
    case 'questOfferUnavailable':
    case 'questNotOpen':
    case 'questWrongStage':
    case 'questWrongZone':
    case 'questObjectivesIncomplete':
    case 'questLimitReached':
    case 'genericQuestAlreadyOpen':
    case 'questClassIneligible':
    case 'questSpecializationIneligible':
    case 'questPeakTooLow':
    case 'notInMarketStock': // FEAT-16: textos do mercado em marketReasonText (REQ-74)
    case 'notMarketBooster':
    case 'singlesUnavailable':
    case 'showcaseSlotNotFound':
    case 'showcaseSlotEmpty':
    case 'notLotMultiple':
    case 'artificerInactive': // FEAT-17: textos do ferreiro em blacksmithReasonText (REQ-81)
    case 'equipmentNotFound':
    case 'notBroken':
    case 'equipmentBroken':
    case 'notRefinable':
    case 'refinementMaterialsMissing':
    case 'refineLevelMax':
    case 'refineLevelTooHigh':
    case 'realignNotAvailable':
    case 'notRealignable':
    case 'alreadyRealigned':
    case 'modifierIndexInvalid':
    case 'enchantNotAvailable':
    case 'enchantmentNotOffered':
    case 'notEnchantable':
    case 'enchantSlotUnavailable':
    case 'replaceIndexRequired':
    case 'replaceIndexInvalid':
    case 'recipeMissing':
    case 'materialsMissing':
    case 'noMount': // FEAT-18: texto próprio no ramo de cada ação.
    case 'mountAlreadyOwned':
    case 'mountNotOffered':
    case 'noCompletion':
    case 'notCompletionZone':
    case 'completionRequirementNotMet':
    case 'mountNotEmpty':
    case 'notYourTurn':
    case 'staleTradeRevision':
    case 'notAmplifiable':
    case 'amplifyUnitsExceeded':
    case 'notEnoughAmplifyCost':
    case 'boostCardNotInHand':
    case 'boostCardNotEligible':
    case 'boostForbidden':
    case 'techniqueUnavailable':
    case 'notInHand':
    case 'tradeTargetUnavailable':
    case 'tradeOfferUnavailable':
    case 'staleTrade':
      return error.message
    case 'notBooster':
      return `${name} não é um booster.`
    case 'boosterEmpty':
      return 'A coleção deste booster não tem cartas disponíveis.'
    default: {
      const _exhaustive: never = error.reason
      return _exhaustive
    }
  }
}

/**
 * Texto de cada motivo de recusa do Ir ao Mercado (REQ-74). Os motivos do
 * cofre que o mercado também devolve (`notInInventory`, `notInTcgFolder`)
 * seguem o REQ-52; outro motivo → '' ou só a `message`.
 */
function marketReasonText(error: ActionNotAllowedError, name: string): string {
  switch (error.reason) {
    case 'notInMarketStock':
      return `${name} não está no estoque deste mercado.`
    case 'notMarketBooster':
      return `${name} não está à venda neste mercado.`
    case 'singlesUnavailable':
      return 'Este mercado não vende singles.'
    case 'showcaseSlotNotFound':
      return 'Esse slot não existe na vitrine.'
    case 'showcaseSlotEmpty':
      return 'Esse slot da vitrine está vazio.'
    case 'notLotMultiple':
      return `${name} só é vendido em lotes inteiros.`
    case 'tcgFolderFull':
      return 'Não há espaço na pasta de TCG.'
    case 'mountNotOffered': // REQ-87
      return `Este Estábulo não vende ${name}.`
    case 'mountAlreadyOwned':
      return 'Você já tem uma montaria: venda a atual antes.'
    case 'noMount':
      return 'Você não tem montaria.'
    case 'mountNotEmpty':
      return 'Esvazie o inventário extra e a pasta extra antes de vender a montaria.'
    default:
      return vaultReasonText(error, name)
  }
}

/** Recusa ou erro do último "Confirmar" do mercado (REQ-74). */
function marketFailureText(
  error: Error,
  refused: MarketOperation | undefined,
  cards: Cards,
): string {
  if (!(error instanceof ActionNotAllowedError)) return errorText(error)
  const cardId =
    error.cardId ??
    (refused !== undefined && 'cardId' in refused ? refused.cardId : '')
  const reason = marketReasonText(error, nameOf(cards, cardId))
  return reason === '' ? error.message : `${error.message} ${reason}`
}

/**
 * Texto de cada motivo de recusa do Ir ao Ferreiro e da Oficina (REQ-81);
 * `notEnoughGold` e `notInInventory` seguem o REQ-52; outro motivo → ''.
 */
function blacksmithReasonText(
  error: ActionNotAllowedError,
  name: string,
): string {
  switch (error.reason) {
    case 'equipmentNotFound':
      return 'Esse equipamento não está mais lá.'
    case 'notBroken':
      return `${name} não está quebrado.`
    case 'equipmentBroken':
      return `${name} está quebrado: conserte antes.`
    case 'notRefinable':
      return `${name} não pode ser refinado.`
    case 'refinementMaterialsMissing':
      return `${name} não tem materiais de refino definidos.`
    case 'refineLevelMax':
      return `${name} já está no refino máximo.`
    case 'refineLevelTooHigh':
      return 'A Oficina não refina acima desse nível.'
    case 'realignNotAvailable':
      return 'A Oficina não realinha.'
    case 'notRealignable':
      return `${name} não pode ser realinhado.`
    case 'alreadyRealigned':
      return `${name} já foi realinhado.`
    case 'modifierIndexInvalid':
      return 'Escolha outro modificador principal.'
    case 'enchantNotAvailable':
      return 'A Oficina não encanta.'
    case 'enchantmentNotOffered':
      return 'Este ferreiro não oferece esse encantamento.'
    case 'notEnchantable':
      return `${name} não pode ser encantado.`
    case 'enchantSlotUnavailable':
      return `${name} não tem slot para esse encantamento.`
    case 'replaceIndexRequired':
      return 'Escolha o encantamento a substituir.'
    case 'replaceIndexInvalid':
      return 'O encantamento a substituir não existe.'
    case 'recipeMissing':
      return `${name} não é uma receita.`
    case 'materialsMissing':
      return 'Faltam materiais.'
    case 'inventoryFull':
      return 'Não há espaço no inventário.'
    case 'notEnoughGold':
    case 'notInInventory':
      return vaultReasonText(error, name)
    default:
      return ''
  }
}

/** Recusa sem `operationIndex` do ferreiro: vai para a área de status (REQ-81). */
function isBlacksmithStatusRefusal(error: Error): boolean {
  return (
    error instanceof ActionNotAllowedError && error.operationIndex === undefined
  )
}

/** Recusa ou erro do último "Confirmar" do ferreiro, na seção (REQ-81). */
function blacksmithFailureText(
  error: Error,
  refusedCardId: string,
  cards: Cards,
): string {
  if (isBlacksmithStatusRefusal(error)) return ''
  if (!(error instanceof ActionNotAllowedError)) return errorText(error)
  const reason = blacksmithReasonText(
    error,
    nameOf(cards, error.cardId ?? refusedCardId),
  )
  return reason === '' ? error.message : `${error.message} ${reason}`
}

/** Descrição de uma operação na lista "Operações" (REQ-52). */
function describeOperation(op: VaultOperation, cards: Cards): string {
  const total = (list: CardCopies[]) =>
    list.reduce((sum, { copies }) => sum + copies, 0)
  switch (op.operation) {
    case 'store':
      return `Guardar ${op.quantity}× ${nameOf(cards, op.cardId)}`
    case 'take':
      return `Retirar ${op.quantity}× ${nameOf(cards, op.cardId)}`
    case 'discard':
      return `Descartar ${op.quantity}× ${nameOf(cards, op.cardId)}`
    case 'storeGold':
      return `Guardar ${op.amount} de ouro`
    case 'takeGold':
      return `Retirar ${op.amount} de ouro`
    case 'saveDeck':
      return `Guardar deck de ${total(op.cards)} cartas`
    case 'unpackDeck':
      return `Desmontar deck ${op.deckIndex + 1}`
    case 'swapBuild':
      return `Usar deck ${op.deckIndex + 1} como build`
    case 'editBuild':
      return `Editar a build (${total(op.build)} cartas)`
    case 'openBooster':
      return `Abrir ${nameOf(cards, op.cardId)}`
    default: {
      const _exhaustive: never = op
      return _exhaustive
    }
  }
}

/** "Guardar no cofre", "Retirar do cofre", "Descartar do cofre": carta + quantidade. */
function CardOperationForm({
  legend,
  cardIds,
  cards,
  warning,
  onAdd,
  pending,
}: {
  legend: string
  cardIds: string[]
  cards: Cards
  warning?: string
  onAdd: (cardId: string, quantity: number) => void
  pending: boolean
}) {
  const selectId = useId()
  const [cardId, setCardId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [error, setError] = useState('')
  function add(): void {
    if (!isIntFrom(quantity, 1)) {
      setError(invalidQuantity)
      return
    }
    setError('')
    onAdd(cardId, Number(quantity))
  }
  return (
    <fieldset disabled={pending}>
      <legend>{legend}</legend>
      <label htmlFor={selectId}>Carta</label>
      <select
        id={selectId}
        value={cardId}
        onChange={(e) => setCardId(e.target.value)}
      >
        <option value="">Escolha uma carta</option>
        {cardIds.map((id) => (
          <option key={id} value={id}>
            {nameOf(cards, id)}
          </option>
        ))}
      </select>
      <NumberField
        label="Quantidade"
        value={quantity}
        onChange={setQuantity}
        min={1}
        error={error}
      />
      {warning !== undefined && <p>{warning}</p>}
      <button type="button" onClick={add} disabled={pending || cardId === ''}>
        Acrescentar
      </button>
    </fieldset>
  )
}

/** "Abrir booster": boosters de `vault.slots`, um por vez (REQ-75). */
function BoosterForm({
  cardIds,
  cards,
  onAdd,
  pending,
}: {
  cardIds: string[]
  cards: Cards
  onAdd: (cardId: string) => void
  pending: boolean
}) {
  const selectId = useId()
  const [cardId, setCardId] = useState('')
  return (
    <fieldset disabled={pending}>
      <legend>Abrir booster</legend>
      <label htmlFor={selectId}>Booster</label>
      <select
        id={selectId}
        value={cardId}
        onChange={(e) => setCardId(e.target.value)}
      >
        <option value="">Escolha um booster</option>
        {cardIds.map((id) => (
          <option key={id} value={id}>
            {nameOf(cards, id)}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onAdd(cardId)}
        disabled={pending || cardId === ''}
      >
        Acrescentar
      </button>
    </fieldset>
  )
}

/** "Ouro": "Guardar ouro" e "Retirar ouro" com o mesmo campo (REQ-52). */
function GoldForm({
  onAdd,
  pending,
}: {
  onAdd: (op: VaultOperation) => void
  pending: boolean
}) {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  function add(operation: 'storeGold' | 'takeGold'): void {
    if (!isIntFrom(amount, 1)) {
      setError(invalidQuantity)
      return
    }
    setError('')
    onAdd({ operation, amount: Number(amount) })
  }
  return (
    <fieldset disabled={pending}>
      <legend>Ouro</legend>
      <ResourceIcon resource="gold" inline />
      <NumberField
        label="Quantidade de ouro"
        value={amount}
        onChange={setAmount}
        min={1}
        error={error}
      />
      <button type="button" onClick={() => add('storeGold')} disabled={pending}>
        Guardar ouro
      </button>
      <button type="button" onClick={() => add('takeGold')} disabled={pending}>
        Retirar ouro
      </button>
    </fieldset>
  )
}

/**
 * Formulário de cópias por carta ("Guardar deck", "Editar build"): campos
 * inteiros ≥ 0; "Acrescentar" leva as linhas ≥ 1, em ordem de `cardId`.
 */
function CopiesForm({
  legend,
  rows,
  cards,
  fieldLabel,
  details,
  initial,
  onAdd,
  pending,
}: {
  legend: string
  rows: string[]
  cards: Cards
  fieldLabel: (cardId: string) => string
  details?: (cardId: string) => string[]
  initial: (cardId: string) => number
  onAdd: (list: CardCopies[]) => void
  pending: boolean
}) {
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [invalid, setInvalid] = useState<string[]>([])
  const valueOf = (cardId: string) => draft[cardId] ?? String(initial(cardId))
  function add(): void {
    const wrong = rows.filter((id) => !isIntFrom(valueOf(id), 0))
    setInvalid(wrong)
    if (wrong.length > 0) return
    onAdd(
      rows
        .map((cardId) => ({ cardId, copies: Number(valueOf(cardId)) }))
        .filter(({ copies }) => copies >= 1),
    )
  }
  return (
    <fieldset disabled={pending}>
      <legend>{legend}</legend>
      {rows.map((cardId) => (
        <div key={cardId}>
          <AttributeCardPreview card={cards.get(cardId)} />
          {details?.(cardId).map((text) => (
            <p key={text}>{text}</p>
          ))}
          <NumberField
            label={fieldLabel(cardId)}
            value={valueOf(cardId)}
            onChange={(value) => setDraft({ ...draft, [cardId]: value })}
            min={0}
            error={invalid.includes(cardId) ? invalidCopies : ''}
          />
        </div>
      ))}
      <button type="button" onClick={add} disabled={pending}>
        Acrescentar
      </button>
    </fieldset>
  )
}

/** Recusa ou erro do último "Confirmar", mostrado na seção (REQ-52). */
type VaultFailure = { error: Error; operations: VaultOperation[] }

/** Conteúdo do cofre (REQ-50), só dentro do modal "Cofre" (REQ-149). */
function VaultContents({
  member,
  cards,
}: {
  member: PartyMember
  cards: Cards
}) {
  const { player } = member
  const vaultId = `vault-${member.id}`
  const decksId = `vault-decks-${member.id}`
  return (
    <>
      <h3 id={vaultId}>
        Cofre ({player.vault.slots.length} de {player.vaultCapacity} slots)
      </h3>
      {player.vault.slots.length === 0 ? (
        <p>Cofre vazio.</p>
      ) : (
        <ul aria-labelledby={vaultId}>
          {player.vault.slots.map(({ cardId, quantity, equipmentState }, i) => (
            <li key={i}>
              <span>
                {quantity}× {nameOf(cards, cardId)}
                {equipmentStateSuffix(equipmentState, cards.get(cardId))}
              </span>
              <AttributeCardPreview card={cards.get(cardId)} />
            </li>
          ))}
        </ul>
      )}
      <p>
        <ResourceIcon resource="gold" inline />{' '}
        {`Ouro no cofre ${player.vault.gold} (capacidade ${player.vaultGoldCapacity})`}
      </p>
      <h3 id={decksId}>
        Decks guardados (até {player.vaultDeckSlots} slots de deck, contando a
        build em uso)
      </h3>
      {player.vault.decks.length === 0 ? (
        <p>Nenhum deck guardado.</p>
      ) : (
        <ul aria-labelledby={decksId}>
          {player.vault.decks.map((deck, i) => (
            <li key={i}>
              Deck {i + 1}
              <ul aria-label={`Deck ${i + 1}`}>
                {deck.map(({ cardId, copies }) => (
                  <li key={cardId}>
                    <span>
                      {copies}× {nameOf(cards, cardId)}
                    </span>
                    <AttributeCardPreview card={cards.get(cardId)} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** Seção "Usar cofre" (REQ-52): monta a lista de operações e envia o lote. */
function UseVault({
  player,
  cards,
  onConfirm,
  pending,
}: {
  player: PartyMember['player']
  cards: Cards
  onConfirm: (
    operations: VaultOperation[],
    onError: (error: Error) => void,
  ) => void
  pending: boolean
}) {
  const [operations, setOperations] = useState<VaultOperation[]>([])
  const [failure, setFailure] = useState<VaultFailure | null>(null)

  // Editar a lista tira a marca e o texto da recusa: o índice deixaria de valer.
  function edit(next: VaultOperation[]): void {
    setOperations(next)
    setFailure(null)
  }
  const append = (op: VaultOperation) => edit([...operations, op])
  function swap(i: number, j: number): void {
    const next = [...operations]
    ;[next[i], next[j]] = [next[j], next[i]]
    edit(next)
  }

  // Escolhas pelo estado recebido, sem descontar a lista (D-59 item 1).
  const storable = [
    ...new Set([
      ...player.inventory.map(({ cardId }) => cardId),
      ...player.tcgFolder.map(({ cardId }) => cardId),
    ]),
  ].sort(byCardId)
  const vaultCardIds = [
    ...new Set(player.vault.slots.map(({ cardId }) => cardId)),
  ]
  // Tipo da carta do catálogo: dado de exibição, não regra (D-58).
  const vaultAttributes = [
    ...new Set(
      vaultCardIds.filter((id) => cards.get(id)?.type === 'attribute'),
    ),
  ].sort(byCardId)
  const vaultBoosters = vaultCardIds
    .filter((id) => isBooster(cards.get(id)))
    .sort(byCardId)
  const availability = player.buildAvailability?.editBuild
  const buildRows = (
    availability?.map(({ cardId }) => cardId) ?? [
      ...new Set([
        ...player.build.map(({ cardId }) => cardId),
        ...vaultAttributes,
      ]),
    ]
  ).sort(byCardId)
  const saveDeckRows = [
    ...new Set([
      ...vaultAttributes,
      ...(availability
        ?.filter(({ maxCopies }) => maxCopies === null)
        .map(({ cardId }) => cardId) ?? []),
    ]),
  ].sort(byCardId)
  const inBuild = (cardId: string) =>
    player.build.find((entry) => entry.cardId === cardId)?.copies ?? 0
  const inVault = (cardId: string) =>
    player.vault.slots
      .filter((slot) => slot.cardId === cardId)
      .reduce((sum, { quantity }) => sum + quantity, 0)

  const refusedIndex =
    failure?.error instanceof ActionNotAllowedError
      ? failure.error.operationIndex
      : undefined
  let failureText = ''
  if (failure !== null) {
    const { error } = failure
    if (error instanceof ActionNotAllowedError) {
      const refused =
        refusedIndex === undefined
          ? undefined
          : failure.operations[refusedIndex]
      const cardId =
        error.cardId ??
        (refused !== undefined && 'cardId' in refused ? refused.cardId : '')
      const reason = vaultReasonText(error, nameOf(cards, cardId))
      failureText = reason === '' ? error.message : `${error.message} ${reason}`
    } else failureText = errorText(error)
  }

  return (
    <section aria-labelledby="use-vault-title">
      <h2 id="use-vault-title">Usar cofre</h2>
      <div className="zone-screen__offers">
        <CardOperationForm
          legend="Guardar no cofre"
          cardIds={storable}
          cards={cards}
          onAdd={(cardId, quantity) =>
            append({ operation: 'store', cardId, quantity })
          }
          pending={pending}
        />
        <CardOperationForm
          legend="Retirar do cofre"
          cardIds={vaultCardIds}
          cards={cards}
          onAdd={(cardId, quantity) =>
            append({ operation: 'take', cardId, quantity })
          }
          pending={pending}
        />
        <CardOperationForm
          legend="Descartar do cofre"
          cardIds={vaultCardIds}
          cards={cards}
          warning="A carta descartada vai para o limbo e não volta."
          onAdd={(cardId, quantity) =>
            append({ operation: 'discard', cardId, quantity })
          }
          pending={pending}
        />
        <BoosterForm
          cardIds={vaultBoosters}
          cards={cards}
          onAdd={(cardId) => append({ operation: 'openBooster', cardId })}
          pending={pending}
        />
        <GoldForm onAdd={append} pending={pending} />
        <CopiesForm
          legend="Guardar deck"
          rows={saveDeckRows}
          cards={cards}
          fieldLabel={(cardId) => `Cópias de ${nameOf(cards, cardId)}`}
          initial={() => 0}
          onAdd={(list) => append({ operation: 'saveDeck', cards: list })}
          pending={pending}
        />
        {player.vault.decks.map((_, i) => (
          <div key={i}>
            <button
              type="button"
              onClick={() => append({ operation: 'unpackDeck', deckIndex: i })}
              disabled={pending}
            >
              Desmontar deck {i + 1}
            </button>
            <button
              type="button"
              onClick={() => append({ operation: 'swapBuild', deckIndex: i })}
              disabled={pending}
            >
              Usar deck {i + 1} como build
            </button>
          </div>
        ))}
        <CopiesForm
          legend="Editar build"
          rows={buildRows}
          cards={cards}
          fieldLabel={(cardId) => `Cópias na build de ${nameOf(cards, cardId)}`}
          details={(cardId) => [
            `Na build: ${inBuild(cardId)}`,
            `No cofre: ${inVault(cardId)}`,
            ...availabilityText(
              availability?.find((entry) => entry.cardId === cardId)?.maxCopies,
            ),
          ]}
          initial={inBuild}
          onAdd={(build) => append({ operation: 'editBuild', build })}
          pending={pending}
        />
      </div>
      <div className="zone-screen__list">
        <h3 id="vault-operations-title">Operações</h3>
        {operations.length === 0 && <p>Nenhuma operação.</p>}
        <ol aria-labelledby="vault-operations-title">
          {operations.map((op, i) => (
            <li key={i}>
              <span>
                {i + 1}. {describeOperation(op, cards)}
              </span>
              {failure !== null && refusedIndex === i && (
                <strong>Recusada</strong>
              )}
              <button
                type="button"
                onClick={() => edit(operations.filter((_, j) => j !== i))}
                disabled={pending}
              >
                Remover
              </button>
              <button
                type="button"
                onClick={() => swap(i, i - 1)}
                disabled={pending || i === 0}
              >
                Subir
              </button>
              <button
                type="button"
                onClick={() => swap(i, i + 1)}
                disabled={pending || i === operations.length - 1}
              >
                Descer
              </button>
            </li>
          ))}
        </ol>
        {failureText !== '' && <p>{failureText}</p>}
        <NothingSpentYet />
        <button
          type="button"
          className="campaign-primary zone-screen__confirm"
          onClick={() =>
            onConfirm(operations, (error) => setFailure({ error, operations }))
          }
          disabled={pending || operations.length === 0}
        >
          Confirmar (1 ponto de ação)
        </button>
      </div>
    </section>
  )
}

/**
 * Imagem do avatar do membro pela `imageUrl` da galeria recebida (REQ-155,
 * D-79); sem avatar, sem imagem ou sem carregar, o `fallback`.
 */
/**
 * Relógio da vez no cabeçalho (REQ-144, REQ-333): região "A vez" (REQ-36) com
 * rodada, tambor da ordem das vezes e pontos de ação, fora do combate, e
 * "Encerrar a vez" (REQ-37, REQ-38).
 */
function TurnClock({
  party,
  watching,
  onEndTurn,
  onOpenSheet,
  pending,
}: {
  party: Party
  /** Vez de outro: o saldo dele não é acompanhado (T-404). */
  watching: boolean
  onEndTurn: () => void
  onOpenSheet: (memberId: string) => void
  pending: boolean
}) {
  const { round, actionPoints } = party.turn
  const host = party.members.find((m) => m.isHost)
  return (
    <section className="hud-clock" aria-labelledby="turn-title">
      <h2 id="turn-title" className="hud-clock__title">
        A vez
      </h2>
      {!party.combat && (
        <div className="hud-clock__seal">
          <p className="hud-clock__round visually-hidden">Rodada {round}</p>
          <span aria-hidden="true">Rodada</span>
          <strong aria-hidden="true">{round}</strong>
        </div>
      )}
      <div className="hud-clock__turn">
        <h1 title={party.name}>{party.name}</h1>
        {!party.combat && <TurnDrum party={party} onOpenSheet={onOpenSheet} />}
      </div>
      {!party.combat && (
        <Tooltip
          text={
            <>
              <strong>Pontos de ação</strong>
              <p>
                Os pontos de ação pagam ações de zona, como Movimentar. O número
                mostra quantos ainda restam nesta vez.
              </p>
              <p>
                Cada participante começa sua vez com 3 pontos por padrão e pode
                ganhar pontos extras por efeitos. Mudar de zona não renova os
                pontos.
              </p>
              <p>
                Com zero, ainda é possível usar ações gratuitas disponíveis,
                como Preparar, antes de encerrar a vez.
              </p>
            </>
          }
        >
          {(trigger) => (
            <p {...trigger} className="hud-clock__points" tabIndex={0}>
              <img
                className="resource-icon__glyph"
                src={resourceCatalog.actionPoints.icon}
                alt=""
              />
              <span className="hud-clock__digits">
                {watching ? '–' : actionPoints}
              </span>
              <span className="visually-hidden">
                {!watching && actionPoints === 1
                  ? ' ponto de ação'
                  : ' pontos de ação'}
              </span>
            </p>
          )}
        </Tooltip>
      )}
      {!party.combat && host?.player.availableActions.includes('endTurn') && (
        <ActionButton
          className="campaign-primary hud-end-turn"
          action="endTurn"
          onClick={onEndTurn}
          disabled={pending}
        >
          Encerrar a vez
        </ActionButton>
      )}
    </section>
  )
}

/**
 * Ações do host na zona onde ele está, no popover da zona (REQ-139): "Iniciar
 * evento", "Recuperar" (REQ-41, um botão que pede a opção), "Ajustar deck"
 * (REQ-42), "Vasculhar" (REQ-51), "Usar cofre" (REQ-52), Ferreiro e Oficina
 * (REQ-80), "Ir ao Mercado", "Salvar ponto de respawn", "Concluir dimensão" e
 * "Negociar", com os mesmos textos, pedidos e estados de antes.
 */
/** Há botão de ação no popover da zona do host (REQ-139)? Espelha as condições de `HereActions` (REQ-296). */
function hasHereActions(party: Party, host: PartyMember): boolean {
  const actions = host.player.availableActions
  const turn = host.id === party.turn.memberId
  return (
    (!party.randomEventEncounter && turn && actions.includes('startEvent')) ||
    (turn && actions.includes('saveRespawnPoint')) ||
    (
      [
        'recover',
        'adjustDeck',
        'scavenge',
        'useVault',
        'visitBlacksmith',
        'artificerWorkshop',
        'visitMarket',
        'completeDimension',
      ] as const
    ).some((type) => actions.includes(type))
  )
}

function HereActions({
  party,
  onStartEvent,
  onCompleteDimension,
  onSaveRespawnPoint,
  onChoose,
  onAdjust,
  onVault,
  onMarket,
  onBlacksmith,
  adjusting,
  vaulting,
  marketing,
  smithing,
  pending,
}: {
  party: Party
  onStartEvent: () => void
  onCompleteDimension: () => void
  onSaveRespawnPoint: () => void
  /** Abre o modal da escolha (REQ-353). */
  onChoose: (kind: 'recover' | 'scavenge') => void
  onAdjust: () => void
  onVault: () => void
  onMarket: () => void
  onBlacksmith: (source: BlacksmithSource) => void
  adjusting: boolean
  vaulting: boolean
  marketing: boolean
  smithing: BlacksmithSource | null
  pending: boolean
}) {
  const host = party.members.find((m) => m.isHost)
  if (host === undefined) return null
  const actions = host.player.availableActions
  return (
    <div className="campaign-controls">
      {!party.randomEventEncounter &&
        host.id === party.turn.memberId &&
        actions.includes('startEvent') && (
          <ZoneAction
            action="startEvent"
            disabled={pending}
            onClick={onStartEvent}
            label="Iniciar evento"
          />
        )}
      {actions.includes('recover') && (
        <ZoneAction
          action="recover"
          onClick={() => onChoose('recover')}
          disabled={pending}
          label="Recuperar"
        />
      )}
      {actions.includes('adjustDeck') && (
        <ZoneAction
          action="adjustDeck"
          onClick={onAdjust}
          disabled={pending || adjusting}
          label="Ajustar deck"
        />
      )}
      {actions.includes('scavenge') &&
        host.player.scavengeTargets.length > 0 && (
          <ZoneAction
            action="scavenge"
            onClick={() => onChoose('scavenge')}
            disabled={pending}
            label={
              host.player.freeScavenge
                ? 'Vasculhar (sem gastar ponto)'
                : 'Vasculhar'
            }
          />
        )}
      {actions.includes('useVault') && (
        <ZoneAction
          action="useVault"
          onClick={onVault}
          disabled={pending || vaulting}
          label="Usar cofre"
        />
      )}
      {/* REQ-80: logo antes de "Ir ao Mercado", na ordem de availableActions. */}
      {actions.flatMap((type) =>
        type === 'visitBlacksmith' || type === 'artificerWorkshop'
          ? [
              <ZoneAction
                key={type}
                action={type}
                onClick={() =>
                  onBlacksmith(
                    type === 'visitBlacksmith' ? 'blacksmith' : 'workshop',
                  )
                }
                disabled={pending || smithing !== null}
                label={
                  type === 'visitBlacksmith'
                    ? 'Ir ao Ferreiro'
                    : 'Oficina do Artífice'
                }
              />,
            ]
          : [],
      )}
      {actions.includes('visitMarket') && (
        <ZoneAction
          action="visitMarket"
          onClick={onMarket}
          disabled={pending || marketing}
          label="Ir ao Mercado"
        />
      )}
      {host.id === party.turn.memberId &&
        actions.includes('saveRespawnPoint') && (
          <ZoneAction
            action="saveRespawnPoint"
            onClick={onSaveRespawnPoint}
            disabled={pending}
            label="Salvar ponto de respawn"
          />
        )}
      {actions.includes('completeDimension') && (
        <ZoneAction
          action="completeDimension"
          onClick={onCompleteDimension}
          disabled={pending}
          label="Concluir dimensão (1 PA)"
        />
      )}
    </div>
  )
}

/** Estado da partida preparada (REQ-30) com a vez (REQ-36) e o mapa (REQ-34). */
function DimensionCompletionDialog({
  summary,
  members,
  cards,
  onContinue,
}: {
  summary: NonNullable<Party['lastDimensionCompletion']>
  members: Party['members']
  cards: Cards
  onContinue: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const prizeTitle = useId()
  const still = useReducedMotion() ?? false
  const entrance = useSpring({
    from: { opacity: still ? 1 : 0, y: still ? 0 : 12 },
    to: { opacity: 1, y: 0 },
    config: { duration: 160 },
    immediate: still,
  })
  const names = new Map(
    members.map(({ id, characterName }) => [id, characterName]),
  )

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <animated.dialog
      ref={dialog}
      className="campaign-panel campaign-outcome campaign-completion"
      aria-labelledby={title}
      onCancel={(event) => event.preventDefault()}
      style={entrance}
    >
      <h2 id={title}>Dimensão concluída: {summary.completedDimensionName}</h2>
      {summary.playTimeSeconds !== null && (
        <p>Tempo na dimensão: {formatPlayTime(summary.playTimeSeconds)}</p>
      )}
      <h3 id={prizeTitle}>Prêmio máximo</h3>
      <ul aria-labelledby={prizeTitle}>
        {summary.members.map(({ memberId, cards: prizes, gold }) => (
          <li key={memberId}>
            {names.get(memberId)}
            <ul>
              {prizes.map(({ cardId, copies, destination }) => (
                <li key={JSON.stringify([cardId, destination])}>
                  {copies}× {nameOf(cards, cardId)} para{' '}
                  {receiveSpaceText[destination]}
                </li>
              ))}
              <li>+{gold} de ouro</li>
            </ul>
          </li>
        ))}
      </ul>
      <ul>
        {summary.members.map(({ memberId, peakDelta }) => (
          <li key={memberId}>
            {names.get(memberId)}: Pico +{peakDelta}
          </li>
        ))}
      </ul>
      <p>Itens de conclusão saíram do jogo.</p>
      <p>
        {summary.next.type === 'nextDimension'
          ? `Próxima dimensão: ${summary.next.name}`
          : 'O save ficou congelado até o lançamento da próxima dimensão.'}
      </p>
      <button type="button" onClick={onContinue}>
        Continuar
      </button>
    </animated.dialog>
  )
}

type HudPanel = 'inventory' | 'folder'

function PreparedMatch({
  party,
  classes,
  cards,
  onMove,
  onCompleteDimension,
  onSaveRespawnPoint,
  onRecover,
  onScavenge,
  onSaveBuild,
  onUseVault,
  onVisitMarket,
  onBlacksmith,
  onEquip,
  onUnequip,
  onOpenBooster,
  onTransfer,
  onActivate,
  onUseAbility,
  onEvent,
  onUseTechnique,
  onOpenSummary,
  eventError,
  outcome,
  onLeaveOutcome,
  adjustError,
  adjusting,
  setAdjusting,
  vaulting,
  setVaulting,
  marketing,
  setMarketing,
  smithing,
  setSmithing,
  moving,
  quests,
  memberActions,
  unresolved,
  tradeEditor,
  watch,
  sheetMemberId,
  onCloseSheet,
  hudPanel,
  onOpenPanel,
  onClosePanel,
  combatStage,
  boost,
  handOrder,
  onHandOrder,
  decisions,
  drawer,
}: {
  /** Ordem que o jogador deu à própria mão (REQ-325). */
  handOrder: readonly string[]
  onHandOrder: (order: string[]) => void
  /** Escolha do Reforço com as cartas da mão (REQ-361). */
  boost: BoostChoice | null
  /** Combate em andamento ou o seu resultado, no lugar do mapa (REQ-141, REQ-305). */
  combatStage: ReactNode
  /** Decisões obrigatórias do host, no alto do palco (REQ-304). */
  decisions: ReactNode
  /** Conteúdo da lateral abaixo dos equipamentos (REQ-304). */
  drawer: ReactNode
  /** Membro com a ficha aberta (REQ-145); fica na tela da sessão para não fechar quando a mesa remonta. */
  sheetMemberId: string | null
  onCloseSheet: () => void
  /** Modal aberto por um botão de painel (REQ-146). */
  hudPanel: HudPanel | null
  onOpenPanel: (panel: HudPanel) => void
  onClosePanel: () => void
  party: Party
  classes: ClassDefinition[]
  cards: Cards
  quests: ReactNode
  memberActions: MemberActions
  /** Ação sem resposta, a reenviar ou retomar (REQ-124). */
  unresolved: boolean
  tradeEditor: ReactNode
  /** Vez de outro em andamento (T-404): os controles dela. */
  watch: ReactNode
  onMove: (zoneId: string, viaZoneId?: string) => void
  onCompleteDimension: () => void
  onSaveRespawnPoint: () => void
  onRecover: (option: RecoverAction['option']) => void
  onScavenge: (cardId: string) => void
  onSaveBuild: (build: CardCopies[]) => void
  onUseVault: (
    operations: VaultOperation[],
    onError: (error: Error) => void,
  ) => void
  onVisitMarket: (
    operations: MarketOperation[],
    onError: (error: Error) => void,
  ) => void
  onBlacksmith: (
    source: BlacksmithSource,
    operations: BlacksmithOperation[],
    onError: (error: Error) => void,
  ) => void
  onEquip: NonNullable<PrepareControls['onEquip']>
  onUnequip: NonNullable<PrepareControls['onUnequip']>
  onOpenBooster: NonNullable<PrepareControls['onOpenBooster']>
  onTransfer: PrepareControls['onTransfer']
  onActivate: ActivateEffect
  onUseAbility: PrepareControls['onUseAbility']
  onEvent: (action: RandomEventAction) => void
  onUseTechnique: (action: UseTechnique, onSuccess: () => void) => void
  /** A minha moeda no mapa abre o meu resumo (T-400). */
  onOpenSummary: () => void
  eventError: Error | null
  /** Desfecho do encontro visto nesta sessão, até o retorno ao mapa (REQ-299). */
  outcome: RandomEventOutcome | null
  onLeaveOutcome: () => void
  adjustError: string
  adjusting: boolean
  setAdjusting: (open: boolean) => void
  vaulting: boolean
  setVaulting: (open: boolean) => void
  marketing: boolean
  setMarketing: (open: boolean) => void
  smithing: BlacksmithSource | null
  setSmithing: (source: BlacksmithSource | null) => void
  moving: boolean
}) {
  const host = party.members.find((m) => m.isHost)
  const [picked, setPicked] = useState<PickedCopies>({})
  const [paymentBoxes, setPaymentBoxes] = useState<PaymentBoxes | null>(null)
  const pick = (key: string, copyIds: string[]) =>
    setPicked((current) => ({ ...current, [key]: copyIds }))
  const hostPrepare: PrepareControls | null =
    !party.combat && host?.player.availableActions.includes('prepare')
      ? {
          ...(party.randomEventEncounter === null && {
            onEquip,
            onUnequip,
            onOpenBooster,
          }),
          onTransfer,
          onActivate,
          onUseAbility,
          allyName: (id) =>
            party.members.find((member) => member.id === id)?.characterName ??
            id,
          pending: moving,
        }
      : null
  const sheetMember = party.members.find(({ id }) => id === sheetMemberId)
  const rewardPending = ({ id }: PartyMember) =>
    party.pendingRewards.some(({ memberId }) => memberId === id)
  const sheet =
    sheetMember &&
    (sheetMember.isHost ? (
      <Modal
        open
        title={sheetMember.characterName}
        onClose={onCloseSheet}
        size="wide"
      >
        <MemberAvatar
          member={sheetMember}
          className="hud-sheet__avatar"
          fallback={null}
        />
        <MemberState
          member={sheetMember}
          classes={classes}
          cards={cards}
          quests={quests}
          rewardPending={rewardPending(sheetMember)}
          prepare={hostPrepare}
        />
      </Modal>
    ) : (
      <HelperSheet
        key={sheetMember.id}
        member={sheetMember}
        classes={classes}
        cards={cards}
        rewardPending={rewardPending(sheetMember)}
        onClose={onCloseSheet}
      />
    ))
  const panelModal = host && hudPanel !== null && (
    <Modal
      open
      title={hudPanel === 'inventory' ? 'Inventário' : 'Pasta TCG'}
      onClose={onClosePanel}
      size="wide"
      // Com o foco na divisória, as setas já viram a pasta (REQ-310).
      initialFocus=".card-binder__dividers [aria-pressed='true']"
    >
      {hudPanel === 'inventory' ? (
        <MemberInventory member={host} cards={cards} prepare={hostPrepare} />
      ) : (
        <HostBinder member={host} cards={cards} prepare={hostPrepare} />
      )}
    </Modal>
  )
  /* REQ-359: uma ação sem resposta se retoma pelos botões da partida, então a
     tela sai da frente deles até lá. */
  const canShowScreen =
    host !== undefined &&
    !party.triggeredEffectChoice &&
    !party.effectChoice &&
    !party.randomEventEncounter &&
    !outcome &&
    !combatStage &&
    !unresolved
  const screen = !canShowScreen ? null : adjusting ? (
    <ZoneScreen
      title="Ajustar deck"
      gold={host.player.gold}
      busy={moving}
      onBack={() => setAdjusting(false)}
    >
      <AdjustDeck
        player={host.player}
        cards={cards}
        onSave={onSaveBuild}
        pending={moving}
        error={adjustError}
      />
    </ZoneScreen>
  ) : vaulting ? (
    <ZoneScreen
      title="Cofre"
      gold={host.player.gold}
      busy={moving}
      onBack={() => setVaulting(false)}
    >
      <div className="zone-screen--vault">
        <div>
          <VaultContents member={host} cards={cards} />
        </div>
        <UseVault
          player={host.player}
          cards={cards}
          onConfirm={onUseVault}
          pending={moving}
        />
      </div>
    </ZoneScreen>
  ) : marketing ? (
    <ZoneScreen
      title="Mercado"
      gold={host.player.gold}
      busy={moving}
      onBack={() => setMarketing(false)}
    >
      <MarketPanel
        player={host.player}
        cards={cards}
        onConfirm={onVisitMarket}
        pending={moving}
        failureText={(error, refused) =>
          marketFailureText(error, refused, cards)
        }
      />
    </ZoneScreen>
  ) : smithing !== null ? (
    <ZoneScreen
      title={smithing === 'blacksmith' ? 'Ferreiro' : 'Oficina do Artífice'}
      gold={host.player.gold}
      busy={moving}
      onBack={() => setSmithing(null)}
    >
      <BlacksmithPanel
        key={smithing}
        source={smithing}
        player={host.player}
        actionPoints={party.turn.actionPoints}
        cards={cards}
        onConfirm={(operations, onError) =>
          onBlacksmith(smithing, operations, onError)
        }
        pending={moving}
        failureText={(error, refusedCardId) =>
          blacksmithFailureText(error, refusedCardId, cards)
        }
      />
    </ZoneScreen>
  ) : null
  /* REQ-353: Recuperar e Vasculhar pedem a escolha num modal. */
  const [choosing, setChoosing] = useState<'recover' | 'scavenge' | null>(null)
  const choiceModal = host &&
    choosing !== null &&
    host.player.availableActions.includes(choosing) && (
      <ZoneChoice
        title={choosing === 'recover' ? 'Recuperar' : 'Vasculhar'}
        options={
          choosing === 'recover'
            ? recoverOptions.map(({ option, label, icon }) => ({
                id: option,
                label,
                description:
                  actionCatalog[option === 'none' ? 'recoverOnly' : option],
                icon,
              }))
            : host.player.scavengeTargets.map((cardId) => ({
                id: cardId,
                label: `Vasculhar ${nameOf(cards, cardId)}`,
                description: 'Usa esta ferramenta nesta zona.',
                icon: cards.get(cardId)?.imageUrl ?? undefined,
              }))
        }
        pending={moving}
        onChoose={(id) => {
          setChoosing(null)
          const recover = recoverOptions.find(({ option }) => option === id)
          if (choosing === 'scavenge') onScavenge(id)
          else if (recover) onRecover(recover.option)
        }}
        onClose={() => setChoosing(null)}
      />
    )
  /* REQ-210 e REQ-299: o evento e o seu desfecho ocupam o palco no lugar do mapa. */
  const phase =
    outcome?.resolution ?? party.randomEventEncounter?.phase ?? 'anticipation'
  const paidCopies = new Set(
    (outcome ?? party.randomEventEncounter)?.payments.flatMap(
      ({ handCards }) => handCards?.map(({ copyId }) => copyId) ?? [],
    ),
  )
  const event = (party.randomEventEncounter || outcome) && (
    <section className="event-overlay" aria-label="Evento em andamento">
      <EventPhases phase={phase} />
      <div className="event-overlay__center">
        {outcome ? (
          <RandomEventResult
            result={outcome}
            cards={cards}
            onLeave={onLeaveOutcome}
          />
        ) : (
          <RandomEventEncounter
            party={party}
            host={host}
            cards={cards}
            pending={moving}
            onAction={onEvent}
            error={eventError}
            picked={picked}
            onPick={pick}
            onPaymentLeave={setPaymentBoxes}
          />
        )}
      </div>
    </section>
  )
  const encounter = Boolean(combatStage || event)
  const payments =
    host &&
    party.randomEventEncounter &&
    host.id === party.turn.memberId &&
    host.player.availableActions.includes('payEventRequirement')
      ? handPayCommands({
          encounter: party.randomEventEncounter,
          player: host.player,
          picked,
          pending: moving,
          onPick: pick,
          onPay: onEvent,
        })
      : undefined
  return (
    <>
      <div className={encounter ? 'hud-body' : 'hud-body hud-body--map'}>
        <section className="hud-drawer" aria-label="Painéis provisórios">
          {/* REQ-146: a faixa da pasta fica reservada em toda fase, para os
              equipamentos não mudarem de lugar. */}
          <div className="hud-folder">
            {host && !encounter && (
              <button type="button" onClick={() => onOpenPanel('folder')}>
                {/* Arte pendente do autor: moldura neutra com o rótulo visível. */}
                <span className="hud-folder__icon" aria-hidden="true" />
                Pasta TCG
              </button>
            )}
          </div>
          {/* REQ-207 e REQ-304: os equipamentos ocupam a lateral em toda fase. */}
          {host && (
            <EquipmentViewer
              player={host.player}
              cards={cards}
              interactions={interactionsOf(host, cards, hostPrepare)}
            />
          )}
          {drawer}
        </section>
        <section className="hud-stage" aria-label="Palco">
          <div className="hud-decisions">{decisions}</div>
          {watch}
          {tradeEditor}
          {combatStage || event || (
            <PartyMap
              party={party}
              cards={cards}
              titleOf={(cardId) => nameOf(cards, cardId)}
              onMove={onMove}
              moving={moving}
              hereHasActions={host !== undefined && hasHereActions(party, host)}
              memberActions={memberActions}
              watchedId={
                host && party.turn.memberId !== host.id
                  ? party.turn.memberId
                  : undefined
              }
              onOpenSummary={onOpenSummary}
              hereActions={(close) => (
                <HereActions
                  party={party}
                  onStartEvent={() => onEvent({ type: 'startEvent' })}
                  onCompleteDimension={onCompleteDimension}
                  onSaveRespawnPoint={onSaveRespawnPoint}
                  onChoose={(kind) => {
                    close()
                    setChoosing(kind)
                  }}
                  onAdjust={() => {
                    close()
                    setAdjusting(true)
                  }}
                  onVault={() => {
                    close()
                    setVaulting(true)
                  }}
                  onMarket={() => {
                    close()
                    setMarketing(true)
                  }}
                  onBlacksmith={(source) => {
                    close()
                    setSmithing(source)
                  }}
                  adjusting={adjusting}
                  vaulting={vaulting}
                  marketing={marketing}
                  smithing={smithing}
                  pending={moving}
                />
              )}
            />
          )}
        </section>
        {host && (
          <div className="hud-right">
            <SideInventory
              player={host.player}
              cards={cards}
              interactions={interactionsOf(host, cards, hostPrepare)}
              onOpen={encounter ? undefined : () => onOpenPanel('inventory')}
            />
          </div>
        )}
      </div>
      {host && !combatStage && !party.combat && !outcome && (
        <TechniqueBar
          member={host}
          classes={classes}
          cards={cards}
          pending={moving || host.id !== party.turn.memberId}
          onUse={onUseTechnique}
        />
      )}
      <PaymentDissolve outcome={outcome} boxes={paymentBoxes} cards={cards} />
      {host && (
        <MemberHand
          paidCopies={paidCopies}
          payments={payments}
          boost={boost}
          order={handOrder}
          onOrder={onHandOrder}
          member={host}
          cards={cards}
          interactions={interactionsOf(host, cards, hostPrepare)}
        />
      )}
      {sheet}
      {panelModal}
      {screen}
      {choiceModal}
    </>
  )
}

/** Modificadores efetivos do host, em linha no cabeçalho (REQ-147, REQ-151, REQ-333). */
function ModifiersRail({ player }: { player: PartyMember['player'] }) {
  return (
    <aside className="hud-modifiers" aria-label="Modificadores do host">
      <ModifierList player={player} />
    </aside>
  )
}

/** Recursos do host no cabeçalho (REQ-142, REQ-333), com o valor sobre o ícone. */
function StatusStrip({ player }: { player: PartyMember['player'] }) {
  const items: { resource: ResourceId; value: string }[] = [
    { resource: 'gold', value: `${player.gold}` },
    { resource: 'health', value: `${player.health}/${player.maxHealth}` },
    { resource: 'peak', value: `${player.peak}` },
    { resource: 'vigor', value: `${player.vigor}` },
  ]
  return (
    <ul className="hud-status" aria-label="Status">
      {items.map(({ resource, value }) => (
        <li key={resource} className="hud-status__item">
          <ResourceIcon resource={resource} label={value} />
        </li>
      ))}
    </ul>
  )
}

const statusLabel: Record<PartyStatus, string> = {
  idle: 'Pausado',
  inSession: 'Em sessão',
  frozen: 'Congelado',
}

/** Erro → texto da área de status (D-01): `message` do §1.4 ou genérico. */
function errorText(error: Error): string {
  return error instanceof ApiError
    ? error.message
    : 'Servidor indisponível. Tente novamente.'
}

function isNotFound(error: Error | null): boolean {
  return error instanceof ApiError && error.code === 'PARTY_NOT_FOUND'
}

type CombatResult = NonNullable<Party['lastCombatResult']>

/** O membro lutou neste combate (REQ-305)? */
function foughtIn(result: CombatResult, memberId: string | undefined) {
  return (
    result.participants?.some((entry) => entry.memberId === memberId) ??
    result.memberId === memberId
  )
}

/** A carta que Vasculhar entregou nesta ação, por `lastScavenge` (REQ-51). */
function foundCard(
  action: PartyAction['type'],
  resolvingScavenge: boolean,
  host: PartyMember | undefined,
): string | undefined {
  const last = host?.player.lastScavenge
  const delivered =
    last?.delivery === 'inventory' || last?.delivery === 'mountInventory'
  return delivered &&
    (action === 'scavenge' || (action === 'resolveReward' && resolvingScavenge))
    ? last.cardId
    : undefined
}

type ExtraScavenge = NonNullable<
  NonNullable<PartyMember['player']['lastScavenge']>['extra']
>

/** Carta a mais do Vasculhar (REQ-372), com o destino recebido. */
function extraText({ cardId, delivery }: ExtraScavenge, cards: Cards): string {
  const end = {
    inventory: 'foi para o inventário',
    mountInventory: 'foi para o inventário extra',
    pending: 'aguarda uma escolha',
    left: 'ficou para trás',
    none: 'não veio',
    returned: 'voltou ao fundo do deck',
  }[delivery]
  return ` Carta extra: ${nameOf(cards, cardId)} ${end}.`
}

const noSteps: readonly WatchStep[] = []

/** Fim de combate recebido nesta sessão (REQ-305). */
type EndedCombat = { result: CombatResult }

type ActionCallbacks = {
  onSuccess?: (response: PartyActionResponse) => void
  onError?: (error: Error) => void
}

function readPendingAction(storageKey: string): PartyActionRequest | null {
  try {
    const value = sessionStorage.getItem(storageKey)
    if (value !== null) return JSON.parse(value) as PartyActionRequest
  } catch {
    // A ação continua recuperável na tela se o navegador bloquear o storage.
  }
  return null
}

function storePendingAction(
  storageKey: string,
  request: PartyActionRequest | null,
): void {
  try {
    if (request === null) sessionStorage.removeItem(storageKey)
    else sessionStorage.setItem(storageKey, JSON.stringify(request))
  } catch {
    // O armazenamento local não deve impedir o envio.
  }
}

function actionWasRefused(error: Error): boolean {
  if (error instanceof ActionNotAllowedError) return true
  return (
    error instanceof ApiError &&
    error.status !== undefined &&
    error.status >= 400 &&
    error.status < 500 &&
    ![408, 425, 429].includes(error.status)
  )
}

function deliveryText(
  delivery: NonNullable<PartyMember['player']['lastRewardDelivery']>,
  cards: Cards,
): string {
  const { cardId, disposition, space } = delivery
  const end =
    disposition === 'kept' && space !== null
      ? `foi para ${receiveSpaceText[space]}.`
      : {
          kept: 'foi mantido.',
          returnedToDeck: 'voltou ao deck de recompensas.',
          removed: 'saiu da reserva.',
          sentToLimbo: 'foi enviado ao limbo.',
        }[disposition]
  return `${nameOf(cards, cardId)} ${end}`
}

/** Aviso da Técnica de classe usada (REQ-362), com o nome recebido. */
function techniqueUsedText(
  { classTechniques }: PartyMember['player'],
  { playerClass }: TechniqueChoice,
): string {
  const name = classTechniques.find(
    (technique) => technique.playerClass === playerClass,
  )?.name
  return `${name ?? 'Técnica de classe'} usada.`
}

/** Imagem do autor que combina com a ação (REQ-348); sem uma, o símbolo do nível. */
function toastIcon(type: PartyAction['type'] | undefined): string | undefined {
  switch (type) {
    case 'recover':
      return resourceCatalog.health.icon
    case 'visitMarket':
    case 'negotiate':
    case 'respondToTrade':
      return resourceCatalog.gold.icon
    case 'adjustDeck':
      return resourceCatalog.attributeDeck.icon
    case 'move':
    case 'endTurn':
      return resourceCatalog.actionPoints.icon
    default:
      return undefined
  }
}

/** Tela do grupo em sessão (REQ-16): Continuar ao abrir, "Encerrar sessão". */
export function PartySession() {
  const { partyId = '' } = useParams()
  return <PartySessionView key={partyId} partyId={partyId} />
}

function PartySessionView({ partyId }: { partyId: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  /** Volta a `/` com a consulta de antes do "Continuar" (REQ-283). */
  function goHome(message: string): void {
    const back = homeReturnTo(location.state, message)
    navigate(back.to, { state: back.state })
  }
  const [sheetMemberId, setSheetMemberId] = useState<string | null>(null)
  const [hudModal, setHudModal] = useState<
    'menu' | 'objectives' | 'summary' | null
  >(null)
  const objectivesButton = useRef<HTMLButtonElement>(null)
  const [hudPanel, setHudPanel] = useState<HudPanel | null>(null)
  const storageScope = `${import.meta.env.VITE_API_URL ?? ''}:${partyId}`
  const storageKey = `party-action:${storageScope}`
  const openingKey = `party-session:${storageScope}`
  const opening = useRef<string | null>(null)
  const checkOpening = useRef(false)
  const checkAction = useRef(false)
  const latestParty = useRef<Party | undefined>(undefined)
  const discardedAction = useRef<PartyActionResponse | undefined>(undefined)

  async function newerParty(receipt: Party, verify: boolean) {
    if (receipt.revision === undefined) return undefined
    let current = latestParty.current
    if (verify || receipt.revision === 0) {
      let fetched: Party
      try {
        fetched = await getParty(partyId)
      } catch (cause) {
        throw new Error('Não foi possível confirmar o estado atual do grupo.', {
          cause,
        })
      }
      current = latestParty.current
      if ((fetched.revision ?? -1) >= (current?.revision ?? -1))
        current = fetched
    }
    if (current && (current.revision ?? -1) > receipt.revision) {
      latestParty.current = current
      return current
    }
    latestParty.current = receipt
  }

  const start = useStartSession(partyId, async (receipt) => {
    const current = await newerParty(receipt, checkOpening.current)
    return current ? { ...current, domainEvents: [] } : receipt
  })
  const end = useEndSession(partyId)
  const action = usePartyAction(partyId, async (receipt) => {
    const current = await newerParty(receipt, checkAction.current)
    if (!current) return receipt
    const snapshot = { ...current, domainEvents: [], combatUpdates: [] }
    discardedAction.current = snapshot
    return snapshot
  })
  const { mutate: startSession } = start
  const frozenSession =
    start.error instanceof ApiError && start.error.code === 'PARTY_FROZEN'
  const reloadChoice =
    !start.data?.members.some((member) => member.kind === 'aiHelper') &&
    (start.data?.combat != null ||
      start.data?.triggeredEffectChoice != null ||
      start.data?.lastCombatResult != null ||
      start.data?.randomEventEncounter != null ||
      (start.data?.pendingRewards.length ?? 0) > 0)
  const restoredParty = useParty(
    start.isSuccess || frozenSession ? partyId : null,
    reloadChoice || frozenSession,
  )

  const openSession = useCallback(
    (recoveringAction: boolean, onSuccess?: (party: Party) => void) => {
      let saved = opening.current
      try {
        saved ??= sessionStorage.getItem(openingKey)
      } catch {
        // A chave em memória permite retomar enquanto a tela estiver aberta.
      }
      checkOpening.current = saved !== null || recoveringAction
      const key = saved ?? crypto.randomUUID()
      opening.current = key
      try {
        sessionStorage.setItem(openingKey, key)
      } catch {
        // O armazenamento local não deve impedir a abertura.
      }
      function clearOpening() {
        opening.current = null
        try {
          if (sessionStorage.getItem(openingKey) === key)
            sessionStorage.removeItem(openingKey)
        } catch {
          // A abertura já foi resolvida.
        }
      }
      startSession(key, {
        onSuccess: (party) => {
          clearOpening()
          onSuccess?.(party)
        },
        onError: (error) => {
          if (actionWasRefused(error)) clearOpening()
        },
      })
    },
    [openingKey, startSession],
  )
  const openedOnMount = useRef(false)
  useEffect(() => {
    if (openedOnMount.current) return
    openedOnMount.current = true
    openSession(readPendingAction(storageKey) !== null)
  }, [openSession, storageKey])

  function endSession(): void {
    end.mutate(undefined, {
      onSuccess: () => goHome('Sessão encerrada.'),
    })
  }

  // O `200` da ação já traz o `Party` gravado (D-55 item 4); erro não muda a tela:
  // um novo pedido zera `action.data`, então o último `Party` devolvido fica
  // guardado (sem ele, uma recusa depois de um sucesso voltaria ao da abertura).
  const [confirmed, setConfirmed] = useState<{
    party: Party
    response?: PartyActionResponse
    combatNames?: ReadonlyMap<string, string>
  }>()
  const initialParty = reloadChoice
    ? restoredParty.isFetchedAfterMount
      ? restoredParty.data
      : undefined
    : start.data
  const party = confirmed?.party ?? initialParty
  const completionParty =
    party ??
    (frozenSession && restoredParty.data?.status === 'frozen'
      ? restoredParty.data
      : undefined)
  const hasHelpers = party?.members.some((member) => member.kind === 'aiHelper')
  const host = party?.members.find((m) => m.isHost)
  /* REQ-299: só o desfecho de um encontro visto nesta sessão é apresentado;
     o registro que já veio gravado na partida não reabre. */
  const [seenEncounterId, setSeenEncounterId] = useState<string>()
  const encounterId = party?.randomEventEncounter?.id
  if (encounterId && encounterId !== seenEncounterId)
    setSeenEncounterId(encounterId)
  const lastEvent = host?.player.lastRandomEvent
  const outcome =
    !encounterId && lastEvent && lastEvent.encounterId === seenEncounterId
      ? lastEvent
      : null
  /* REQ-305: idem para o combate; as transições do fim ficam guardadas porque
     uma ação seguinte (ex.: escolher a recompensa) troca a resposta. */
  const [seenCombatId, setSeenCombatId] = useState<string>()
  const [leftCombatId, setLeftCombatId] = useState<string>()
  const [endedCombat, setEndedCombat] = useState<EndedCombat>()
  const activeCombatId = party?.combat?.id
  if (activeCombatId && activeCombatId !== seenCombatId) {
    setSeenCombatId(activeCombatId)
    setEndedCombat(undefined)
  }
  const combatResult = party?.lastCombatResult
  const endedCombatId = endedCombat?.result.combatId
  /* O registro da partida segue atualizado (ex.: cartas recebidas), mas o
     combate de um ajudante no mesmo lote pode tê-lo substituído. */
  const lastSeenResult =
    combatResult &&
    foughtIn(combatResult, host?.id) &&
    [seenCombatId, endedCombatId].includes(combatResult.combatId)
      ? combatResult
      : endedCombat?.result
  const combatOutcome =
    lastSeenResult &&
    !activeCombatId &&
    !encounterId &&
    lastSeenResult.combatId !== leftCombatId
      ? lastSeenResult
      : null
  const pendingTrade = party?.pendingTrade
  /* T-406: a fuga do próprio jogador recebida agora; a recarga não a repete. */
  const [seenEscape, setSeenEscape] = useState<string>()
  const escapedCombat = action.data?.combatUpdates?.some(
    (update) =>
      update.type === 'combatEscapeAttempted' &&
      update.succeeded &&
      update.actorId === host?.id,
  )
  const escapeKey =
    outcome?.cause === 'escapeSucceeded'
      ? outcome.encounterId
      : escapedCombat
        ? `combat:${action.submittedAt}`
        : undefined
  const ownedTrade =
    pendingTrade?.inviteeMemberId === host?.id &&
    pendingTrade?.availableActions.includes('respondToTrade')
      ? pendingTrade
      : undefined
  const combatDecision = party?.pendingCombatDecision
  const ownedDecision =
    combatDecision?.memberId === host?.id ? combatDecision : undefined
  const waitingForHuman =
    hasHelpers &&
    party?.status === 'inSession' &&
    party.turn.memberId !== host?.id &&
    !combatDecision &&
    !pendingTrade
  const [pendingRequest, setPendingRequest] = useState(() =>
    readPendingAction(storageKey),
  )
  const inFlight = useRef(false)
  const callbacks = useRef<ActionCallbacks | undefined>(undefined)
  const unresolvedAction = hasHelpers && pendingRequest !== null
  const advancePending =
    action.error instanceof ApiError &&
    action.error.code === 'ACTION_ADVANCE_PENDING'
  const busy = start.isPending || end.isPending || action.isPending
  const presentationSource = action.data ?? confirmed?.response ?? start.data
  const [consumedEvents, setConsumedEvents] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  /* REQ-341: o combate do host passa na arena, antes das vezes dos ajudantes,
     e não se repete em texto. */
  const [playback, setPlayback] = useState<CombatPlayback | null>(null)
  /* Combate que começou e acabou na mesma resposta: espera a carta carregar. */
  const [queued, setQueued] = useState<
    Omit<Parameters<typeof combatPlayback>[0], 'cards'> & { cardId: string }
  >()
  /* O cabeçalho não adianta o que a arena ainda vai mostrar. */
  const [hostBefore, setHostBefore] = useState<PartyMember>()
  const finishPlayback = useCallback(() => setPlayback(null), [])
  const playing = playback !== null || queued !== undefined
  const [played, setPlayed] = useState<{
    response: PartyActionResponse
    combatId: string
  } | null>(null)
  const playedCombatId =
    played && played.response === presentationSource ? played.combatId : null
  const batch = presentationSource?.domainEvents
  const events = useMemo(
    () =>
      batch?.filter(
        (event) =>
          !consumedEvents.has(event.id) &&
          !(
            event.type === 'combatUpdated' &&
            event.payload.update.combatId === playedCombatId
          ),
      ),
    [batch, consumedEvents, playedCombatId],
  )
  const steps = watchSteps(events ?? [], host?.id)
  /* T-404: o que não tem nada para ver não segura a tela. */
  const presenting = steps.length > 0
  /* T-404: o que os outros fizeram, em avisos que continuam depois do fim. */
  const [watchLog, setWatchLog] = useState<WatchLog>()
  function finishPresentation(shown: number) {
    const notices = steps.map(({ notice }) => notice)
    setWatchLog({
      shown: notices.slice(0, shown).filter((notice) => notice !== undefined),
      skipped: notices.slice(shown).filter((notice) => notice !== undefined),
    })
    setConsumedEvents(
      (previous) =>
        new Set([...previous, ...(events?.map(({ id }) => id) ?? [])]),
    )
  }
  const watch = useTurnWatch(playing ? noSteps : steps, finishPresentation)
  const [partyBefore, setPartyBefore] = useState<{
    party: Party | undefined
    response: PartyActionResponse
  }>()
  const combatUpdates = confirmed?.response?.combatUpdates?.filter(
    ({ combatId }) => combatId === combatDecision?.combatId,
  )
  const [tradeWith, setTradeWith] = useState<string | null>(null)
  const [tradeRefresh, setTradeRefresh] = useState<
    'loading' | 'failed' | 'updated'
  >()
  const [tradeDraftVersion, setTradeDraftVersion] = useState(0)
  const tradeOptions =
    party &&
    host?.player.availableActions.includes('negotiate') &&
    !party.combat &&
    !party.pendingTrade &&
    party.turn.memberId === host?.id &&
    party.tradeOptions?.initiator.memberId === host?.id &&
    party.tradeOptions?.targets.length &&
    party.revision !== undefined
      ? party.tradeOptions
      : null

  /* Ação sem resposta: os modais saem da frente de "Reenviar ação" e
     "Retomar sessão" (REQ-124). */
  const stalled = Boolean(unresolvedAction) && !busy
  const sessionBlocked =
    presenting ||
    playing ||
    tradeRefresh === 'loading' ||
    busy ||
    unresolvedAction ||
    advancePending ||
    (party !== undefined && party.status !== 'inSession')

  const actionsBlocked =
    sessionBlocked || waitingForHuman || !!combatDecision || !!pendingTrade
  const combatTurn = party?.combat?.turn
  const canPlayCombatTurn =
    ownedDecision?.type === 'turn' &&
    ownedDecision.combatId === party?.combat?.id &&
    ownedDecision.turnId === combatTurn?.id &&
    combatTurn?.actorId === host?.id

  function sendPending(request: PartyActionRequest, retry = true): void {
    if (inFlight.current) return
    inFlight.current = true
    checkAction.current = retry
    action.mutate(request, {
      onSuccess: (response) => {
        inFlight.current = false
        setPendingRequest(null)
        storePendingAction(storageKey, null)
        if (response === discardedAction.current) {
          discardedAction.current = undefined
          action.reset()
          setConfirmed({ party: response })
        } else {
          callbacks.current?.onSuccess?.(response)
        }
        callbacks.current = undefined
      },
      onError: (error) => {
        inFlight.current = false
        if (actionWasRefused(error)) {
          setPendingRequest(null)
          storePendingAction(storageKey, null)
          callbacks.current?.onError?.(error)
          callbacks.current = undefined
        }
      },
    })
  }

  function sendAction(
    intent: PartyAction,
    handlers?: ActionCallbacks,
    decisionAllowed = false,
  ): void {
    if (
      sessionBlocked ||
      (!decisionAllowed && actionsBlocked) ||
      inFlight.current
    )
      return
    if (intent.type !== 'negotiate') setTradeRefresh(undefined)
    if (!hasHelpers) {
      action.mutate(intent, handlers)
      return
    }
    const request = structuredClone({
      ...intent,
      idempotencyKey: crypto.randomUUID(),
    })
    callbacks.current = handlers
    setPendingRequest(request)
    storePendingAction(storageKey, request)
    sendPending(request, false)
  }

  async function refreshTrade(): Promise<void> {
    setTradeRefresh('loading')
    try {
      const fetched = await getParty(partyId)
      const current = latestParty.current
      const snapshot =
        current && (current.revision ?? -1) > (fetched.revision ?? -1)
          ? current
          : fetched
      latestParty.current = snapshot
      setConfirmed({ party: snapshot })
      if (
        !snapshot.tradeOptions?.targets.length ||
        !snapshot.members
          .find((member) => member.isHost)
          ?.player.availableActions.includes('negotiate')
      )
        setTradeWith(null)
      setTradeDraftVersion((version) => version + 1)
      action.reset()
      setTradeRefresh('updated')
    } catch {
      setTradeRefresh('failed')
    }
  }

  function confirmTrade(intent: NegotiateAction): void {
    setTradeRefresh(undefined)
    sendAction(intent, {
      onSuccess: () => setTradeWith(null),
      onError: (error) => {
        if (
          error instanceof ActionNotAllowedError &&
          error.reason === 'staleTradeRevision'
        ) {
          void refreshTrade()
        }
      },
    })
  }

  function resumeAdvance(): void {
    openSession(
      unresolvedAction || advancePending || waitingForHuman === true,
      (party) => {
        action.reset()
        setConfirmed({ party })
      },
    )
  }

  const completion = completionParty?.lastDimensionCompletion
  const [dismissedCompletion, setDismissedCompletion] = useState<string>()
  const [viewedBossCompletion, setViewedBossCompletion] = useState<string>()
  const completionPending =
    completion && completion.completedAt !== dismissedCompletion
      ? completion
      : undefined
  const bossReportPending =
    completionPending?.finalBossDefeated &&
    combatOutcome?.finalBoss &&
    combatOutcome.resolution === 'victory' &&
    combatOutcome.cardId === completionPending.completedDimensionCardId &&
    completionPending.completedAt !== viewedBossCompletion
      ? completionPending
      : undefined
  /* REQ-318: os avisos saem depois de cada abertura aceita e param com o painel
     de conclusão aberto. Uma reabertura que falha mantém a anterior. */
  const [acceptedOpening, setAcceptedOpening] = useState<number>()
  if (start.isSuccess && start.submittedAt !== acceptedOpening)
    setAcceptedOpening(start.submittedAt)
  usePlayTime(
    partyId,
    start.isPending ? null : (acceptedOpening ?? null),
    party?.status === 'inSession' && !(completionPending && !bossReportPending),
  )
  /* REQ-320: a vez já em andamento ao abrir não se anuncia, menos num grupo
     recém-criado ou depois das vezes dos ajudantes. A dos ajudantes aparece na
     apresentação; a nova, com o painel de conclusão fechado. */
  const [newParty] = useState(
    () => (location.state as { newParty?: unknown } | null)?.newParty === true,
  )
  useEffect(() => {
    // Recarregar a tela não repete o overlay do grupo recém-criado.
    if ((location.state as { newParty?: unknown } | null)?.newParty)
      navigate(location.pathname, { replace: true })
  }, [location, navigate])
  const turnKey =
    party &&
    JSON.stringify([
      party.dimension.dimensionCardId,
      party.turn.round,
      party.turn.memberId,
    ])
  const [seenTurn, setSeenTurn] = useState<string>()
  const [startedTurn, setStartedTurn] = useState<{
    key: string
    member: PartyMember
    round: number
  }>()
  const finishTurnOverlay = useCallback(() => setStartedTurn(undefined), [])
  if (party && turnKey && seenTurn === undefined) {
    setSeenTurn(newParty || presenting ? '' : turnKey)
  } else if (presenting || playing) {
    if (startedTurn) setStartedTurn(undefined)
  } else if (party && turnKey && !completionPending && turnKey !== seenTurn) {
    setSeenTurn(turnKey)
    const member = party.members.find(({ id }) => id === party.turn.memberId)
    setStartedTurn(
      member &&
        member.kind !== 'aiHelper' &&
        party.members.length > 1 &&
        party.status === 'inSession'
        ? { key: turnKey, member, round: party.turn.round }
        : undefined,
    )
  }
  const combatNames = combatantNames(party?.combat, party?.members ?? [])
  const stagedCombatId = playback?.combatId ?? party?.combat?.id
  const stagedCombat =
    party?.combat && party.combat.id === stagedCombatId ? party.combat : null
  const boost = useBoostChoice(playing ? null : stagedCombat)
  // Aqui, e não na mão: a mesa remonta entre fases e a ordem continua (REQ-325).
  const [handOrder, setHandOrder] = useState<{
    partyId: string
    order: string[]
  }>()
  const classes = useClasses()
  const cards = useCatalogCards(
    completionParty === undefined
      ? []
      : [
          ...cardIdsOf(completionParty),
          ...(endedCombat ? [endedCombat.result.cardId] : []),
        ],
  )
  if (action.data !== undefined && action.data !== confirmed?.response) {
    setConfirmed({ party: action.data, response: action.data, combatNames })
    // REQ-341: `party` ainda é o estado anterior, de onde a apresentação parte.
    const source = {
      previous: party,
      response: action.data,
      hostId: host?.id,
    }
    const next = combatPlayback({ ...source, cards: cards.cards })
    setPlayback(next)
    setHostBefore(host)
    setPartyBefore({ party, response: action.data })
    setWatchLog(undefined)
    setPlayed(next && { response: action.data, combatId: next.combatId })
    const ended = action.data.combatUpdates?.find(
      (update) =>
        update.type === 'combatEnded' && foughtIn(update.result, host?.id),
    )
    if (ended?.type === 'combatEnded') {
      const { cardId } = ended.result
      setEndedCombat({ result: ended.result })
      if (!next && !cards.cards.has(cardId)) setQueued({ ...source, cardId })
    }
  }
  if (queued && (cards.cards.has(queued.cardId) || !cards.isPending)) {
    const next = combatPlayback({ ...queued, cards: cards.cards })
    setQueued(undefined)
    setPlayback(next)
    setPlayed(next && { response: queued.response, combatId: next.combatId })
  }
  const reward =
    ownedDecision?.type === 'reward'
      ? party?.pendingRewards.find(({ id }) => id === ownedDecision.rewardId)
      : party?.pendingRewards[0]
  const canResolveCombatReward =
    ownedDecision?.type === 'reward' && ownedDecision.rewardId === reward?.id
  const deadline =
    hasHelpers &&
    party?.members.filter(({ kind }) => kind === 'human').length === 1
      ? null
      : reward?.decisionDeadlineAt
  const { refetch } = restoredParty
  const [expiredDeadline, setExpiredDeadline] = useState<string>()
  const deadlineKey = deadline
    ? JSON.stringify([reward?.id, deadline])
    : undefined
  const awaitingReward =
    deadlineKey !== undefined && expiredDeadline === deadlineKey
  const [rewardRefreshError, setRewardRefreshError] = useState<Error | null>(
    null,
  )
  const [resolvingScavenge, setResolvingScavenge] = useState(false)
  const [seenFound, setSeenFound] = useState<number>()
  const leaveFound = useCallback(
    () => setSeenFound(action.submittedAt),
    [action.submittedAt],
  )

  useEffect(() => {
    if (!deadline || action.isPending || end.isPending || awaitingReward) return
    const timer = window.setTimeout(
      () => {
        setExpiredDeadline(deadlineKey)
        void refetch().then(({ data, error }) => {
          setRewardRefreshError(error)
          if (!error && data)
            setConfirmed((current) => ({ ...current, party: data }))
        })
      },
      Math.max(0, Date.parse(deadline) - window.Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [
    deadline,
    deadlineKey,
    action.isPending,
    end.isPending,
    awaitingReward,
    refetch,
  ])

  const delivery = host?.player.lastRewardDelivery
  const toastMemory = useToastMemory()
  const [seenBooster, setSeenBooster] = useState<string>()
  /* REQ-348: só uma entrega nova vira aviso; ela pode vir de uma ação ou do
     prazo da escolha (REQ-59), que chega na consulta seguinte. */
  const deliveryKey = party && JSON.stringify(delivery ?? null)
  const [seenDelivery, setSeenDelivery] = useState<{
    key: string
    submittedAt?: number
  }>()
  if (deliveryKey !== undefined && deliveryKey !== seenDelivery?.key)
    setSeenDelivery({
      key: deliveryKey,
      submittedAt: seenDelivery && action.submittedAt,
    })
  const [adjusting, setAdjusting] = useState(false)
  // Carta do último Preparar: {nome} das mensagens do REQ-45 (no "Guardar", a
  // carta sai do slot, então o nome vem do clique, não do `Party` devolvido).
  const [preparedCardId, setPreparedCardId] = useState('')
  const preparedName = nameOf(cards.cards, preparedCardId)
  // Erros do "Ajustar deck" aparecem na seção, não na área de status (REQ-42).
  const adjustFailed = action.isError && action.variables.type === 'adjustDeck'
  const [vaulting, setVaulting] = useState(false)
  // Erros do "Usar cofre" também ficam na seção (REQ-52).
  const vaultFailed = action.isError && action.variables.type === 'useVault'
  const [marketing, setMarketing] = useState(false)
  // Erros do Ir ao Mercado também ficam na seção (REQ-74).
  const marketFailed = action.isError && action.variables.type === 'visitMarket'
  const [smithing, setSmithing] = useState<BlacksmithSource | null>(null)
  const smithAction =
    action.variables?.type === 'visitBlacksmith' ||
    action.variables?.type === 'artificerWorkshop'
  // Erros do ferreiro ficam na seção, menos a recusa sem `operationIndex` (REQ-81).
  const smithFailed =
    action.isError && smithAction && !isBlacksmithStatusRefusal(action.error)
  const eventAction =
    action.variables &&
    randomEventActionTypes.some((type) => type === action.variables.type)

  const combatAction =
    action.variables?.type === 'useClassTechnique' ||
    combatActionTypes.some((type) => type === action.variables?.type)
  const rewardAction = action.variables?.type === 'resolveReward'

  const tradeResult = action.data?.tradeResult
  const tradeRecipient = party?.members.find(
    ({ id }) => id === tradeResult?.inviteeMemberId,
  )
  let status = ''
  let tradeOutcome: 'accepted' | 'declined' | undefined
  if (hasHelpers && start.isPending)
    status = 'Retomando o avanço dos ajudantes…'
  else if (action.isPending && action.variables.type === 'combatAttack')
    status = ''
  else if (hasHelpers && action.isPending)
    status = 'Processando a ação e o avanço dos ajudantes…'
  else if (action.isPending && combatAction)
    status = 'Confirmando ação de combate…'
  else if (action.isPending && rewardAction)
    status = 'Confirmando escolha de recompensa…'
  else if (action.isPending && eventAction)
    status = 'Confirmando ação do encontro…'
  else if (hasHelpers && start.isError) status = errorText(start.error)
  else if (unresolvedAction && action.isError) status = errorText(action.error)
  else if (unresolvedAction) status = 'Aguardando a confirmação da ação.'
  else if (end.isError) status = errorText(end.error)
  else if (tradeRefresh === 'loading')
    status = 'Atualizando as opções de negociação…'
  else if (tradeRefresh === 'failed')
    status = 'Não foi possível atualizar as opções de negociação.'
  else if (tradeRefresh === 'updated')
    status = 'Confira as opções atualizadas antes de confirmar uma nova oferta.'
  else if (
    (action.variables?.type === 'negotiate' ||
      action.variables?.type === 'respondToTrade') &&
    action.error instanceof ActionNotAllowedError &&
    action.error.reason === 'tradeOfferUnavailable' &&
    action.error.cause &&
    action.error.memberId
  ) {
    const { memberId, cause } = action.error
    const member = party?.members.find(({ id }) => id === memberId)
    const causes = {
      assetUnavailable: 'o bem oferecido não está disponível',
      inventoryFull: 'falta espaço no inventário',
      tcgFolderFull: 'falta espaço na pasta de TCG',
      purseFull: 'a bolsa não comporta o ouro',
    }
    status = `${member?.characterName ?? memberId}: ${causes[cause]}.`
  } else if (
    tradeResult?.outcome === 'accepted' ||
    tradeResult?.outcome === 'declined'
  ) {
    const result =
      tradeResult.outcome === 'accepted' ? 'Oferta aceita' : 'Oferta recusada'
    const initiator = party?.members.find(
      ({ id }) => id === tradeResult.initiatorMemberId,
    )
    const offer =
      action.variables?.type === 'respondToTrade'
        ? `Oferta de ${initiator?.characterName ?? tradeResult.initiatorMemberId} ${tradeResult.outcome === 'accepted' ? 'aceita' : 'recusada'}`
        : result
    tradeOutcome = tradeResult.outcome
    status = `${offer} por ${tradeRecipient?.characterName ?? tradeResult.inviteeMemberId}.`
  } else if (
    action.isError &&
    !adjustFailed &&
    !vaultFailed &&
    !marketFailed &&
    !smithFailed
  ) {
    if (action.variables.type === 'prepare') {
      status =
        action.error instanceof ActionNotAllowedError &&
        action.error.reason === 'noMount'
          ? `${action.error.message} Você não tem montaria.` // REQ-89
          : ['activate', 'useAbility', 'useClassTechnique'].includes(
                action.variables.operation,
              )
            ? action.error instanceof ActionNotAllowedError &&
              action.error.reason === 'attributeNotInDiscard'
              ? refusalText(action.error, preparedName) // REQ-54
              : errorText(action.error)
            : action.variables.operation === 'transferMount'
              ? transferRefusalText(
                  action.error,
                  action.variables.direction,
                  preparedName,
                )
              : action.variables.operation === 'openBooster' &&
                  action.error instanceof ActionNotAllowedError &&
                  action.error.reason === 'tcgFolderFull'
                ? `${action.error.message} A pasta de TCG precisa de espaço para todas as cartas do booster.`
                : refusalText(action.error, preparedName)
    } else if (
      action.variables.type === 'scavenge' &&
      action.error instanceof ActionNotAllowedError &&
      action.error.reason === 'inventoryFull'
    ) {
      // Texto próprio do Vasculhar (REQ-51); o do `reasonText` é o do Preparar.
      status = `${action.error.message} Não há espaço no inventário.`
    } else if (
      action.variables.type === 'move' &&
      action.error instanceof ActionNotAllowedError &&
      action.error.reason === 'noMount'
    ) {
      // REQ-86: os demais motivos do Movimentar mostram só a `message`.
      status = `${action.error.message} Você não tem montaria.`
    } else if (action.variables.type === 'combatAttack')
      status = attackRefusalText(action.error) ?? errorText(action.error)
    else status = errorText(action.error)
  } else if (
    action.isPending &&
    action.variables.type === 'completeDimension'
  ) {
    status = 'Concluindo a dimensão…'
  } else if (action.isSuccess && party !== undefined && host !== undefined) {
    if (
      action.variables.type === 'visitBlacksmith' ||
      action.variables.type === 'artificerWorkshop'
    ) {
      const n = action.variables.operations.length
      const label =
        action.variables.type === 'visitBlacksmith'
          ? 'Ferreiro'
          : 'Oficina do Artífice'
      const spent = host.player.lastBlacksmithVisit?.actionPointsSpent
      status = `${label}: ${n} ${n === 1 ? 'operação' : 'operações'}${
        spent === undefined
          ? ''
          : `, ${spent} ${spent === 1 ? 'ponto de ação gasto' : 'pontos de ação gastos'}`
      }.`
    } else if (action.variables.type === 'useClassTechnique') {
      status = techniqueUsedText(host.player, action.variables)
    } else if (action.variables.type === 'visitMarket') {
      const n = action.variables.operations.length
      status = `Mercado: ${n} ${n === 1 ? 'operação feita' : 'operações feitas'}.`
    } else if (action.variables.type === 'useVault') {
      const n = action.variables.operations.length
      status = `Cofre: ${n} ${n === 1 ? 'operação feita' : 'operações feitas'}.`
    } else if (
      action.variables.type === 'scavenge' ||
      (action.variables.type === 'resolveReward' && resolvingScavenge)
    ) {
      // O resultado vem de `lastScavenge`, nunca do inventário (D-59 item 2).
      const last = host.player.lastScavenge
      if (last !== null) {
        const name = nameOf(cards.cards, last.cardId)
        status = {
          inventory: `Você achou ${name}.`,
          mountInventory: `Você achou ${name}; foi para o inventário extra.`,
          pending: `${name} aguarda uma escolha.`,
          left: `Você deixou ${name}.`,
          none: `${name} não estava no deck de recompensas.`,
        }[last.delivery]
        if (last.extra) status += extraText(last.extra, cards.cards)
      }
    } else if (action.variables.type === 'prepare') {
      status =
        action.variables.operation === 'equip'
          ? `Equipou ${preparedName}.`
          : action.variables.operation === 'unequip'
            ? `Guardou ${preparedName}.`
            : action.variables.operation === 'openBooster'
              ? `Abriu ${preparedName}.`
              : action.variables.operation === 'transferMount'
                ? action.variables.direction === 'toMount'
                  ? `Levou ${action.variables.quantity}× ${preparedName} para a montaria.`
                  : `Trouxe ${action.variables.quantity}× ${preparedName} da montaria.`
                : action.variables.operation === 'useAbility'
                  ? 'Habilidade usada.'
                  : action.variables.operation === 'useClassTechnique'
                    ? techniqueUsedText(host.player, action.variables)
                    : 'Efeito ativado.'
    } else if (action.variables.type === 'adjustDeck') {
      status = `Build salva: ${host.player.buildSize} cartas.`
    } else if (action.variables.type === 'endTurn') {
      const current = party.members.find((m) => m.id === party.turn.memberId)
      status = `Rodada ${party.turn.round}: vez de ${current?.characterName ?? '…'}.`
    } else if (action.variables.type === 'recover') {
      const { health, maxHealth, vigor } = host.player
      status = `Recuperou: vida ${health}/${maxHealth}, Vigor ${vigor}.`
    } else if (action.variables.type === 'resolveEffectChoice') {
      status =
        action.variables.decision === 'decline'
          ? 'Escolha recusada.'
          : 'Escolha confirmada.'
    } else if (
      ['inspectDeck', 'rollTwice', 'transmute'].includes(action.variables.type)
    ) {
      // A janela de escolha já é o resultado (REQ-372).
      status = ''
    } else if (action.variables.type === 'saveRespawnPoint') {
      status = `Ponto de respawn salvo em ${nameOf(cards.cards, host.player.respawnZoneId)}.`
    } else if (
      !eventAction &&
      !combatAction &&
      action.variables.type !== 'completeDimension'
    ) {
      status = `Você está em ${nameOf(cards.cards, host.player.zoneId)}.`
    }
  } else if (start.isError) status = errorText(start.error)
  else if (reloadChoice && restoredParty.isError && party === undefined)
    status = errorText(restoredParty.error)
  else if (reloadChoice && party === undefined) status = 'Carregando a escolha…'
  else if (!start.isSuccess) status = 'Abrindo o grupo…'
  else if (classes.isError) status = errorText(classes.error)
  else if (cards.error !== null) status = errorText(cards.error)
  else if (classes.isPending || cards.isPending) {
    status = 'Carregando a partida…'
  }

  /* REQ-348: o resultado da ação atual num aviso; uma ação nova o troca, então
     nada de antes continua na tela. */
  const inProgress =
    busy || unresolvedAction || tradeRefresh === 'loading' || !start.isSuccess
  const failed =
    action.isError ||
    end.isError ||
    start.isError ||
    cards.error !== null ||
    classes.isError ||
    tradeRefresh === 'failed'
  const actionKey = [
    action.submittedAt,
    action.status,
    start.submittedAt,
    end.submittedAt,
    end.status,
    tradeRefresh,
    tradeDraftVersion,
  ].join(':')
  const toastNames = [
    ...(party?.members.map(({ characterName }) => characterName) ?? []),
    ...[...cards.cards.keys()].map((id) => nameOf(cards.cards, id)),
  ]
  const mainToast: ToastItem | null =
    // T-404: o estado final não adianta o que ainda se assiste.
    status === '' ||
    (watch && !failed && !tradeOutcome) ||
    (action.isSuccess &&
      foundCard(action.variables.type, resolvingScavenge, host))
      ? null
      : {
          // A mesma ação com o mesmo texto é o mesmo aviso, mesmo que o
          // estado em volta mude (T-389).
          key: JSON.stringify([
            action.submittedAt,
            start.submittedAt,
            end.submittedAt,
            failed,
            status,
          ]),
          level:
            !busy && (failed || tradeOutcome === 'declined')
              ? 'attention'
              : 'normal',
          text: <HighlightedText text={status} names={toastNames} />,
          tradeOutcome: busy ? undefined : tradeOutcome,
          icon: failed ? undefined : toastIcon(action.variables?.type),
          sticky:
            inProgress ||
            start.isError ||
            tradeRefresh === 'failed' ||
            classes.isPending ||
            cards.isPending,
        }
  /* T-404: a carta achada em Vasculhar aparece na mesa, e não num aviso. */
  const found =
    action.isSuccess &&
    action.submittedAt !== seenFound &&
    foundCard(action.variables.type, resolvingScavenge, host)
  const visit =
    action.isSuccess && action.variables.type === 'visitMarket'
      ? host?.player.lastMarketVisit
      : null
  const smithVisit =
    action.isSuccess && smithAction ? host?.player.lastBlacksmithVisit : null
  const notices = watch
    ? steps
        .slice(0, watch.index + 1)
        .flatMap(({ notice }) => (notice ? [notice] : []))
    : (watchLog?.shown ?? [])
  const skipped = watch ? [] : (watchLog?.skipped ?? [])
  const memberName = (id: string) =>
    party?.members.find((member) => member.id === id)?.characterName ?? id
  const watchToasts: ToastItem[] = [
    ...notices.map((notice) => ({
      key: `watch:${notice.id}`,
      level: 'normal' as const,
      tradeOutcome: notice.tradeOutcome,
      text: (
        <HighlightedText
          text={`${memberName(notice.subjectId)} ${noticeText(notice, memberName)}.`}
          names={toastNames}
        />
      ),
    })),
    ...(skipped.length > 0
      ? [
          {
            key: `watch-skipped:${skipped[0]!.id}`,
            level: 'normal' as const,
            text: 'Enquanto isso, na vez dos outros:',
            detail: (
              <ul>
                {skippedSummary(skipped, memberName).map(
                  ({ memberId, text }) => (
                    <li key={memberId}>
                      <HighlightedText text={text} names={toastNames} />
                    </li>
                  ),
                )}
              </ul>
            ),
          },
        ]
      : []),
  ]
  const otherToasts: ToastItem[] = [
    ...watchToasts,
    ...(visit
      ? [
          {
            key: `market:${action.submittedAt}`,
            level: 'normal' as const,
            icon: resourceCatalog.gold.icon,
            text: 'Compras e vendas concluídas.',
            detail: <MarketResult visit={visit} cards={cards.cards} />,
          },
        ]
      : []),
    ...(smithVisit
      ? [
          {
            key: `blacksmith:${action.submittedAt}`,
            level: 'normal' as const,
            text: 'O trabalho terminou.',
            detail: (
              <BlacksmithResult
                visit={smithVisit}
                view={host?.player.blacksmith ?? null}
                cards={cards.cards}
              />
            ),
          },
        ]
      : []),
    ...(delivery && seenDelivery?.submittedAt === action.submittedAt && !playing
      ? [
          {
            key: `delivery:${action.submittedAt}`,
            level:
              delivery.disposition === 'sentToLimbo'
                ? ('attention' as const)
                : ('normal' as const),
            text: (
              <HighlightedText
                text={deliveryText(delivery, cards.cards)}
                names={toastNames}
              />
            ),
          },
        ]
      : []),
  ]
  const boosterKey = `booster:${actionKey}`
  const boosterOpening =
    action.isSuccess &&
    (action.variables.type === 'prepare'
      ? action.variables.operation === 'openBooster'
      : action.variables.type === 'useVault' &&
        action.variables.operations.some(
          ({ operation }) => operation === 'openBooster',
        )) &&
    seenBooster !== boosterKey
      ? host?.player.lastBoosterOpening
      : null

  const canReturnHome =
    frozenSession ||
    isNotFound(start.error) ||
    isNotFound(end.error) ||
    isNotFound(restoredParty.error)

  const tail = (
    <>
      {/* REQ-343: em andamento a ação ainda não falhou, então nada a retomar. */}
      {unresolvedAction && !busy && (
        <button
          type="button"
          disabled={advancePending}
          onClick={() => sendPending(pendingRequest)}
        >
          Reenviar ação
        </button>
      )}
      {!busy &&
        (waitingForHuman ||
          advancePending ||
          unresolvedAction ||
          (start.isError && !canReturnHome)) && (
          <button type="button" onClick={resumeAdvance}>
            Retomar sessão
          </button>
        )}
      {boosterOpening && (
        <Modal
          open
          title="Booster aberto"
          size="wide"
          onClose={() => setSeenBooster(boosterKey)}
        >
          <BoosterResult opening={boosterOpening} cards={cards.cards} />
        </Modal>
      )}
      {canReturnHome && (
        <Link {...homeReturnTo(location.state)}>Voltar ao início</Link>
      )}
      {completionParty &&
        completionPending &&
        !bossReportPending &&
        !playing && (
          <DimensionCompletionDialog
            summary={completionPending}
            members={completionParty.members}
            cards={cards.cards}
            onContinue={() => {
              // REQ-319: a tela segue sem esperar; uma falha fica calada.
              if (completionPending.playTimeSeconds !== null)
                void acknowledgeDimensionCompletion(partyId).catch(() => {})
              if (completionPending.next.type === 'frozen') {
                goHome('Save congelado.')
              } else {
                setDismissedCompletion(completionPending.completedAt)
              }
            }}
          />
        )}
    </>
  )

  if (!party)
    return (
      <main className="campaign campaign--session">
        <p role="status" className="campaign-feedback">
          {status}
        </p>
        {tail}
      </main>
    )
  /* T-404: na vez dos outros a tela é a mesma, com a partida como ela estava. */
  const seen =
    watch && events
      ? watchedParty(
          party,
          partyBefore &&
            partyBefore.response === presentationSource &&
            !playedCombatId
            ? partyBefore.party
            : undefined,
          events,
          steps,
          watch.index,
        )
      : party
  const seenHost = watch ? seen.members.find((m) => m.isHost) : host
  const watched = seen.members.find(({ id }) => id === seen.turn.memberId)
  const blocked = actionsBlocked || watch !== null
  const watchedTurn =
    watch &&
    steps
      .slice(0, watch.index + 1)
      .findLast(({ event }) => event.type === 'turnStarted')
  const watchedZone =
    watch &&
    steps
      .slice(0, watch.index + 1)
      .findLast(({ event, zoneId }) => event.type === 'turnStarted' || zoneId)
      ?.zoneId
  const current = watched
  const recruitment =
    ownedDecision &&
    ownedDecision.type !== 'turn' &&
    ownedDecision.type !== 'reward'
      ? ownedDecision
      : undefined
  const shownHost = playing ? (hostBefore ?? host) : seenHost
  const stagedView = stagedCombat
    ? arenaView(stagedCombat, party.members)
    : playback?.frames.at(-1)?.view
  const stagedCard = party.combat ? undefined : recruitment?.card
  const recruitmentPanel = recruitment && (
    <>
      <CombatRecruitment
        key={JSON.stringify([recruitment.combatId, recruitment.id])}
        decision={recruitment}
        names={combatNames}
        pending={sessionBlocked}
        onAction={(intent) => sendAction(intent, undefined, true)}
      />
      {/* Convites e elenco antes do primeiro turno (REQ-110). */}
      {!party.combat && (
        <CombatReport
          members={party.members}
          cards={cards.cards}
          result={null}
          updates={combatUpdates}
          names={combatNames}
        />
      )}
    </>
  )

  const watchedMember = watchedTurn && watched
  /* O fim da vez já é anunciado pela área de status: não repete. */
  const turnAnnouncement = watch
    ? watchedZone
      ? `${watched?.characterName} foi para ${nameOf(cards.cards, watchedZone)}`
      : watchedTurn &&
        `${memberName(watchedTurn.event.memberId)} está jogando. Rodada ${watchedTurn.event.round}`
    : startedTurn &&
      !status.startsWith(`Rodada ${startedTurn.round}: vez de `) &&
      `${turnTitle(startedTurn.member)}. Rodada ${startedTurn.round}`

  return (
    <div className="hud">
      <ToastStack main={mainToast} others={otherToasts} memory={toastMemory} />
      <p
        className="turn-announcement"
        data-testid="turn-announcement"
        aria-live="polite"
      >
        {turnAnnouncement}
      </p>
      {escapeKey && escapeKey !== seenEscape && !playing && (
        <EscapeBanner key={escapeKey} onDone={() => setSeenEscape(escapeKey)} />
      )}
      {found && !watch && (
        <FoundCard
          key={action.submittedAt}
          card={cards.cards.get(found)}
          text={status}
          onDone={leaveFound}
        />
      )}
      {watchedTurn && watchedMember && (
        <TurnOverlay
          key={watchedTurn.event.id}
          member={watchedMember}
          round={watchedTurn.event.round}
        />
      )}
      {startedTurn && (
        <TurnOverlay
          key={startedTurn.key}
          member={startedTurn.member}
          round={startedTurn.round}
          onDone={finishTurnOverlay}
        />
      )}
      <header className="hud-header">
        <div className="hud-header__start">
          {current && !current.isHost && current.kind !== 'aiHelper' && (
            /* O que se vê de outro jogador humano ainda não foi decidido (T-393). */
            <span className="hud-avatar" title={current.characterName}>
              <MemberAvatar
                member={current}
                fallback={
                  <span aria-hidden="true">
                    {classGlyph(current, classes.data ?? [])}
                  </span>
                }
              />
            </span>
          )}
          {current && (current.isHost || current.kind === 'aiHelper') && (
            <button
              type="button"
              className="hud-avatar"
              // REQ-362: o meu avatar abre o resumo; o de outro membro, a ficha.
              aria-label={`${current.isHost ? 'Resumo' : 'Ficha'} de ${current.characterName}`}
              onClick={() =>
                current.isHost
                  ? setHudModal('summary')
                  : setSheetMemberId(current.id)
              }
            >
              {/* Avatar escolhido (REQ-155); sem imagem, o glifo da classe primária (REQ-145, D-77 item 17). */}
              <MemberAvatar
                member={current}
                fallback={
                  <span aria-hidden="true">
                    {classGlyph(current, classes.data ?? [])}
                  </span>
                }
              />
            </button>
          )}
          {/* T-393: sempre do host, mesmo na vez de outro. */}
          {shownHost && (
            <div className="hud-header__host">
              <div>
                <span className="hud-header__label">Seus recursos</span>
                <StatusStrip player={shownHost.player} />
              </div>
              <div>
                <span className="hud-header__label">Seus modificadores</span>
                <ModifiersRail player={shownHost.player} />
              </div>
            </div>
          )}
        </div>
        {/* Os pontos de quem joga não chegam a cada passo. */}
        <TurnClock
          party={seen}
          watching={watch !== null}
          onEndTurn={() => sendAction({ type: 'endTurn' })}
          onOpenSheet={setSheetMemberId}
          pending={blocked}
        />
        <div className="hud-header__actions">
          <button
            ref={objectivesButton}
            type="button"
            className="hud-objectives"
            aria-haspopup="dialog"
            aria-expanded={hudModal === 'objectives'}
            onClick={() =>
              setHudModal(hudModal === 'objectives' ? null : 'objectives')
            }
          >
            {/* Arte pendente do autor: moldura neutra com o rótulo visível. */}
            <span className="hud-objectives__icon" aria-hidden="true" />
            Objetivos
          </button>
          <button type="button" onClick={() => setHudModal('menu')}>
            Menu
          </button>
        </div>
      </header>
      <Popover
        open={hudModal === 'objectives'}
        anchor={objectivesButton}
        title="Objetivos"
        className="overlay-popover--card objectives-panel"
        onClose={() => setHudModal(null)}
      >
        <p className="objectives__dimension">
          Dimensão: {nameOf(cards.cards, seen.dimension.dimensionCardId)}
        </p>
        <Objectives
          objectives={seen.objectives}
          cards={cards.cards}
          members={seen.members}
        />
      </Popover>
      {hudModal === 'summary' && shownHost && !stalled && (
        <HostSummary
          member={shownHost}
          classes={classes.data ?? []}
          onClose={() => setHudModal(null)}
        />
      )}
      <Modal
        open={hudModal === 'menu'}
        title="Menu"
        onClose={() => setHudModal(null)}
        size="narrow"
      >
        <div className="hud-menu">
          <p>Dimensão: {nameOf(cards.cards, seen.dimension.dimensionCardId)}</p>
          <p>
            Cidade inicial:{' '}
            {nameOf(cards.cards, seen.dimension.startingCityZoneId)}
          </p>
          <p>{statusLabel[party.status]}</p>
          <p>Salvo em {formatSavedAt(party.savedAt)}</p>
          <Link to="/configuracoes">Configurações</Link>
          <Link to="/regras">Regras</Link>
          <button
            type="button"
            onClick={endSession}
            disabled={actionsBlocked || !!party.combat}
          >
            Encerrar sessão
          </button>
        </div>
      </Modal>
      {/* REQ-371: sai da frente de "Reenviar ação" e da apresentação. */}
      {party.effectChoice &&
        party.effectChoice.memberId === host?.id &&
        !playing &&
        !watch &&
        !stalled && (
          <EffectChoiceDialog
            choice={party.effectChoice}
            cards={cards.cards}
            classes={classes.data ?? []}
            pending={sessionBlocked}
            onResolve={(intent) => sendAction(intent, undefined, true)}
          />
        )}
      <main className="campaign hud-main">
        <PreparedMatch
          boost={boost.choice}
          handOrder={handOrder?.partyId === party.id ? handOrder.order : []}
          onHandOrder={(order) => setHandOrder({ partyId: party.id, order })}
          combatStage={
            watch ? null : stagedView ? (
              <CombatArena
                key={stagedCombatId}
                partyId={party.id}
                view={stagedView}
                combat={stagedCombat}
                host={host}
                members={party.members}
                classes={classes.data ?? []}
                cards={cards.cards}
                names={combatNames}
                catalogPending={cards.isPending}
                playback={playback}
                onFinishPlayback={finishPlayback}
                pending={canPlayCombatTurn ? sessionBlocked : blocked}
                onAction={(intent) =>
                  sendAction(intent, undefined, canPlayCombatTurn)
                }
                boost={boost.choice}
                onBoost={boost.start}
              />
            ) : stagedCard ? (
              <CombatRecruitmentStage card={stagedCard}>
                {recruitmentPanel}
              </CombatRecruitmentStage>
            ) : (
              combatOutcome &&
              !queued && (
                <CombatOutcome
                  key={combatOutcome.combatId}
                  members={party.members}
                  cards={cards.cards}
                  result={combatOutcome}
                  names={combatNames}
                  onViewCompletion={
                    bossReportPending
                      ? () =>
                          setViewedBossCompletion(bossReportPending.completedAt)
                      : undefined
                  }
                  onLeave={() => setLeftCombatId(combatOutcome.combatId)}
                >
                  {combatOutcome.participants && (
                    <CombatQuestProgress
                      members={party.members.filter(({ id }) =>
                        combatOutcome.participants?.some(
                          ({ memberId }) => memberId === id,
                        ),
                      )}
                    />
                  )}
                </CombatOutcome>
              )
            )
          }
          decisions={
            !playing &&
            !watch && (
              <>
                {ownedTrade && !stalled && (
                  <TradeDecision
                    key={ownedTrade.id}
                    trade={ownedTrade}
                    members={party.members}
                    cards={cards.cards}
                    pending={sessionBlocked}
                    onRespond={(accept) =>
                      sendAction(
                        {
                          type: 'respondToTrade',
                          tradeId: ownedTrade.id,
                          accept,
                        },
                        undefined,
                        true,
                      )
                    }
                  />
                )}
                {!stagedCard && recruitmentPanel}
                {party.triggeredEffectChoice && host && (
                  <TriggeredEffectPanel
                    choice={party.triggeredEffectChoice}
                    host={host}
                    cards={cards.cards}
                    pending={blocked}
                    onAction={(intent) => sendAction(intent)}
                  />
                )}
                {reward && (
                  <RewardChoice
                    key={reward.id}
                    reward={{ ...reward, decisionDeadlineAt: deadline ?? null }}
                    recipient={
                      canResolveCombatReward
                        ? (combatNames.get(reward.memberId) ?? reward.memberId)
                        : undefined
                    }
                    rotationPosition={
                      canResolveCombatReward
                        ? ownedDecision.rotationPosition
                        : undefined
                    }
                    cards={cards.cards}
                    disabled={
                      reward.memberId !== host?.id ||
                      !host.player.availableActions.includes('resolveReward') ||
                      (canResolveCombatReward
                        ? sessionBlocked
                        : actionsBlocked) ||
                      awaitingReward
                    }
                    onResolve={(choice) => {
                      setResolvingScavenge(reward.source.type === 'scavenge')
                      sendAction(choice, undefined, canResolveCombatReward)
                    }}
                  />
                )}
                {awaitingReward && !restoredParty.isFetching && (
                  <p>
                    {rewardRefreshError
                      ? errorText(rewardRefreshError)
                      : 'Aguardando o resultado da escolha.'}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setRewardRefreshError(null)
                        setExpiredDeadline(undefined)
                      }}
                    >
                      Consultar recompensa novamente
                    </button>
                  </p>
                )}
              </>
            )
          }
          sheetMemberId={sheetMemberId}
          onCloseSheet={() => setSheetMemberId(null)}
          hudPanel={hudPanel}
          onOpenPanel={setHudPanel}
          onClosePanel={() => setHudPanel(null)}
          party={seen}
          watch={
            watch &&
            watched && (
              <WatchBar
                watch={watch}
                // Só com um humano: ninguém mais espera por quem pula.
                controls={
                  party.members.filter(({ kind }) => kind === 'human')
                    .length === 1
                }
              />
            )
          }
          classes={classes.data ?? []}
          cards={cards.cards}
          quests={
            seenHost && (
              <QuestPanel
                player={seenHost.player}
                classes={classes.data ?? []}
                pending={blocked}
                onAction={(intent) => sendAction(intent)}
              />
            )
          }
          onMove={(zoneId, viaZoneId) =>
            sendAction(
              viaZoneId === undefined
                ? { type: 'move', zoneId }
                : { type: 'move', zoneId, viaZoneId },
            )
          }
          onCompleteDimension={() => sendAction({ type: 'completeDimension' })}
          onSaveRespawnPoint={() => sendAction({ type: 'saveRespawnPoint' })}
          onRecover={(option) => sendAction({ type: 'recover', option })}
          onScavenge={(cardId) => sendAction({ type: 'scavenge', cardId })}
          onSaveBuild={(build) =>
            sendAction(
              { type: 'adjustDeck', build },
              { onSuccess: () => setAdjusting(false) },
            )
          }
          onUseVault={(operations, onError) =>
            sendAction(
              { type: 'useVault', operations },
              { onSuccess: () => setVaulting(false), onError },
            )
          }
          onVisitMarket={(operations, onError) =>
            sendAction(
              { type: 'visitMarket', operations },
              { onSuccess: () => setMarketing(false), onError },
            )
          }
          onBlacksmith={(source, operations, onError) =>
            sendAction(
              {
                type:
                  source === 'blacksmith'
                    ? 'visitBlacksmith'
                    : 'artificerWorkshop',
                operations,
              },
              { onSuccess: () => setSmithing(null), onError },
            )
          }
          onEquip={(cardId) => {
            setPreparedCardId(cardId)
            sendAction({ type: 'prepare', operation: 'equip', cardId })
          }}
          onUnequip={(slot, cardId) => {
            setPreparedCardId(cardId)
            sendAction({ type: 'prepare', operation: 'unequip', slot })
          }}
          onOpenBooster={(cardId) => {
            setPreparedCardId(cardId)
            sendAction({
              type: 'prepare',
              operation: 'openBooster',
              cardId,
            })
          }}
          onTransfer={(request) => {
            setPreparedCardId(request.cardId)
            sendAction({
              type: 'prepare',
              operation: 'transferMount',
              ...request,
            })
          }}
          onActivate={(activation, onSuccess) =>
            sendAction(activation, { onSuccess })
          }
          onUseAbility={(intent) => sendAction(intent)}
          onEvent={(event) => sendAction(event)}
          onUseTechnique={(intent, onSuccess) =>
            sendAction(intent, { onSuccess })
          }
          onOpenSummary={() => setHudModal('summary')}
          eventError={eventAction ? action.error : null}
          outcome={watch ? null : outcome}
          onLeaveOutcome={() => setSeenEncounterId(undefined)}
          adjustError={
            adjustFailed
              ? refusalText(
                  action.error,
                  nameOf(
                    cards.cards,
                    action.error instanceof ActionNotAllowedError
                      ? (action.error.cardId ?? '')
                      : '',
                  ),
                )
              : ''
          }
          adjusting={adjusting}
          setAdjusting={setAdjusting}
          vaulting={vaulting}
          setVaulting={setVaulting}
          marketing={marketing}
          setMarketing={setMarketing}
          smithing={smithing}
          setSmithing={setSmithing}
          unresolved={stalled}
          memberActions={{
            onOpenSheet: setSheetMemberId,
            tradeTargets:
              (!watch &&
                tradeOptions?.targets.map(({ memberId }) => memberId)) ||
              [],
            onNegotiate: (memberId) => {
              setTradeRefresh(undefined)
              setTradeWith(memberId)
            },
            pending: actionsBlocked,
          }}
          tradeEditor={
            watch ? null : tradeRefresh === 'failed' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void refreshTrade()}
              >
                Atualizar opções de negociação
              </button>
            ) : (
              tradeOptions &&
              tradeWith !== null &&
              !stalled &&
              party.revision !== undefined && (
                <TradeOffer
                  revision={party.revision}
                  draftVersion={tradeDraftVersion}
                  options={tradeOptions}
                  initialRecipient={tradeWith}
                  members={party.members}
                  cards={cards.cards}
                  pending={blocked}
                  onConfirm={confirmTrade}
                  onClose={() => {
                    setTradeWith(null)
                    setTradeRefresh(undefined)
                  }}
                />
              )
            )
          }
          moving={blocked}
          drawer={
            <>
              {host && !watch && !playing && (
                <SpecializationActions
                  player={host.player}
                  cards={cards.cards}
                  pending={canPlayCombatTurn ? sessionBlocked : blocked}
                  onAction={(intent) =>
                    sendAction(intent, undefined, canPlayCombatTurn)
                  }
                />
              )}
              {!seen.combat && seenHost && (
                <PrepareAbilities
                  host={seenHost}
                  cards={cards.cards}
                  pending={blocked}
                  onAction={(intent) => sendAction(intent)}
                />
              )}
              {!watch && tail}
            </>
          }
        />
      </main>
    </div>
  )
}
