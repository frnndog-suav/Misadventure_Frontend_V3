import { abilityHandlers, resolveCardAbilities } from './abilityHandlers'
import {
  aiSimulationInvalidFixture,
  aiSimulationNoCompletionReportFixture,
  aiSimulationReportFixture,
  aiSimulationRequiredFixture,
} from './aiSimulationFixtures'
import { tradeAction, tradeParty, tradeSession } from './tradeFixtures'
import {
  helperPresentation,
  helperPresentationId,
} from './helperPresentationFixtures'
import { collectionCirculationHandlers } from './collectionCirculationFixtures'
import {
  publishQuestEditorCard,
  questEditorCard,
  questEditorCards,
  saveQuestEditorCard,
} from './questEditorFixtures'
import { getQuestScenario, questPartyAction } from './questFixtures'
import { knockoutAction, knockoutParty } from './knockoutFixtures'
import {
  bossDimensionFixture,
  escapableBossDimensionFixture,
  nextDimensionFixture,
  completionParty,
  completionPartySummaries,
  completeDimension,
  finalBossAction,
  grantCompletionShard,
  startCompletionSession,
} from './dimensionCompletionFixtures'
import { mountAction, mountGrant, mountParty } from './mountFixtures'
import {
  aiPlayerPrioritiesSchema,
  gameConfigValuesSchema,
  knockoutConfigLimits,
  questConfigLimits,
} from '../api/labConfig'
import type { GameConfigValues } from '../api/labConfig'
import type { Party } from '../api/parties'
import type { BuildCheck } from '../api/newGame'
import type { z } from 'zod'
import { delay, http, HttpResponse, type RequestHandler } from 'msw'
import {
  attributeBuildAction,
  attributeBuildCards,
  attributeBuildParty,
} from './attributeBuildFixtures'
import {
  marketInvalidFixture,
  marketRefusalFixture,
  partyBoosterOpenedFixture,
  partyMarketArrowsFixture,
  partyMarketGoldLostFixture,
  partyMarketPurseFixture,
  partyMarketSaleFixture,
  partyVaultBoosterOpenedFixture,
  partyWithBoosterFixture,
} from './marketFixtures'
import {
  blacksmithRefusalFixture,
  realignParties,
  realignSuccess,
  realignOnly,
  realignFailure,
  realignSkipped,
  partyArtificerFixture,
  partyArtificerWorkshopFixture,
  partyBlacksmithBatchFixture,
  partyBlacksmithCraftedFixture,
  partyBlacksmithFixture,
  partyBlacksmithRepairedFixture,
  partyBlacksmithSaleFixture,
} from './blacksmithFixtures'
import {
  acceptCombatResponse,
  attackBoostPreviews,
  combatScenario,
  combatWithoutBadOutcomeCardFixture,
  executableCombatCardFixture,
} from './combatFixtures'
import {
  groupCombatAction,
  groupCombatParty,
  groupCombatSession,
} from './groupCombatFixtures'
import {
  eventMinimumNotMetFixture,
  eventScenarios,
  partyAnticipationFixture,
  partyEncounterFixture,
  partyEventEscapeFailedFixture,
  partyEventConsumableFixture,
  partyEventConsumableUsedFixture,
  partyEventRandomDiscardFixture,
  partyEventRandomDiscardPartialFixture,
  partyEventSetbackFixture,
  partyEventSuccessFixture,
  partyPartialEventFixture,
  partyRandomEventReadyFixture,
  partyScavengeLeftFixture,
  partyScavengeKeptFixture,
  partyScavengePendingFixture,
  partyScavengeWithoutSpaceFixture,
} from './randomEventFixtures'
import {
  partyEffectsReadyFixture,
  partyHandEffectReadyFixture,
  partyHandEffectActivatedFixture,
  partyPotionActivatedFixture,
  partyTonicActivatedFixture,
} from './effectFixtures'
import { cardSchema, cardTypeSchema } from '../api/catalog'
import { collectionExportSchema } from '../api/editor'
import {
  catalogCardNotFoundFixture,
  catalogDimensionsFixture,
  catalogQueryInvalidFixture,
  collectionNotFoundFixture,
  collectionsFixture,
  fixtureCardsByTypeFixture,
  fixtureCardsFixture,
  respawnTownFixture,
  runeAxeFixture,
  strengthEnhancedFixture,
  luckBasicFixture,
  wisdomBasicFixture,
} from './catalogFixtures'
import { classesFixture } from './classFixtures'
import {
  techniquePartyFixture,
  techniqueUsedFixture,
  withTechniqueFixture,
} from './techniqueFixtures'
import type {
  EditorCard,
  EditorClass,
  EditorClassSummary,
  EditorCollection,
} from '../api/editor'
import {
  bosqueClassSummariesFixture,
  bosqueDimensionFixture,
  classIdTakenFixture,
  classNotFoundFixture,
  contentReferencedFixture,
  fixtureClassSummariesFixture,
  fixtureEditorClassesFixture,
  mageDraftFixture,
  magePublishInvalidFixture,
  bosqueCardsDraftFixture,
  bosqueCardsSearchFixture,
  bosqueCollectionFixture,
  bosqueExportFixture,
  bosqueRenamedFixture,
  cardNotFoundFixture,
  collectionIdTakenFixture,
  cardIdTakenFixture,
  collectionInvalidFixture,
  contentLockedFixture,
  editorCollectionsFixture,
  fixtureEditorListFixture,
  fixtureCollectionFixture,
  fixtureDimensionFixture,
  fixtureEditorCardsFixture,
  legacyEventDeckDraftFixture,
  legacyEventDeckInvalidFixture,
  fixtureExportFixture,
  forcaBrutaCopyFixture,
  forcaBrutaDraftFixture,
  forcaBrutaPublishedFixture,
  forcaBrutaRenamedFixture,
  forcaDraftFixture,
  assetInvalidFixture,
  assetNotFoundFixture,
  assetReferencedFixture,
  assetsFixture,
  assetWithOriginFixture,
  assetTooLargeFixture,
  avatarIdTakenFixture,
  contentInUseFixture,
  avatarInvalidFixture,
  avatarNotFoundFixture,
  editorAvatarsFixture,
  liaAvatarFixture,
  artAssetMissingFixture,
  bladeOfDuskArtFixture,
  corruptedAssetBase64,
  importAssetInvalidFixture,
  importTooLargeFixture,
  redAssetFixture,
  forcaSorteInvalidFixture,
  rawPathsInvalidFixture,
  importIdTakenFixture,
  importInvalidFixture,
  importResultFixture,
  unknownCardTypeFixture,
  unknownFilterValueFixture,
} from './editorFixtures'
import {
  healthFixture,
  labConfigDefaultsFixture,
  labConfigEventSettingsFixture,
  labConfigMarketFactorFixture,
  labConfigSumMismatchFixture,
  labConfigAiSimulationRunsFixture,
  labConfigReserveWeightFixture,
  labConfigUpdatedFixture,
} from './fixtures'
import {
  actionBuildBelowMinimumFixture,
  actionInvalidUnknownActionFixture,
  actionInvalidUnknownOperationFixture,
  actionInvalidUnknownOptionFixture,
  actionInvalidZoneNotInMapFixture,
  actionInvalidOperationsLengthFixture,
  actionNotInVaultFixture,
  actionNotOwnedFixture,
  actionNotScavengeableFixture,
  partyFishingRodGrantedFixture,
  partyScavengedFixture,
  partyFishingRodInSessionFixture,
  partyVaultUsedFixture,
  actionPrepareNotAllowedFixture,
  labGrantNotGrantableFixture,
  memberNotFoundFixture,
  partyBladeEquippedFixture,
  partyBladeUnequippedFixture,
  partyGearInSessionFixture,
  partyGrantedCardFixture,
  partyGrantedGoldFixture,
  partyDeckAdjustedFixture,
  partyRecoveredDrawFixture,
  partyRecoveredNoneFixture,
  partyRecoveredShuffleDiscardFixture,
  partyRecoveredShuffleHandFixture,
  actionNoActionPointsFixture,
  actionNotAllowedFixture,
  partiesFixture,
  partiesSecondPageFixture,
  campaignFixture,
  partyPageFixture,
  partyBelowMinPlayersFixture,
  partyClassRequiredFixture,
  partyCreatedFixture,
  partyIdleFixture,
  partyInSessionFixture,
  partyInvalidFieldsFixture,
  partyMovedToGroveFixture,
  partyMovedToStoneBendFixture,
  partyNextRoundFixture,
  partyNoPointsFixture,
  partyNotFoundFixture,
  partySessionNotActiveFixture,
  partyNotEssentialFixture,
  partyUnknownClassFixture,
  partyUnknownAvatarFixture,
  avatarsFixture,
  partyWithHelpersFixture,
} from './partyFixtures'
import {
  buildCheckAcceptedFixture,
  buildCheckLockUnmetFixture,
  buildCheckNotStandardBasicFixture,
  buildCheckTooSmallFixture,
  uploadedAvatarFixture,
} from './newGameFixtures'
import { effectChoiceAction, effectChoiceParty } from './effectChoiceFixtures'
import {
  coverBackgroundFixture,
  mapBackgroundsFixture,
  preferencesDefaultFixture,
  preferencesInvalidFixture,
  preferencesUploadedFixture,
  uploadedMapBackgroundFixture,
} from './preferencesFixtures'

/**
 * GET /catalog/collections/:collectionId/cards: tabela de cenários do
 * contrato — escolhe a resposta pronta pelo pedido, sem filtrar nem calcular
 * (decisão do autor na T-11).
 */
function catalogCardsScenario(
  collectionId: string,
  type: string | null,
): Response {
  if (collectionId !== 'fixture') {
    return HttpResponse.json(collectionNotFoundFixture, { status: 404 })
  }
  const quests = questEditorCards()
    .filter(
      ({ card, status }) =>
        card.collectionId === collectionId && status === 'published',
    )
    .map(({ card }) => card)
  if (type === null)
    return HttpResponse.json([...fixtureCardsFixture, ...quests])
  if (type === 'zoneQuest') return HttpResponse.json(quests)
  const cardType = cardTypeSchema.safeParse(type)
  if (cardType.success) {
    return HttpResponse.json(fixtureCardsByTypeFixture[cardType.data])
  }
  return HttpResponse.json(catalogQueryInvalidFixture, { status: 400 })
}

/**
 * POST /parties: cenários de criação legados (D-32) e de quantidade
 * de ajudantes (FEAT-20), com respostas de exemplo.
 */
/**
 * POST /catalog/classes/:playerClass/build-check: cenários do contrato (FEAT-39),
 * a resposta pronta escolhida pelo pedido, sem conferir regra: carta exclusiva
 * → `notStandardBasic`; 60 cartas ou mais → aceita (sem nenhuma da trava, com
 * `deckLockMet: false`); menos → `deckTooSmall`.
 */
function buildCheckScenario(body: unknown): BuildCheck {
  const build = field(body, 'build')
  const entries = Array.isArray(build) ? build : []
  let total = 0
  let lockCards = 0
  for (const entry of entries) {
    if (field(entry, 'cardId') === 'fixture.strength-exclusive') {
      return buildCheckNotStandardBasicFixture
    }
    const copies = field(entry, 'copies')
    if (typeof copies !== 'number') continue
    total += copies
    if (field(entry, 'cardId') !== 'fixture.dexterity-basic')
      lockCards += copies
  }
  if (total >= buildCheckAcceptedFixture.minDeckSize) {
    return {
      ...(lockCards > 0
        ? buildCheckAcceptedFixture
        : buildCheckLockUnmetFixture),
      buildSize: total,
    }
  }
  return { ...buildCheckTooSmallFixture, buildSize: total }
}

async function createPartyScenario(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => undefined)
  if (
    typeof body === 'object' &&
    body !== null &&
    'name' in body &&
    'characterName' in body
  ) {
    if (
      body.name === '   ' &&
      body.characterName === 'Um nome com mais de vinte e quatro letras'
    ) {
      return HttpResponse.json(partyInvalidFieldsFixture, { status: 400 })
    }
    if (body.name === 'Solo' && body.characterName === 'Lia') {
      return HttpResponse.json(partyBelowMinPlayersFixture, { status: 400 })
    }
    // Cenários da FEAT-06: corpo sem classe e classe não publicada.
    if (body.name === 'Os Teimosos' && body.characterName === 'Lia') {
      if (!('playerClass' in body)) {
        return HttpResponse.json(partyClassRequiredFixture, { status: 400 })
      }
      if (body.playerClass === 'mage') {
        return HttpResponse.json(partyUnknownClassFixture, { status: 400 })
      }
    }
  }
  // FEAT-53: atributo fora das técnicas da classe → notEssential.
  const technique = field(body, 'techniqueAttribute')
  if (
    technique !== undefined &&
    !classesFixture
      .find(({ playerClass }) => playerClass === field(body, 'playerClass'))
      ?.techniques.some(({ attribute }) => attribute === technique)
  ) {
    return HttpResponse.json(partyNotEssentialFixture, { status: 400 })
  }
  // FEAT-34: avatar fora da galeria → unknownAvatar; da galeria → volta no membro.
  const avatarId = field(body, 'avatarId')
  if (avatarId !== undefined) {
    if (
      ![...avatarsFixture, uploadedAvatarFixture].some(
        ({ id }) => id === avatarId,
      )
    ) {
      return HttpResponse.json(partyUnknownAvatarFixture, { status: 400 })
    }
  }
  const count = field(body, 'aiHelperCount')
  const { minPlayers, maxPlayers } = partyCreationOptions()
  const helpers = count === undefined ? 0 : count
  let reason: string | undefined
  if (typeof helpers !== 'number' || !Number.isInteger(helpers))
    reason = 'notInteger'
  else if (helpers < 0) reason = 'outOfRange'
  else if (helpers + 1 < minPlayers) reason = 'belowMinPlayers'
  else if (helpers + 1 > maxPlayers) reason = 'aboveMaxPlayers'
  if (reason) {
    return HttpResponse.json(
      {
        error: {
          code: 'PARTY_INVALID',
          message: 'Quantidade de ajudantes inválida.',
          details: { fields: [{ field: 'aiHelperCount', reason }] },
        },
      },
      { status: 400 },
    )
  }
  const party =
    typeof helpers === 'number' && helpers > 0
      ? partyWithHelpersFixture(helpers)
      : partyCreatedFixture
  const key = 'msw.partyAvatar.' + party.id
  if (typeof avatarId === 'string')
    globalThis.sessionStorage?.setItem(key, avatarId)
  else globalThis.sessionStorage?.removeItem(key)
  const created = withAvatar(party)
  return HttpResponse.json(
    technique === 'strength' || technique === 'endurance'
      ? withTechniqueFixture(created, technique)
      : created,
    { status: 201 },
  )
}

const helperRecoveryId = 'fixture.party-with-3-helpers-recovery'
const interruptedHelperActions = new Set<string>()

function withAvatar(party: typeof partyCreatedFixture) {
  const avatarId = globalThis.sessionStorage?.getItem(
    'msw.partyAvatar.' + party.id,
  )
  if (!avatarId) return party
  return {
    ...party,
    members: party.members.map((member) =>
      member.isHost ? { ...member, avatarId } : member,
    ),
  }
}

function helperParty(id: unknown) {
  if (typeof id !== 'string') return
  if (id === helperRecoveryId) return { ...partyWithHelpersFixture(3), id }
  const match = /^fixture\.party-with-([1-5])-helpers$/.exec(id)
  if (match) return withAvatar(partyWithHelpersFixture(Number(match[1])))
}

function partyCreationOptions() {
  const { minPlayers, maxPlayers } = progressionLabConfig().values
  return { minPlayers, maxPlayers }
}

const actionDenied = (reason: string) =>
  HttpResponse.json(
    { error: { ...actionNotAllowedFixture.error, details: { reason } } },
    { status: 409 },
  )

/** Cópias escolhidas na ordem da mão: a chave das respostas prontas do Reforço. */
const boostKey = (party: Party, copyIds: readonly unknown[]) =>
  party.members[0]!.player.handCopies.map(({ copyId }) => copyId)
    .filter((copyId) => copyIds.includes(copyId))
    .join(',')

/** FEAT-52: recusas do Reforço, conferidas só contra o estado do cenário. */
function boostRefusal(
  party: Party,
  copyIds: readonly unknown[],
  targetId: unknown,
) {
  const repeated = copyIds.findIndex((id, i) => copyIds.indexOf(id) !== i)
  if (repeated !== -1)
    return HttpResponse.json(
      marketInvalidFixture(`boostCopyIds.${repeated}`, 'duplicateCard'),
      { status: 400 },
    )
  const among = (list: readonly { copyId: string }[] = []) =>
    copyIds.every((id) => list.some(({ copyId }) => copyId === id))
  if (!among(party.members[0]?.player.handCopies))
    return actionDenied('boostCardNotInHand')
  // FEAT-59.
  const { boostTargetIds } = party.combat ?? {}
  if (
    typeof targetId === 'string' &&
    boostTargetIds &&
    !boostTargetIds.includes(targetId)
  )
    return actionDenied('boostForbidden')
  if (!among(party.combat?.boostableCards))
    return actionDenied('boostCardNotEligible')
}

/**
 * POST /parties/:partyId/actions: tabela de cenários do contrato (D-55, D-56)
 * — escolhe a resposta pronta pelo grupo e pelo corpo, sem estado nem regra de
 * travessia ou de pontos. O grupo `partyNoPointsFixture` é o cenário "0 pontos".
 */
async function partyActionScenario(
  partyId: unknown,
  request: Request,
): Promise<Response> {
  const body: unknown = await request.json().catch(() => undefined)
  const type = field(body, 'type')
  const attributeParty = attributeBuildParty(partyId)
  if (attributeParty) {
    const operations = field(body, 'operations')
    const vaultOperation = Array.isArray(operations) && operations.length === 1
    const intent = vaultOperation ? operations[0] : body
    const response = attributeBuildAction(
      attributeParty,
      type,
      field(intent, 'operation'),
      field(intent, 'build'),
      field(intent, 'cardId'),
      vaultOperation ? 0 : undefined,
    )
    if (response) return response
  }
  const trade = tradeAction(
    partyId,
    body,
    request.headers.get('Idempotency-Key'),
  )
  if (trade) return trade
  const groupCombat = groupCombatAction(
    partyId,
    body,
    request.headers.get('Idempotency-Key'),
  )
  if (groupCombat) return groupCombat
  if (type === 'completeDimension') return completeDimension(partyId)
  const boss = finalBossAction(
    partyId,
    type,
    field(body, 'combatId'),
    field(body, 'turnId'),
    field(body, 'targetId'),
  )
  if (boss) return boss
  const choice = effectChoiceAction(partyId, body)
  if (choice) return choice
  // FEAT-18 (D-64 item 6): montaria, Estábulo, Transferir e rotas.
  const mount = mountAction(partyId, body)
  if (mount) return mount
  const quest = questParty(partyId)
  if (quest) return questPartyAction(quest, body)
  const knockout = knockoutParty(partyId)
  if (knockout) return knockoutAction(knockout, body)
  const combat = combatScenario(partyId)
  if (combat) {
    const deny = (reason: string) =>
      HttpResponse.json(
        {
          error: { ...actionNotAllowedFixture.error, details: { reason } },
        },
        { status: 409 },
      )
    const malformed = () =>
      HttpResponse.json(actionInvalidUnknownActionFixture, { status: 400 })
    const choice = combat.party.triggeredEffectChoice
    if (type === 'resolveTriggeredEffect') {
      const choiceId = field(body, 'choiceId')
      const effectId = field(body, 'effectId')
      const decision = field(body, 'decision')
      const payment = field(body, 'payment')
      if (
        typeof choiceId !== 'string' ||
        typeof effectId !== 'string' ||
        (decision !== 'resolve' &&
          decision !== 'decline' &&
          decision !== 'pay') ||
        (decision !== 'pay' && payment !== undefined)
      )
        return malformed()
      if (!choice || choice.choiceId !== choiceId)
        return deny('staleTriggeredEffectChoice')
      const option = choice.effects.find((entry) => entry.effectId === effectId)
      if (
        !option ||
        (option.mode === 'automatic') !== (decision === 'resolve')
      ) {
        return deny('triggeredEffectUnavailable')
      }
      if (decision === 'pay') {
        if (option.mode !== 'optional' || !option.canPay)
          return deny('paymentInvalid')
        const hand = field(payment, 'handCards')
        const expected = option.paymentCosts[0]
        if (
          expected?.type === 'handCards' &&
          (!Array.isArray(hand) || hand.length !== 1 || hand[0] !== 'h1')
        ) {
          return deny('paymentInvalid')
        }
      }
      const key = effectId + ':' + decision
      const response =
        combat.actions[key + ':' + choiceId] ?? combat.actions[key]
      return response
        ? HttpResponse.json(acceptCombatResponse(partyId, response))
        : deny('triggeredEffectUnavailable')
    }
    if (choice) return deny('choicePending')
    const activeCombat = combat.party.combat
    let key = type + ':' + field(body, 'encounterId')

    if (type === 'prepare' && field(body, 'operation') === 'useAbility') {
      const option = combat.party.members[0]?.player.usableAbilities?.[0]
      if (
        !option ||
        field(body, 'abilityId') !== option.abilityId ||
        field(body, 'equipmentSlot') !== option.equipmentSlot
      )
        return deny('combatAbilityUnavailable')
      const payment = field(body, 'payment')
      const expected = {
        handCards: ['h1'],
        equipmentSlots: ['weapon'],
        resources: [{ cardId: 'fixture.iron-ore', copies: 2 }],
      }
      if (
        field(body, 'targetId') !== undefined ||
        Object.entries(expected).some(
          ([key, value]) =>
            JSON.stringify(field(payment, key)) !== JSON.stringify(value),
        )
      )
        return deny('paymentInvalid')
      key = 'prepare:useAbility'
    }
    if (
      type === 'useAbility' ||
      type === 'activateCombatEffect' ||
      type === 'escapeCombat' ||
      type === 'endCombatTurn'
    ) {
      if (!activeCombat || activeCombat.id !== field(body, 'combatId'))
        return deny('staleCombat')
      if (activeCombat.turn.id !== field(body, 'turnId'))
        return deny('staleCombatTurn')
      if (!combat.party.members[0]?.player.availableActions.includes(type))
        return deny('wrongCombatPhase')
      const target = field(body, 'targetId')
      if (type === 'useAbility') {
        const option = activeCombat.abilities.find(
          ({ abilityId, equipmentSlot }) =>
            abilityId === field(body, 'abilityId') &&
            equipmentSlot === field(body, 'equipmentSlot'),
        )
        if (!option) return deny('combatAbilityUnavailable')
        if (typeof target !== 'string' || !option.targetIds.includes(target))
          return deny('combatTargetUnavailable')
      }
      if (type === 'activateCombatEffect') {
        const option = activeCombat.effects.find(
          ({ effectId }) => effectId === field(body, 'effectId'),
        )
        if (!option) return deny('wrongCombatPhase')
        if (
          option.targetIds.length > 0
            ? !option.targetIds.includes(String(target))
            : target !== undefined
        )
          return deny('combatTargetUnavailable')
      }
      const amplify = field(body, 'amplify')
      if (type === 'useAbility' && amplify !== undefined) {
        const units = field(amplify, 'units')
        if (typeof units !== 'number' || !Number.isInteger(units) || units < 0)
          return HttpResponse.json(
            marketInvalidFixture('amplify.units', 'notNonNegativeInteger'),
            { status: 400 },
          )
        const offer = activeCombat.abilities.find(
          ({ abilityId }) => abilityId === field(body, 'abilityId'),
        )?.amplify
        if (units > 0) {
          if (!offer) return deny('notAmplifiable')
          if (units > offer.maxUnits) return deny('amplifyUnitsExceeded')
          if (units > offer.payableUnits) return deny('notEnoughAmplifyCost')
          const copies = field(field(amplify, 'payment'), 'handCards')
          const eligible = offer.unitPaymentCosts.flatMap((cost) =>
            cost.type === 'handCards' ? cost.eligibleCopyIds : [],
          )
          if (
            !Array.isArray(copies) ||
            copies.length !== units ||
            new Set(copies).size !== units ||
            copies.some((copy) => !eligible.includes(String(copy)))
          )
            return deny('paymentInvalid')
          key = type + ':amplify:' + units
        } else key = type
      } else {
        if (field(body, 'payment') !== undefined) return deny('paymentInvalid')
        key = type
      }
    }
    if (type === 'combatAttack') {
      const combatId = field(body, 'combatId')
      const turnId = field(body, 'turnId')
      const targetId = field(body, 'targetId')
      if (
        typeof combatId !== 'string' ||
        typeof turnId !== 'string' ||
        typeof targetId !== 'string'
      )
        return malformed()
      if (!activeCombat || activeCombat.id !== combatId)
        return deny('staleCombat')
      if (activeCombat.turn.id !== turnId) return deny('staleCombatTurn')
      if (!activeCombat.attackTargetIds.includes(targetId))
        return deny('combatTargetUnavailable')
      key = type + ':' + targetId
      const boost = field(body, 'boostCopyIds')
      if (Array.isArray(boost) && boost.length > 0) {
        const refusal = boostRefusal(combat.party, boost, targetId)
        if (refusal) return refusal
        key += ':' + boostKey(combat.party, boost)
      }
    }
    if (type === 'useClassTechnique') {
      if (combat.party.combat?.id !== field(body, 'combatId'))
        return deny('staleCombat')
      if (combat.party.combat?.turn.id !== field(body, 'turnId'))
        return deny('staleCombatTurn')
      if (!combat.party.members[0]?.player.classTechniques[0]?.available)
        return deny('techniqueUnavailable')
      return techniqueScenario(combat.party, field(body, 'discardCopyIds'))
    }
    if (type === 'resolveReward') {
      const rewardId = field(body, 'rewardId')
      if (!combat.party.pendingRewards.some(({ id }) => id === rewardId))
        return deny('staleReward')
      key = type + ':' + rewardId + ':' + field(body, 'choice')
    }
    const response = combat.actions[key]
    return response
      ? HttpResponse.json(acceptCombatResponse(partyId, response))
      : malformed()
  }
  const scenario = eventScenario(partyId)
  if (scenario && typeof type === 'string') {
    const qualifiers = {
      payEventRequirement: field(body, 'requirementId'),
      prepare: field(body, 'operation'),
      resolveReward: field(body, 'choice'),
    }
    const qualifier = qualifiers[type as keyof typeof qualifiers]
    const discard = field(body, 'discard')
    let key = typeof qualifier === 'string' ? type + ':' + qualifier : type
    if (
      key === 'resolveReward:keep' &&
      Array.isArray(discard) &&
      discard.length === 0
    ) {
      key += ':empty'
    }
    const rewardKey = `${key}:${field(body, 'rewardId')}`
    const scenarioKey =
      type === 'resolveReward' && Object.hasOwn(scenario.actions, rewardKey)
        ? rewardKey
        : key
    const response = Object.hasOwn(scenario.actions, scenarioKey)
      ? scenario.actions[scenarioKey]
      : undefined
    if (response && 'reason' in response) {
      return HttpResponse.json(
        {
          error: {
            ...eventMinimumNotMetFixture.error,
            ...(response.reason === 'rewardDoesNotFit' && {
              message: 'O lote não libera espaço para a recompensa.',
            }),
            details: response,
          },
        },
        { status: 409 },
      )
    }
    if (response) return HttpResponse.json({ ...response, id: partyId })
  }
  if (
    partyId === partyEventConsumableFixture.id &&
    type === 'prepare' &&
    field(body, 'operation') === 'activate'
  ) {
    return HttpResponse.json(partyEventConsumableUsedFixture)
  }
  if (
    type === 'payEventRequirement' &&
    field(body, 'requirementId') === 'discard'
  ) {
    if (
      (partyId === partyEventRandomDiscardFixture.id ||
        partyId === partyEventRandomDiscardPartialFixture.id) &&
      field(body, 'payment') !== undefined
    ) {
      return HttpResponse.json(
        {
          error: {
            ...eventMinimumNotMetFixture.error,
            details: { reason: 'paymentInvalid' },
          },
        },
        { status: 409 },
      )
    }
    if (partyId === partyEventRandomDiscardFixture.id) {
      return HttpResponse.json({
        ...partyEventRandomDiscardPartialFixture,
        id: partyId,
      })
    }
    if (partyId === partyEventRandomDiscardPartialFixture.id) {
      return HttpResponse.json(eventMinimumNotMetFixture, { status: 409 })
    }
  }
  if (partyId === partyScavengeWithoutSpaceFixture.id) {
    if (type === 'scavenge')
      return HttpResponse.json(partyScavengePendingFixture)
    if (type === 'resolveReward' && field(body, 'choice') === 'leave') {
      return HttpResponse.json(partyScavengeLeftFixture)
    }
    if (type === 'resolveReward' && field(body, 'choice') === 'keep') {
      const discard = field(body, 'discard')
      if (Array.isArray(discard) && discard.length > 0)
        return HttpResponse.json(partyScavengeKeptFixture)
      return HttpResponse.json(
        {
          error: {
            ...eventMinimumNotMetFixture.error,
            message: 'O lote não libera espaço para a recompensa.',
            details: { reason: 'rewardDoesNotFit' },
          },
        },
        { status: 409 },
      )
    }
  }
  if (
    partyId === partyRandomEventReadyFixture.id ||
    partyId === partyPartialEventFixture.id
  ) {
    if (type === 'startEvent')
      return HttpResponse.json(partyAnticipationFixture)
    if (type === 'revealEvent') return HttpResponse.json(partyEncounterFixture)
    if (type === 'escapeEvent')
      return HttpResponse.json({
        ...partyEventEscapeFailedFixture,
        id: partyId,
      })
    if (type === 'payEventRequirement') {
      const cards = field(field(body, 'payment'), 'handCards')
      if (Array.isArray(cards) && cards.length === 1 && cards[0] === 'h2') {
        return HttpResponse.json({ ...partyPartialEventFixture, id: partyId })
      }
      if (Array.isArray(cards) && cards.length === 1 && cards[0] === 'h1') {
        return HttpResponse.json({ ...partyEventSuccessFixture, id: partyId })
      }
    }
    if (type === 'giveUpEvent')
      return HttpResponse.json({ ...partyEventSetbackFixture, id: partyId })
  }
  if (type === 'endTurn')
    return HttpResponse.json(withAvatar(partyNextRoundFixture))
  if (
    type !== 'move' &&
    type !== 'recover' &&
    type !== 'adjustDeck' &&
    type !== 'prepare' &&
    type !== 'scavenge' &&
    type !== 'useVault' &&
    type !== 'visitMarket' &&
    type !== 'visitBlacksmith' &&
    type !== 'artificerWorkshop'
  ) {
    return HttpResponse.json(actionInvalidUnknownActionFixture, { status: 400 })
  }
  const option = field(body, 'option')
  if (type === 'recover' && !recoverOptions.includes(option)) {
    return HttpResponse.json(actionInvalidUnknownOptionFixture, { status: 400 })
  }
  const operations = field(body, 'operations')
  if (
    (type === 'useVault' ||
      type === 'visitMarket' ||
      type === 'visitBlacksmith' ||
      type === 'artificerWorkshop') &&
    Array.isArray(operations) &&
    operations.length === 0
  ) {
    return HttpResponse.json(actionInvalidOperationsLengthFixture, {
      status: 400,
    })
  }
  if (type === 'visitMarket') {
    const malformed = marketFormatScenario(operations)
    if (malformed) return malformed
  }
  if (type === 'visitBlacksmith' || type === 'artificerWorkshop') {
    const malformed = blacksmithFormatScenario(operations)
    if (malformed) return malformed
    const list: unknown[] = Array.isArray(operations) ? operations : []
    const index = list.findIndex(
      (item) => field(item, 'operation') === 'realign',
    )
    if (
      index >= 0 &&
      (type === 'visitBlacksmith' || partyId === partyArtificerFixture.id)
    ) {
      const refuse = (reason: string) =>
        HttpResponse.json(
          blacksmithRefusalFixture({ reason, operationIndex: index }),
          { status: 409 },
        )
      if (type === 'artificerWorkshop') return refuse('realignNotAvailable')
      const op = list[index]
      const slot = field(field(op, 'target'), 'inventorySlotIndex')
      if (slot === 1 || partyId === partyBlacksmithFixture.id)
        return refuse('notRealignable')
      if (
        partyId === 'party-realinhar-sucesso' ||
        (partyId === 'party-realinhar-falha' && slot !== 2)
      )
        return refuse('alreadyRealigned')
      if (field(op, 'modifierIndex') !== 1)
        return refuse('modifierIndexInvalid')
      if (partyId === 'party-realinhar-falha')
        return HttpResponse.json(realignFailure)
      if (partyId === 'party-realinhar-quebra' && index === 1)
        return HttpResponse.json(realignSkipped)
      return HttpResponse.json(index === 0 ? realignOnly : realignSuccess)
    }
  }
  if (
    partyId === techniquePartyFixture.id &&
    type === 'prepare' &&
    field(body, 'operation') === 'useClassTechnique'
  )
    return techniqueScenario(
      techniquePartyFixture,
      field(body, 'discardCopyIds'),
    )
  if (
    type === 'prepare' &&
    partyId === partyBlacksmithFixture.id &&
    field(body, 'operation') === 'unequip'
  )
    return HttpResponse.json(partyBlacksmithSaleFixture)
  if (type === 'prepare') return prepareScenario(body)
  if (partyId === partyNoPointsFixture.id) {
    return HttpResponse.json(actionNoActionPointsFixture, { status: 409 })
  }
  if (type === 'recover') return recoverScenario(option)
  if (type === 'adjustDeck') return adjustDeckScenario(field(body, 'build'))
  if (type === 'scavenge') {
    return field(body, 'cardId') === 'fixture.silver-fish'
      ? HttpResponse.json(partyScavengedFixture)
      : HttpResponse.json(actionNotScavengeableFixture, { status: 409 })
  }
  if (type === 'useVault') return vaultBatchScenario(operations)
  if (type === 'visitMarket') return marketScenario(operations)
  if (type === 'artificerWorkshop')
    return partyId === partyArtificerFixture.id
      ? HttpResponse.json(partyArtificerWorkshopFixture)
      : HttpResponse.json(
          blacksmithRefusalFixture({ reason: 'artificerInactive' }),
          { status: 409 },
        )
  if (type === 'visitBlacksmith') return blacksmithScenario(operations)
  switch (field(body, 'zoneId')) {
    case 'fixture.stone-bend':
      return HttpResponse.json(withAvatar(partyMovedToStoneBendFixture))
    case 'fixture.whispering-grove':
      return HttpResponse.json(withAvatar(partyMovedToGroveFixture))
    case 'fixture.gray-harbor':
      return HttpResponse.json(withAvatar(partyInSessionFixture))
    case 'fixture.old-mine':
      return HttpResponse.json(actionNotAllowedFixture, { status: 409 })
    default:
      return HttpResponse.json(actionInvalidZoneNotInMapFixture, {
        status: 400,
      })
  }
}

/** FEAT-53: recusas de formato e de mão do contrato; duas cartas da mão → a resposta pronta. */
function techniqueScenario(party: Party, copyIds: unknown): Response {
  const ids: unknown[] = Array.isArray(copyIds) ? copyIds : []
  const { player } = party.members[0]!
  const invalid = (at: string, reason: string) =>
    HttpResponse.json(marketInvalidFixture(at, reason), { status: 400 })
  const repeated = ids.findIndex((id, i) => ids.indexOf(id) !== i)
  if (repeated !== -1)
    return invalid(`discardCopyIds.${repeated}`, 'duplicateCard')
  if (ids.length !== player.classTechniques[0]!.discardCount)
    return invalid('discardCopyIds', 'wrongCardCount')
  if (!ids.every((id) => player.handCopies.some(({ copyId }) => copyId === id)))
    return actionDenied('notInHand')
  return HttpResponse.json(techniqueUsedFixture(party, ids))
}

/**
 * `prepare`: tabela dos cenários do contrato pelo `cardId` ou `slot` do pedido
 * (D-58 item 4). Gratuita: não olha os pontos; sem estado nem conferência de
 * Pico, classe, escudo ou espaço (Princípio 3).
 */
function prepareScenario(body: unknown): Response {
  const refuse = (
    reason: Parameters<typeof actionPrepareNotAllowedFixture>[0],
  ) =>
    HttpResponse.json(actionPrepareNotAllowedFixture(reason), { status: 409 })
  switch (field(body, 'operation')) {
    case 'openBooster':
      switch (field(body, 'cardId')) {
        case 'fixture.booster':
          return HttpResponse.json(partyBoosterOpenedFixture)
        case 'fixture.healing-potion':
          return HttpResponse.json(
            marketRefusalFixture({
              reason: 'notBooster',
              cardId: 'fixture.healing-potion',
            }),
            { status: 409 },
          )
        default:
          return refuse('notInInventory')
      }
    case 'activate':
      switch (field(body, 'cardId')) {
        case 'fixture.healing-potion':
          return HttpResponse.json(partyPotionActivatedFixture)
        case 'fixture.strength-tonic':
          return HttpResponse.json(partyTonicActivatedFixture)
        case 'fixture.strength-enhanced':
          return HttpResponse.json(partyHandEffectActivatedFixture)
        default:
          return HttpResponse.json(
            {
              error: {
                code: 'ACTION_NOT_ALLOWED',
                message: 'Este efeito ainda não pode ser ativado.',
                details: { reason: 'notActivatableYet' },
              },
            },
            { status: 409 },
          )
      }
    case 'equip':
      switch (field(body, 'cardId')) {
        case 'fixture.blade-of-dusk':
          return HttpResponse.json(partyBladeEquippedFixture)
        case 'fixture.oak-shield':
          return refuse('shieldBlocked')
        case 'fixture.iron-helm':
          return refuse('peakRequirementNotMet')
        case 'fixture.arcane-wand':
          return refuse('classRestricted')
        case 'fixture.healing-potion':
          return refuse('notEquipment')
        default:
          return refuse('notInInventory')
      }
    case 'unequip':
      return field(body, 'slot') === 'weapon'
        ? HttpResponse.json(partyBladeUnequippedFixture)
        : refuse('slotEmpty')
    default:
      return HttpResponse.json(actionInvalidUnknownOperationFixture, {
        status: 400,
      })
  }
}

/**
 * `useVault`: tabela dos cenários do contrato (D-59 item 6). Lote com um
 * `take` de 5 → a recusa fixa do cenário (`notInVault`, `operationIndex` 1);
 * qualquer outro → o `Party` do lote de exemplo. Sem simular o lote.
 */
function vaultBatchScenario(operations: unknown): Response {
  if (
    Array.isArray(operations) &&
    operations.some((item) => field(item, 'operation') === 'openBooster')
  )
    return HttpResponse.json(partyVaultBoosterOpenedFixture)
  const takesFive =
    Array.isArray(operations) &&
    operations.some(
      (item) =>
        field(item, 'operation') === 'take' && field(item, 'quantity') === 5,
    )
  return takesFive
    ? HttpResponse.json(actionNotInVaultFixture, { status: 409 })
    : HttpResponse.json(partyVaultUsedFixture)
}

/**
 * `visitMarket`, formato (cenário "Formato" do CONTRATO §3 FEAT-16): a
 * primeira operação fora do formato responde o `400` do cenário.
 */
function marketFormatScenario(operations: unknown): Response | undefined {
  if (!Array.isArray(operations)) return undefined
  const known = ['buyStock', 'buyBooster', 'buySingle', 'sell', 'buyExpansion']
  for (const [index, item] of operations.entries()) {
    const invalid = (key: string, reason: string) =>
      HttpResponse.json(
        marketInvalidFixture(`operations.${index}.${key}`, reason),
        { status: 400 },
      )
    const operation = field(item, 'operation')
    if (!known.includes(String(operation)))
      return invalid('operation', 'unknownOperation')
    const slotIndex = field(item, 'slotIndex')
    if (
      operation === 'buySingle' &&
      (typeof slotIndex !== 'number' ||
        !Number.isInteger(slotIndex) ||
        slotIndex < 0)
    )
      return invalid('slotIndex', 'notNonNegativeInteger')
    const source = field(item, 'source')
    if (
      operation === 'sell' &&
      source !== 'inventory' &&
      source !== 'tcgFolder'
    )
      return invalid('source', 'unknownOption')
  }
  return undefined
}

/**
 * `visitMarket`: tabela dos cenários do CONTRATO §3 FEAT-16 pela primeira
 * operação que casa (D-62 item 5). Sem estado nem simulação do lote: preço,
 * ouro e espaço não são conferidos aqui; qualquer outro lote devolve o
 * `Party` do cenário "Estoque e lote".
 */
function marketScenario(operations: unknown): Response {
  const list: unknown[] = Array.isArray(operations) ? operations : []
  const refuse = (reason: string, operationIndex: number, cardId?: string) =>
    HttpResponse.json(
      marketRefusalFixture({
        reason,
        ...(cardId !== undefined && { cardId }),
        operationIndex,
      }),
      { status: 409 },
    )
  if (list.filter((item) => field(item, 'operation') === 'sell').length > 1)
    return HttpResponse.json(partyMarketSaleFixture)
  if (
    list.length > 1 &&
    list.every((item) => field(item, 'expansion') === 'vaultSlots')
  )
    return refuse('notEnoughGold', 1)
  for (const [index, item] of list.entries()) {
    const operation = field(item, 'operation')
    const cardId = field(item, 'cardId')
    const slotIndex = field(item, 'slotIndex')
    if (operation === 'buyStock' && cardId === 'fixture.pickaxe')
      return refuse('notInMarketStock', index, cardId)
    if (
      operation === 'buyStock' &&
      cardId === 'fixture.healing-potion' &&
      index > 0 &&
      field(list[0], 'operation') === 'buyBooster'
    )
      return refuse('notEnoughGold', index, cardId)
    if (operation === 'buySingle' && slotIndex === 4)
      return refuse('showcaseSlotNotFound', index)
    if (operation === 'buySingle' && slotIndex === 3)
      return refuse('showcaseSlotEmpty', index)
    if (
      operation === 'sell' &&
      cardId === 'fixture.arrows' &&
      field(item, 'quantity') === 15
    )
      return refuse('notLotMultiple', index, cardId)
    if (operation === 'sell' && cardId === 'fixture.lucky-coin')
      return HttpResponse.json(partyMarketGoldLostFixture)
    if (operation === 'buyExpansion') {
      const expansion = field(item, 'expansion')
      if (expansion === 'purse')
        return HttpResponse.json(partyMarketPurseFixture)
      if (expansion === 'vaultGold') return refuse('notEnoughGold', index)
    }
  }
  return HttpResponse.json(partyMarketArrowsFixture)
}

/**
 * `visitBlacksmith` e `artificerWorkshop`, formato (cenário "Formato" do
 * CONTRATO §3 FEAT-17): a primeira operação fora do formato responde o `400`.
 */
function blacksmithFormatScenario(operations: unknown): Response | undefined {
  if (!Array.isArray(operations)) return undefined
  const known = ['repair', 'refine', 'realign', 'enchant', 'craft']
  for (const [index, item] of operations.entries()) {
    const invalid = (key: string, reason: string) =>
      HttpResponse.json(
        marketInvalidFixture(`operations.${index}.${key}`, reason),
        { status: 400 },
      )
    const operation = field(item, 'operation')
    if (!known.includes(String(operation)))
      return invalid('operation', 'unknownOperation')
    const modifier = field(item, 'modifierIndex')
    if (operation === 'realign' && modifier === undefined)
      return invalid('modifierIndex', 'required')
    if (
      operation === 'realign' &&
      (typeof modifier !== 'number' ||
        !Number.isInteger(modifier) ||
        modifier < 0)
    )
      return invalid('modifierIndex', 'notNonNegativeInteger')
    const location = field(field(item, 'target'), 'location')
    if (
      operation !== 'craft' &&
      location !== 'equipment' &&
      location !== 'inventory'
    )
      return invalid('target.location', 'unknownOption')
    const slotIndex = field(item, 'inventorySlotIndex')
    if (
      operation === 'craft' &&
      (typeof slotIndex !== 'number' ||
        !Number.isInteger(slotIndex) ||
        slotIndex < 0)
    )
      return invalid('inventorySlotIndex', 'notNonNegativeInteger')
  }
  return undefined
}

/**
 * `visitBlacksmith`: tabela dos cenários do CONTRATO §3 FEAT-17 pela forma do
 * lote (D-63 item 6). Sem estado nem simulação: com `enchant` → "Lote com
 * falha e quebra"; dois consertos → `notBroken` na operação 1; um refino só →
 * `equipmentBroken` ("Lote recusado"); conserto → "Consertar"; `craft` do
 * slot 2 (o Projeto do grupo do ferreiro) → "Criar", de outro → `recipeMissing`.
 * Qualquer outro lote devolve o "Lote com falha e quebra".
 */
function blacksmithScenario(operations: unknown): Response {
  const list: unknown[] = Array.isArray(operations) ? operations : []
  const refuse = (reason: string, operationIndex: number) =>
    HttpResponse.json(blacksmithRefusalFixture({ reason, operationIndex }), {
      status: 409,
    })
  const kinds = list.map((item) => field(item, 'operation'))
  if (kinds.includes('enchant'))
    return HttpResponse.json(partyBlacksmithBatchFixture)
  if (kinds.length === 2 && kinds.every((kind) => kind === 'repair'))
    return refuse('notBroken', 1)
  if (kinds.length === 1 && kinds[0] === 'refine')
    return refuse('equipmentBroken', 0)
  if (kinds[0] === 'repair')
    return HttpResponse.json(partyBlacksmithRepairedFixture)
  const craftIndex = kinds.indexOf('craft')
  if (craftIndex >= 0)
    return field(list[craftIndex], 'inventorySlotIndex') === 2
      ? HttpResponse.json(partyBlacksmithCraftedFixture)
      : refuse('recipeMissing', craftIndex)
  return HttpResponse.json(partyBlacksmithBatchFixture)
}

/**
 * POST /lab/parties/:partyId/members/:memberId/grants: tabela dos cenários do
 * contrato (D-58 item 4), na ordem do contrato: membro, corpo, carta.
 */
async function labGrantScenario(
  partyId: unknown,
  memberId: unknown,
  request: Request,
): Promise<Response> {
  if (memberId !== partyCreatedFixture.members[0].id) {
    return HttpResponse.json(memberNotFoundFixture, { status: 404 })
  }
  const body = await jsonBody(request)
  if (
    field(body, 'type') === 'card' &&
    field(body, 'cardId') === 'fixture.shard'
  ) {
    const quantity = field(body, 'quantity')
    if (
      typeof quantity === 'number' &&
      Number.isInteger(quantity) &&
      quantity > 0
    ) {
      return HttpResponse.json(
        grantCompletionShard(
          completionParty(partyId) ?? partyInSessionFixture,
          quantity,
        ),
      )
    }
  }
  const mount = mountGrant(partyId, body)
  if (mount) return mount
  if (field(body, 'type') === 'gold') {
    return HttpResponse.json(partyGrantedGoldFixture)
  }
  switch (field(body, 'cardId')) {
    case 'fixture.gray-harbor':
      return HttpResponse.json(labGrantNotGrantableFixture, { status: 400 })
    case 'fixture.nope':
      return HttpResponse.json(catalogCardNotFoundFixture, { status: 404 })
    case 'fixture.fishing-rod':
      return HttpResponse.json(partyFishingRodGrantedFixture)
    default:
      return HttpResponse.json(partyGrantedCardFixture)
  }
}

/**
 * POST /lab/ai-simulations (CONTRATO FEAT-24): escolhe a fixture do cenário
 * pelo pedido, sem simular nem validar. `seed: 1` representa o cenário com
 * `aiSimulationMaxRounds: 1` (nenhuma execução conclui).
 */
function aiSimulationScenario(body: unknown): Response {
  if (field(body, 'dimensionCardId') === undefined)
    return HttpResponse.json(aiSimulationRequiredFixture, { status: 400 })
  if (field(body, 'aiCount') === 0)
    return HttpResponse.json(aiSimulationInvalidFixture, { status: 400 })
  if (field(body, 'dimensionCardId') === 'fixture.nope')
    return HttpResponse.json(catalogCardNotFoundFixture, { status: 404 })
  if (field(body, 'seed') === 1)
    return HttpResponse.json(aiSimulationNoCompletionReportFixture)
  return HttpResponse.json(aiSimulationReportFixture)
}

/** Opções do `recover` no contrato (o 400 vem antes do `noActionPoints`). */
const recoverOptions: unknown[] = [
  'drawToHand',
  'shuffleHand',
  'shuffleDiscard',
  'none',
]

/** `recover`: um `Party` pronto por opção (CONTRATO §3 FEAT-09, D-57). */
function recoverScenario(option: unknown): Response {
  switch (option) {
    case 'drawToHand':
      return HttpResponse.json(partyRecoveredDrawFixture)
    case 'shuffleHand':
      return HttpResponse.json(partyRecoveredShuffleHandFixture)
    case 'shuffleDiscard':
      return HttpResponse.json(partyRecoveredShuffleDiscardFixture)
    case 'none':
      return HttpResponse.json(partyRecoveredNoneFixture)
    default:
      return HttpResponse.json(actionInvalidUnknownOptionFixture, {
        status: 400,
      })
  }
}

/** Build enviada como texto comparável (`cardId:copies`, na ordem enviada). */
function buildKey(build: unknown): string {
  return Array.isArray(build)
    ? build
        .map(
          (item) =>
            `${String(field(item, 'cardId'))}:${String(field(item, 'copies'))}`,
        )
        .join(',')
    : ''
}

const strengthBasic = 'fixture.strength-basic'
const enduranceBasic = 'fixture.endurance-basic'
const dexterityBasic = 'fixture.dexterity-basic'

/**
 * `adjustDeck`: tabela das builds dos cenários do contrato, pela build enviada
 * exatamente; qualquer outra recebe o `Party` ajustado sem mudança (D-57 item
 * 6). Nenhuma conferência de mínimo, posse ou pasta (Princípio 3).
 */
function adjustDeckScenario(build: unknown): Response {
  switch (buildKey(build)) {
    case `${enduranceBasic}:30,${strengthBasic}:29`:
      return HttpResponse.json(actionBuildBelowMinimumFixture, { status: 409 })
    case `${enduranceBasic}:30,${strengthBasic}:31`:
      return HttpResponse.json(actionNotOwnedFixture(strengthBasic), {
        status: 409,
      })
    case `${enduranceBasic}:30,${strengthBasic}:30,${dexterityBasic}:1`:
      return HttpResponse.json(actionNotOwnedFixture(dexterityBasic), {
        status: 409,
      })
    default:
      return HttpResponse.json(partyDeckAdjustedFixture)
  }
}

/** GET /catalog/cards/:cardId: as cartas da `fixture`; qualquer outra é 404. */
function catalogCardScenario(cardId: string): Response {
  const quest = questEditorCard(cardId)
  if (quest?.status === 'published') return HttpResponse.json(quest.card)
  const card =
    cardId === executableCombatCardFixture.id
      ? executableCombatCardFixture
      : cardId === runeAxeFixture.id
        ? runeAxeFixture
        : cardId === combatWithoutBadOutcomeCardFixture.id
          ? combatWithoutBadOutcomeCardFixture
          : cardId === respawnTownFixture.id
            ? respawnTownFixture
            : [
                ...fixtureCardsFixture,
                ...attributeBuildCards,
                strengthEnhancedFixture,
                wisdomBasicFixture,
                luckBasicFixture,
                bossDimensionFixture,
                escapableBossDimensionFixture,
                nextDimensionFixture,
              ].find((entry) => entry.id === cardId)
  return card === undefined
    ? HttpResponse.json(catalogCardNotFoundFixture, { status: 404 })
    : HttpResponse.json(card)
}

/** Rotas de um grupo: o grupo de exemplo responde, qualquer outro é 404. */
function knownParty(
  partyId: unknown,
  ok: () => Response | Promise<Response>,
): Response | Promise<Response> {
  return tradeParty(partyId) !== undefined ||
    groupCombatParty(partyId) !== undefined ||
    completionParty(partyId) !== undefined ||
    questParty(partyId) !== undefined ||
    mountParty(partyId) !== undefined ||
    effectChoiceParty(partyId) !== undefined ||
    knockoutParty(partyId) !== undefined ||
    combatScenario(partyId) !== undefined ||
    eventScenario(partyId) !== undefined ||
    partyId === partyCreatedFixture.id ||
    partyId === partyNoPointsFixture.id ||
    partyId === partyGearInSessionFixture.id ||
    partyId === partyWithBoosterFixture.id ||
    realignParties.some((p) => p.id === partyId) ||
    partyId === partyBlacksmithFixture.id ||
    partyId === partyArtificerFixture.id ||
    partyId === partyFishingRodInSessionFixture.id ||
    partyId === partyEffectsReadyFixture.id ||
    partyId === techniquePartyFixture.id ||
    partyId === partyHandEffectReadyFixture.id ||
    partyId === partyRandomEventReadyFixture.id ||
    partyId === partyScavengeWithoutSpaceFixture.id ||
    partyId === partyEventConsumableFixture.id ||
    partyId === partyEventRandomDiscardFixture.id ||
    partyId === partyEventRandomDiscardPartialFixture.id
    ? ok()
    : HttpResponse.json(partyNotFoundFixture, { status: 404 })
}

/** Como `knownParty`, mais os grupos respondidos fora dele. */
function playedParty(
  partyId: unknown,
  ok: () => Response,
): Response | Promise<Response> {
  return attributeBuildParty(partyId) !== undefined ||
    helperParty(partyId) !== undefined ||
    partyId === helperPresentationId
    ? ok()
    : knownParty(partyId, ok)
}

function eventScenario(partyId: unknown) {
  if (typeof partyId === 'string' && Object.hasOwn(eventScenarios, partyId)) {
    return eventScenarios[partyId]
  }
}

function eventScenarioParty(partyId: unknown) {
  const scenario = eventScenario(partyId)
  if (scenario) return { ...scenario.party, id: partyId }
}

/** Lê o corpo JSON do pedido como `unknown` (inválido → `undefined`). */
async function jsonBody(request: Request): Promise<unknown> {
  return request.json().catch(() => undefined)
}

function field(body: unknown, key: string): unknown {
  return typeof body === 'object' && body !== null && key in body
    ? (body as Record<string, unknown>)[key]
    : undefined
}

const progressionConfigLimits = {
  realignGold: labConfigDefaultsFixture.limits.realignGold,
  realignThreshold: labConfigDefaultsFixture.limits.realignThreshold,
  minPlayers: labConfigDefaultsFixture.limits.minPlayers,
  maxPlayers: labConfigDefaultsFixture.limits.maxPlayers,
  ...knockoutConfigLimits,
  ...questConfigLimits,
  aiPriorityTolerancePercent:
    labConfigDefaultsFixture.limits.aiPriorityTolerancePercent,
  bossPeakGain: labConfigDefaultsFixture.limits.bossPeakGain,
  dimensionCompletionPeakGain:
    labConfigDefaultsFixture.limits.dimensionCompletionPeakGain,
}

let progressionLabValues: Partial<GameConfigValues> = {}

function questParty(id: unknown, status?: 'idle' | 'inSession') {
  return getQuestScenario(id, progressionLabValues, status)
}

function progressionLabConfig() {
  return {
    ...labConfigDefaultsFixture,
    values: { ...labConfigDefaultsFixture.values, ...progressionLabValues },
  }
}

/** FEAT-46: só o formato do contrato; as recusas têm o campo e o motivo de lá. */
function enemyPriorityRefusals(
  key: 'enemyAbilityPriorities' | 'enemyTargetPriorities',
  issues: readonly z.core.$ZodIssue[],
) {
  return issues.flatMap((issue) =>
    issue.code === 'unrecognized_keys'
      ? issue.keys.map((profile) => ({
          field: `${key}.${profile}`,
          reason: 'unknownKey',
        }))
      : [
          {
            field: [key, ...issue.path.slice(0, 1)].join('.'),
            reason: 'outOfRange',
          },
        ],
  )
}

function patchProgressionLabConfig(body: unknown) {
  const patch: Partial<GameConfigValues> = {}
  const fields = []
  const priorities = field(body, 'aiPlayerPriorities')
  if (priorities !== undefined) {
    const parsed = aiPlayerPrioritiesSchema.safeParse(priorities)
    if (parsed.success) patch.aiPlayerPriorities = parsed.data
    else
      fields.push({ field: 'aiPlayerPriorities', reason: 'invalidPriorities' })
  }
  for (const key of [
    'enemyAbilityPriorities',
    'enemyTargetPriorities',
  ] as const) {
    const lists = field(body, key)
    if (lists === undefined) continue
    const parsed = gameConfigValuesSchema.shape[key].safeParse(lists)
    if (parsed.success) Object.assign(patch, { [key]: parsed.data })
    else fields.push(...enemyPriorityRefusals(key, parsed.error.issues))
  }
  for (const key of Object.keys(
    progressionConfigLimits,
  ) as (keyof typeof progressionConfigLimits)[]) {
    const value = field(body, key)
    if (value === undefined) continue
    const { min, max } = progressionConfigLimits[key]
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      fields.push({ field: key, reason: 'notInteger' })
    } else if (value < min || value > max) {
      fields.push({ field: key, reason: 'outOfRange' })
    } else {
      patch[key] = value
    }
  }
  const current = progressionLabConfig().values
  if (
    (patch.minPlayers ?? current.minPlayers) >
    (patch.maxPlayers ?? current.maxPlayers)
  ) {
    fields.push(
      { field: 'minPlayers', reason: 'minAboveMax' },
      { field: 'maxPlayers', reason: 'minAboveMax' },
    )
  }
  if (fields.length)
    return HttpResponse.json(
      {
        error: {
          code: 'LAB_CONFIG_INVALID',
          message: 'Configuração do laboratório inválida.',
          details: { fields },
        },
      },
      { status: 400 },
    )
  if (Object.keys(patch).length) {
    progressionLabValues = { ...progressionLabValues, ...patch }
    return HttpResponse.json(progressionLabConfig())
  }
}

const notFound = {
  collection: () =>
    HttpResponse.json(collectionNotFoundFixture, { status: 404 }),
  card: () => HttpResponse.json(cardNotFoundFixture, { status: 404 }),
  class: () => HttpResponse.json(classNotFoundFixture, { status: 404 }),
}

/** Coleções que o editor conhece nos cenários (D-40). */
const editorCollections: Record<string, EditorCollection> = {
  fixture: fixtureCollectionFixture,
  bosque: bosqueRenamedFixture,
}

/** Cartas que o editor conhece nos cenários (D-40). */
const editorCards: Record<string, EditorCard> = Object.fromEntries(
  [
    ...fixtureEditorCardsFixture,
    legacyEventDeckDraftFixture,
    forcaDraftFixture,
    forcaBrutaRenamedFixture,
    forcaBrutaCopyFixture,
    // FEAT-42: só o GET da carta o devolve; fora da lista da coleção.
    { status: 'published' as const, card: runeAxeFixture },
  ].map((entry) => [entry.card.id, entry]),
)
const createdServiceCards = new Set<string>()

export function resetCreatedServiceCards() {
  for (const id of createdServiceCards) delete editorCards[id]
  createdServiceCards.clear()
  for (const entry of fixtureEditorCardsFixture) {
    if (entry.card.type === 'zone') editorCards[entry.card.id] = entry
  }
}

/** Classes que o editor conhece nos cenários (FEAT-06, D-40). */
const editorClasses: Record<string, EditorClass> = Object.fromEntries(
  [...fixtureEditorClassesFixture, mageDraftFixture].map((entry) => [
    entry.classDefinition.playerClass,
    entry,
  ]),
)

/** GET …/:collectionId/classes: listas prontas por coleção. */
const editorClassLists: Record<string, EditorClassSummary[]> = {
  fixture: fixtureClassSummariesFixture,
  bosque: bosqueClassSummariesFixture,
}

/** POST …/:collectionId/classes: `playerClass` já existente → 409. */
async function createClassScenario(
  collectionId: string,
  request: Request,
): Promise<Response> {
  if (!Object.hasOwn(editorCollections, collectionId))
    return notFound.collection()
  const playerClass = field(await jsonBody(request), 'playerClass')
  if (playerClass === 'warrior' || playerClass === 'rogue') {
    return HttpResponse.json(classIdTakenFixture, { status: 409 })
  }
  return HttpResponse.json(mageDraftFixture, { status: 201 })
}

/** PUT /lab/content/classes/:playerClass: publicada com outro id → 409. */
async function saveClassScenario(
  playerClass: string,
  request: Request,
): Promise<Response> {
  if (!Object.hasOwn(editorClasses, playerClass)) return notFound.class()
  const current = editorClasses[playerClass]
  const renamed = field(await jsonBody(request), 'playerClass') !== playerClass
  if (current.status === 'published' && renamed) {
    return HttpResponse.json(contentLockedFixture, { status: 409 })
  }
  return HttpResponse.json(current)
}

function knownClass(
  playerClass: unknown,
  ok: (playerClass: string) => Response,
): Response {
  return typeof playerClass === 'string' &&
    Object.hasOwn(editorClasses, playerClass)
    ? ok(playerClass)
    : notFound.class()
}

/** POST /lab/content/collections: erro só nos corpos dos cenários. */
async function createCollectionScenario(request: Request): Promise<Response> {
  const id = field(await jsonBody(request), 'id')
  if (id === 'Bosque X') {
    return HttpResponse.json(collectionInvalidFixture, { status: 400 })
  }
  if (id === 'fixture') {
    return HttpResponse.json(collectionIdTakenFixture, { status: 409 })
  }
  return HttpResponse.json(bosqueCollectionFixture, { status: 201 })
}

/** GET …/:collectionId/cards: listas prontas pelo pedido, sem filtrar. */
function editorCardsScenario(collectionId: string, url: URL): Response {
  const type = url.searchParams.get('type')
  const status = url.searchParams.get('status')
  if (type !== null && !cardTypeSchema.safeParse(type).success) {
    return HttpResponse.json(unknownCardTypeFixture, { status: 400 })
  }
  if (url.searchParams.get('rarity') === 'mythic') {
    return HttpResponse.json(unknownFilterValueFixture, { status: 400 })
  }
  const registered = [...createdServiceCards]
    .map((id) => editorCards[id])
    .filter(
      ({ card, status: cardStatus }) =>
        card.collectionId === collectionId &&
        (type === null || card.type === type) &&
        (status === null || cardStatus === status),
    )
  if (collectionId === 'fixture') {
    const quests = questEditorCards().filter(
      (entry) =>
        entry.card.collectionId === collectionId &&
        (!status || entry.status === status),
    )
    if (type === 'zoneQuest') return HttpResponse.json(quests)
    const fixtures = fixtureEditorListFixture.map((entry) =>
      entry.card.type === 'zone' ? editorCards[entry.card.id] : entry,
    )
    return HttpResponse.json(
      type
        ? [
            ...fixtures.filter((entry) => entry.card.type === type),
            ...registered,
          ]
        : [...fixtures, ...quests, ...registered],
    )
  }
  if (collectionId === 'bosque') {
    return HttpResponse.json([
      ...(status === 'draft'
        ? bosqueCardsDraftFixture
        : bosqueCardsSearchFixture),
      ...registered,
    ])
  }
  return notFound.collection()
}

/** POST …/:collectionId/cards: "forca-sorte" é o cenário de erro. */
async function createCardScenario(
  collectionId: string,
  request: Request,
): Promise<Response> {
  if (!Object.hasOwn(editorCollections, collectionId))
    return notFound.collection()
  const body = resolveCardAbilities(await jsonBody(request))
  if (field(body, 'type') === 'zoneQuest')
    return saveQuestEditorCard(collectionId, body)
  if (field(body, 'slug') === 'forca-sorte') {
    return HttpResponse.json(forcaSorteInvalidFixture, { status: 400 })
  }
  const type = field(body, 'type')
  if (type === 'item' || type === 'mount' || type === 'zone') {
    const id = `${collectionId}.${String(field(body, 'slug'))}`
    if (Object.hasOwn(editorCards, id) || questEditorCard(id))
      return HttpResponse.json(cardIdTakenFixture, { status: 409 })
    const card = cardSchema.safeParse({
      ...(typeof body === 'object' && body !== null ? body : {}),
      id,
      collectionId,
    })
    if (card.success) {
      const entry = { status: 'draft', card: card.data } as const
      editorCards[id] = entry
      createdServiceCards.add(id)
      return HttpResponse.json(entry, { status: 201 })
    }
  }
  return HttpResponse.json(forcaDraftFixture, { status: 201 })
}

/** PUT /lab/content/cards/:cardId: cenários de renomear e de publicada. */
async function saveCardScenario(
  cardId: string,
  request: Request,
): Promise<Response> {
  const quest = questEditorCard(cardId)
  if (quest)
    return saveQuestEditorCard(
      quest.card.collectionId,
      resolveCardAbilities(await jsonBody(request)),
      cardId,
    )
  const current = editorCards[cardId]
  if (current === undefined) return notFound.card()
  const body = resolveCardAbilities(await jsonBody(request))
  // FEAT-35: cenários de arte por tabela (id da imagem no pedido).
  const artAssetId = field(body, 'artAssetId')
  if (artAssetId === 'nope.png')
    return HttpResponse.json(artAssetMissingFixture, { status: 400 })
  if (
    cardId === bladeOfDuskArtFixture.card.id &&
    artAssetId === bladeOfDuskArtFixture.card.artAssetId
  )
    return HttpResponse.json(bladeOfDuskArtFixture)
  const completion = field(body, 'completion')
  if (
    current.card.type === 'dimension' &&
    field(completion, 'zoneTitle') === 'Nenhuma'
  ) {
    return HttpResponse.json(
      {
        error: {
          code: 'CONTENT_INVALID',
          message: 'Conteúdo inválido.',
          details: {
            fields: [
              {
                path: 'completion.zoneTitle',
                message: 'O título da zona de conclusão não existe na coleção.',
              },
            ],
          },
        },
      },
      { status: 400 },
    )
  }
  const requirement = field(completion, 'requirement')
  if (
    current.card.type === 'dimension' &&
    Array.isArray(requirement) &&
    field(requirement[0], 'hint') === 'Dica recusada'
  ) {
    return HttpResponse.json(rawPathsInvalidFixture, { status: 400 })
  }
  if (
    current.card.type === 'mount' ||
    current.card.type === 'dimension' ||
    current.card.type === 'item' ||
    current.card.type === 'equipment' ||
    current.card.type === 'zone' ||
    createdServiceCards.has(cardId)
  ) {
    const updated = cardSchema.safeParse({
      ...current.card,
      ...(typeof body === 'object' && body !== null ? body : {}),
      id: current.card.id,
      collectionId: current.card.collectionId,
    })
    if (updated.success) {
      const entry = { ...current, card: updated.data }
      if (current.card.type === 'zone' || createdServiceCards.has(cardId))
        editorCards[cardId] = entry
      return HttpResponse.json(entry)
    }
  }
  if (cardId === 'bosque.forca')
    return HttpResponse.json(forcaBrutaDraftFixture)
  if (cardId === 'bosque.forca-bruta') {
    if (field(body, 'slug') === 'outra') {
      return HttpResponse.json(contentLockedFixture, { status: 409 })
    }
    return HttpResponse.json(
      field(body, 'name') === 'Força Bruta'
        ? forcaBrutaRenamedFixture
        : forcaBrutaPublishedFixture,
    )
  }
  return HttpResponse.json(current)
}

/** POST /lab/content/import: cenários do contrato pelo corpo e pelo `replace`. */
async function importScenario(request: Request): Promise<Response> {
  const body = await jsonBody(request)
  // Cenário do contrato: corpo `{}` (sem validar outros corpos).
  if (
    typeof body === 'object' &&
    body !== null &&
    Object.keys(body).length === 0
  ) {
    return HttpResponse.json(importInvalidFixture, { status: 400 })
  }
  // FEAT-35: `assets.0.base64` alterado (marcador do cenário).
  const assets = field(body, 'assets')
  if (
    Array.isArray(assets) &&
    field(assets[0], 'base64') === corruptedAssetBase64
  )
    return HttpResponse.json(importAssetInvalidFixture, { status: 400 })
  const replace = new URL(request.url).searchParams.get('replace') === 'true'
  const abilities = field(body, 'abilities')
  if (
    replace &&
    Array.isArray(abilities) &&
    abilities.some(
      (a) =>
        field(a, 'id') === 'fixture.flame-cut' &&
        field(a, 'holder') === 'enemy',
    )
  )
    return HttpResponse.json(
      {
        error: {
          code: 'CONTENT_INVALID',
          message: 'A substituição invalidaria cartas.',
          details: {
            fields: [{ path: 'holder', message: 'Incompatível.' }],
            usedBy: [
              {
                kind: 'card',
                collectionId: 'fixture',
                cardId: 'fixture.sword',
                name: 'Espada Curta',
              },
              {
                kind: 'card',
                collectionId: 'bosque',
                cardId: 'bosque.pony',
                name: 'Pônei de Guerra',
              },
            ],
          },
        },
      },
      { status: 400 },
    )
  const collectionId = field(field(body, 'collection'), 'id')
  if (
    !replace &&
    typeof collectionId === 'string' &&
    Object.hasOwn(editorCollections, collectionId)
  ) {
    return HttpResponse.json(importIdTakenFixture, { status: 409 })
  }
  return HttpResponse.json(importResultFixture, { status: 201 })
}

function batchFieldError(path: string, message: string) {
  return HttpResponse.json(
    {
      error: {
        code: 'CONTENT_INVALID',
        message: 'Dados inválidos.',
        details: { fields: [{ path, message }] },
      },
    },
    { status: 400 },
  )
}

const contentSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Cenários do lote (D-40). O estado entre prévia e gravação é controlado pelos testes. */
async function batchImportScenario(request: Request, write: boolean) {
  const bodyText = await request.text()
  if (new TextEncoder().encode(bodyText).length > 50 * 1024 * 1024)
    return HttpResponse.json(importTooLargeFixture, { status: 413 })
  let body: unknown
  try {
    body = JSON.parse(bodyText)
  } catch {
    return batchFieldError('formatVersion', 'JSON inválido.')
  }
  if (field(body, 'formatVersion') !== 1)
    return HttpResponse.json(importInvalidFixture, { status: 400 })
  const mode = field(body, 'mode')
  if (mode !== 'cards' && mode !== 'collections')
    return batchFieldError('mode', 'Informe cards ou collections.')
  const items = field(body, mode)
  const limit = mode === 'cards' ? 500 : 20
  if (!Array.isArray(items) || items.length < 1 || items.length > limit)
    return batchFieldError(mode, `Informe de 1 a ${limit} itens.`)
  const target = field(body, 'collectionId')
  if (mode === 'cards') {
    if (typeof target !== 'string' || !contentSlug.test(target))
      return batchFieldError('collectionId', 'Informe um identificador válido.')
    if (!Object.hasOwn(editorCollections, target)) return notFound.collection()
  } else {
    const total = items.reduce<number>((count, item: unknown) => {
      const cards = field(item, 'cards')
      return count + (Array.isArray(cards) ? cards.length : 0)
    }, 0)
    if (total > 500)
      return batchFieldError('collections', 'O lote ultrapassa 500 cartas.')
  }

  const occupied = new Set(
    Object.keys(mode === 'cards' ? editorCards : editorCollections),
  )
  return HttpResponse.json({
    items: items.map((item: unknown, index) => {
      const path = `${mode}.${index}`
      const idPath = mode === 'cards' ? 'slug' : 'collection.id'
      const slug =
        mode === 'cards'
          ? field(item, 'slug')
          : field(field(item, 'collection'), 'id')
      const id =
        typeof slug === 'string' && contentSlug.test(slug)
          ? mode === 'cards'
            ? `${String(target)}.${slug}`
            : slug
          : null
      const reject = (
        code: 'CONTENT_INVALID' | 'CONTENT_ID_TAKEN',
        message: string,
        fieldPath: string,
      ) => ({
        index,
        id,
        status: 'rejected',
        error: { code, message, fields: [{ path: fieldPath, message }] },
      })
      if (id === null)
        return reject(
          'CONTENT_INVALID',
          'Identificador inválido.',
          `${path}.${idPath}`,
        )
      if (occupied.has(id))
        return reject(
          'CONTENT_ID_TAKEN',
          'Já existe conteúdo com este identificador.',
          `${path}.${idPath}`,
        )
      const parsed =
        mode === 'cards'
          ? cardSchema.safeParse({
              ...(item as object),
              id,
              collectionId: target,
            })
          : collectionExportSchema.safeParse(item)
      if (!parsed.success) {
        const issue = parsed.error.issues[0]
        const fieldPath = [path, ...issue.path].join('.')
        return reject('CONTENT_INVALID', 'Conteúdo inválido.', fieldPath)
      }
      occupied.add(id)
      return { index, id, status: write ? 'imported' : 'accepted' }
    }),
  })
}

function knownCollection(
  collectionId: unknown,
  ok: (id: string) => Response,
): Response {
  return typeof collectionId === 'string' &&
    Object.hasOwn(editorCollections, collectionId)
    ? ok(collectionId)
    : notFound.collection()
}

function knownCard(cardId: unknown, ok: (id: string) => Response): Response {
  return typeof cardId === 'string' && Object.hasOwn(editorCards, cardId)
    ? ok(cardId)
    : notFound.card()
}

/** Editor de conteúdo (FEAT-31): tabela de cenários, sem estado (D-29, D-40). */
const editorHandlers: RequestHandler[] = [
  ...abilityHandlers(),
  http.get('*/lab/content/collections', () =>
    HttpResponse.json(editorCollectionsFixture),
  ),
  http.post('*/lab/content/collections', ({ request }) =>
    createCollectionScenario(request),
  ),
  http.get('*/lab/content/collections/:collectionId', ({ params }) =>
    knownCollection(params.collectionId, (id) =>
      HttpResponse.json(editorCollections[id]),
    ),
  ),
  http.patch('*/lab/content/collections/:collectionId', ({ params }) =>
    knownCollection(params.collectionId, (id) =>
      HttpResponse.json(editorCollections[id]),
    ),
  ),
  http.delete('*/lab/content/collections/:collectionId', ({ params }) =>
    knownCollection(
      params.collectionId,
      () => new HttpResponse(null, { status: 204 }),
    ),
  ),
  http.post(
    '*/lab/content/collections/:collectionId/validate-dimension',
    ({ params }) =>
      knownCollection(params.collectionId, (id) =>
        HttpResponse.json(
          id === 'fixture' ? fixtureDimensionFixture : bosqueDimensionFixture,
        ),
      ),
  ),
  http.get('*/lab/content/collections/:collectionId/export', ({ params }) =>
    knownCollection(params.collectionId, (id) =>
      HttpResponse.json(
        id === 'fixture' ? fixtureExportFixture : bosqueExportFixture,
      ),
    ),
  ),
  http.post('*/lab/content/import', ({ request }) => importScenario(request)),
  http.post('*/lab/content/import/batch/validate', ({ request }) =>
    batchImportScenario(request, false),
  ),
  http.post('*/lab/content/import/batch', ({ request }) =>
    batchImportScenario(request, true),
  ),
  http.get(
    '*/lab/content/collections/:collectionId/cards',
    ({ params, request }) =>
      editorCardsScenario(String(params.collectionId), new URL(request.url)),
  ),
  http.post(
    '*/lab/content/collections/:collectionId/cards',
    ({ params, request }) =>
      createCardScenario(String(params.collectionId), request),
  ),
  http.get('*/lab/content/cards/:cardId', ({ params }) => {
    const quest = questEditorCard(String(params.cardId))
    return quest
      ? HttpResponse.json(quest)
      : knownCard(params.cardId, (id) => HttpResponse.json(editorCards[id]))
  }),
  http.put('*/lab/content/cards/:cardId', ({ params, request }) =>
    saveCardScenario(String(params.cardId), request),
  ),
  http.post(
    '*/lab/content/cards/:cardId/publish',
    ({ params }) =>
      publishQuestEditorCard(String(params.cardId)) ??
      knownCard(params.cardId, (id) => {
        if (createdServiceCards.has(id)) {
          const published = { ...editorCards[id], status: 'published' } as const
          editorCards[id] = published
          return HttpResponse.json(published)
        }
        if (id === legacyEventDeckDraftFixture.card.id) {
          return HttpResponse.json(legacyEventDeckInvalidFixture, {
            status: 400,
          })
        }
        return HttpResponse.json(
          id.startsWith('bosque.')
            ? forcaBrutaPublishedFixture
            : editorCards[id],
        )
      }),
  ),
  http.post('*/lab/content/cards/:cardId/duplicate', ({ params }) =>
    knownCard(params.cardId, () =>
      HttpResponse.json(forcaBrutaCopyFixture, { status: 201 }),
    ),
  ),
  http.delete('*/lab/content/cards/:cardId', ({ params }) =>
    knownCard(params.cardId, (id) => {
      if (createdServiceCards.delete(id)) delete editorCards[id]
      // Cenário do contrato: carta de atributo no deck pré-pronto de uma classe.
      return id === 'fixture.dexterity-basic'
        ? HttpResponse.json(contentReferencedFixture, { status: 409 })
        : new HttpResponse(null, { status: 204 })
    }),
  ),
  http.get('*/lab/content/collections/:collectionId/classes', ({ params }) =>
    knownCollection(params.collectionId, (id) =>
      HttpResponse.json(editorClassLists[id] ?? []),
    ),
  ),
  http.post(
    '*/lab/content/collections/:collectionId/classes',
    ({ params, request }) =>
      createClassScenario(String(params.collectionId), request),
  ),
  http.get('*/lab/content/classes/:playerClass', ({ params }) =>
    knownClass(params.playerClass, (id) =>
      HttpResponse.json(editorClasses[id]),
    ),
  ),
  http.put('*/lab/content/classes/:playerClass', ({ params, request }) =>
    saveClassScenario(String(params.playerClass), request),
  ),
  http.post('*/lab/content/classes/:playerClass/publish', ({ params }) =>
    knownClass(params.playerClass, (id) =>
      id === 'mage'
        ? HttpResponse.json(magePublishInvalidFixture, { status: 400 })
        : HttpResponse.json(editorClasses[id]),
    ),
  ),
  http.delete('*/lab/content/classes/:playerClass', ({ params }) =>
    knownClass(
      params.playerClass,
      () => new HttpResponse(null, { status: 204 }),
    ),
  ),
]

/**
 * Imagens e avatares do editor (FEAT-35): tabela de cenários do contrato,
 * escolhida pelo nome do arquivo ou pelo id do pedido, sem estado nem regra.
 */
const assetHandlers: RequestHandler[] = [
  http.get('*/lab/content/assets', ({ request }) => {
    const includes = new URL(request.url).searchParams.getAll('include')
    if (includes.length === 0) return HttpResponse.json(assetsFixture)
    if (includes.length !== 1 || includes[0] !== 'linkedCards')
      return batchFieldError('include', 'Informe linkedCards uma única vez.')
    return HttpResponse.json(
      assetsFixture.map((asset) => ({
        ...asset,
        linkedCards:
          asset.id === redAssetFixture.id
            ? [
                {
                  cardId: 'fixture.blade-of-dusk',
                  name: 'Lâmina do Crepúsculo',
                },
                { cardId: forcaDraftFixture.card.id, name: 'Força' },
              ]
            : [],
      })),
    )
  }),
  http.patch('*/lab/content/assets/:assetId', async ({ params, request }) => {
    const asset = assetsFixture.find(({ id }) => id === params.assetId)
    if (!asset) return HttpResponse.json(assetNotFoundFixture, { status: 404 })
    const input = field(await jsonBody(request), 'nickname')
    const nickname = typeof input === 'string' ? input.trim() : input
    if (
      nickname !== null &&
      (typeof nickname !== 'string' ||
        [...nickname].length < 1 ||
        [...nickname].length > 80)
    )
      return batchFieldError(
        'nickname',
        'Informe um apelido de 1 a 80 caracteres ou limpe o apelido.',
      )
    return HttpResponse.json({ ...asset, nickname })
  }),
  http.post('*/lab/content/assets', async ({ request }) => {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File) || file.name === 'fake.png')
      return HttpResponse.json(assetInvalidFixture, { status: 400 })
    if (file.name === 'big.png')
      return HttpResponse.json(assetTooLargeFixture, { status: 413 })
    const originFields = ['originAlias', 'originId']
    if (originFields.some((part) => form.has(part))) {
      const fields = originFields.flatMap((path) => {
        const parts = form.getAll(path)
        return parts.length === 1 &&
          typeof parts[0] === 'string' &&
          parts[0].trim()
          ? []
          : [{ path, message: 'Informe o campo de origem uma única vez.' }]
      })
      if (fields.length)
        return HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Dados inválidos.',
              details: { fields },
            },
          },
          { status: 400 },
        )
    }
    const asset =
      file.name === 'arte-com-origem.png'
        ? assetWithOriginFixture
        : redAssetFixture
    return HttpResponse.json(asset, { status: 201 })
  }),
  http.delete('*/lab/content/assets/:assetId', ({ params }) => {
    if (params.assetId === 'nope.png')
      return HttpResponse.json(assetNotFoundFixture, { status: 404 })
    if (params.assetId === redAssetFixture.id)
      return HttpResponse.json(assetReferencedFixture, { status: 409 })
    return new HttpResponse(null, { status: 204 })
  }),
  http.get('*/lab/content/avatars', () =>
    HttpResponse.json(editorAvatarsFixture),
  ),
  http.post('*/lab/content/avatars', async ({ request }) => {
    const id = field(await jsonBody(request), 'id')
    if (id === 'test-avatar-a')
      return HttpResponse.json(avatarIdTakenFixture, { status: 409 })
    if (id === 'lia-2')
      return HttpResponse.json(avatarInvalidFixture, { status: 400 })
    return HttpResponse.json(liaAvatarFixture, { status: 201 })
  }),
  http.put('*/lab/content/avatars/:avatarId', async ({ params, request }) => {
    if (params.avatarId === 'nope')
      return HttpResponse.json(avatarNotFoundFixture, { status: 404 })
    // Cenário do contrato: `test-avatar-a` é o avatar usado por um save.
    if (
      params.avatarId === 'test-avatar-a' &&
      field(await jsonBody(request), 'id') !== 'test-avatar-a'
    )
      return HttpResponse.json(contentInUseFixture, { status: 409 })
    return HttpResponse.json(liaAvatarFixture)
  }),
  http.delete('*/lab/content/avatars/:avatarId', ({ params }) => {
    if (params.avatarId === 'nope')
      return HttpResponse.json(avatarNotFoundFixture, { status: 404 })
    if (params.avatarId === 'test-avatar-a')
      return HttpResponse.json(contentInUseFixture, { status: 409 })
    return new HttpResponse(null, { status: 204 })
  }),
]

/**
 * Handlers do MSW: respondem só fixtures do contrato (Princípio 3) — a
 * resposta é fixa (o catálogo de cartas escolhe a fixture do cenário pelo
 * pedido, sem calcular); os testes trocam o handler por cenário. O path
 * `*\/...` casa tanto a chamada relativa no dev (VITE_API_URL vazio, mesma
 * origem) quanto a absoluta nos testes em Node.
 */
export const handlers: RequestHandler[] = [
  ...collectionCirculationHandlers,
  http.get('*/health', () => HttpResponse.json(healthFixture)),
  http.get('*/lab/config', () => HttpResponse.json(progressionLabConfig())),
  http.patch('*/lab/config', async ({ request }) => {
    const body = await jsonBody(request)
    // FEAT-16: os dois cenários do contrato, por tabela (sem conferir regra).
    if (field(body, 'boosterChanceCommon') === 700)
      return HttpResponse.json(labConfigSumMismatchFixture, { status: 400 })
    if (field(body, 'aiSimulationMaxRuns') === 0)
      return HttpResponse.json(labConfigAiSimulationRunsFixture, {
        status: 400,
      })
    if (field(body, 'marketFactorMinPercent') === 130)
      return HttpResponse.json(labConfigMarketFactorFixture, { status: 400 })
    const progression = patchProgressionLabConfig(body)
    if (progression) return progression
    const reserve = field(body, 'reserveDeck')
    if (field(body, 'combatEscapeThreshold') === 0) {
      return HttpResponse.json({
        ...labConfigDefaultsFixture,
        values: {
          ...labConfigDefaultsFixture.values,
          combatEscapeThreshold: 0,
        },
      })
    }
    if (field(body, 'maxCombatCycles') === 25) {
      return HttpResponse.json({
        ...labConfigDefaultsFixture,
        values: { ...labConfigDefaultsFixture.values, maxCombatCycles: 25 },
      })
    }
    if (Array.isArray(reserve) && field(reserve[0], 'weight') === 0) {
      return HttpResponse.json(labConfigReserveWeightFixture, { status: 400 })
    }
    if (
      field(body, 'escapeVigorPercent') === 25 &&
      JSON.stringify(reserve) ===
        JSON.stringify(labConfigEventSettingsFixture.values.reserveDeck)
    ) {
      return HttpResponse.json(labConfigEventSettingsFixture)
    }
    return HttpResponse.json(labConfigUpdatedFixture)
  }),
  http.post('*/lab/ai-simulations', async ({ request }) =>
    aiSimulationScenario(await jsonBody(request)),
  ),
  http.post('*/lab/config/reset', () => {
    progressionLabValues = {}
    return HttpResponse.json(labConfigDefaultsFixture)
  }),
  http.get('*/catalog/collections', () =>
    HttpResponse.json(
      collectionsFixture.map((collection) => ({
        ...collection,
        cardCounts: {
          ...collection.cardCounts,
          zoneQuest: questEditorCards().filter(
            ({ card, status }) =>
              card.collectionId === collection.id && status === 'published',
          ).length,
        },
      })),
    ),
  ),
  http.get('*/catalog/collections/:collectionId/cards', ({ params, request }) =>
    catalogCardsScenario(
      String(params.collectionId),
      new URL(request.url).searchParams.get('type'),
    ),
  ),
  http.get('*/catalog/cards/:cardId', ({ params }) =>
    catalogCardScenario(String(params.cardId)),
  ),
  http.get('*/catalog/dimensions', () =>
    HttpResponse.json(catalogDimensionsFixture),
  ),
  http.get('*/catalog/classes', () => HttpResponse.json(classesFixture)),
  http.get('*/catalog/avatars', () => HttpResponse.json(avatarsFixture)),
  http.post('*/player/avatars', () =>
    HttpResponse.json(uploadedAvatarFixture, { status: 201 }),
  ),
  // FEAT-39: fundos do mapa e preferências (cenários do contrato).
  http.get('*/player/map-backgrounds', () =>
    HttpResponse.json(mapBackgroundsFixture),
  ),
  http.post('*/player/map-backgrounds', async ({ request }) => {
    const file = (await request.formData()).get('file')
    if (!(file instanceof File) || file.name === 'fake.png')
      return HttpResponse.json(assetInvalidFixture, { status: 400 })
    if (file.name === 'big.png')
      return HttpResponse.json(assetTooLargeFixture, { status: 413 })
    return HttpResponse.json(uploadedMapBackgroundFixture, { status: 201 })
  }),
  http.get('*/player/preferences', () =>
    HttpResponse.json(preferencesDefaultFixture),
  ),
  http.put('*/player/preferences', async ({ request }) => {
    const body: unknown = await request.json().catch(() => null)
    const id = field(body, 'mapBackgroundId')
    if (id === null) return HttpResponse.json(preferencesDefaultFixture)
    if (id === uploadedMapBackgroundFixture.id)
      return HttpResponse.json(preferencesUploadedFixture)
    if (id === coverBackgroundFixture.id)
      return HttpResponse.json({
        mapBackgroundId: id,
        mapBackgroundUrl: coverBackgroundFixture.imageUrl,
      })
    return HttpResponse.json(preferencesInvalidFixture, { status: 400 })
  }),
  http.post('*/catalog/classes/:playerClass/build-check', async ({ request }) =>
    HttpResponse.json(
      buildCheckScenario(await request.json().catch(() => null)),
    ),
  ),
  http.get('*/parties', ({ request }) => {
    // Páginas prontas por consulta exata; nenhum filtro ou ordenação aqui (D-156).
    const savedGames = [...partiesFixture, ...completionPartySummaries]
    switch (new URL(request.url).search) {
      case '':
        return HttpResponse.json(partyPageFixture(savedGames, 1, 10))
      // Filtros com resposta pronta (REQ-282): um com resultado, um sem.
      case '?q=Teimosos':
        return HttpResponse.json(partyPageFixture(partiesFixture, 1, 10))
      case '?q=zzz':
        return HttpResponse.json(partyPageFixture([], 1, 10))
      case '?pageSize=25':
        return HttpResponse.json(partyPageFixture(savedGames, 1, 25))
      case '?pageSize=50':
        return HttpResponse.json(partyPageFixture(savedGames, 1, 50))
      // Ordem trocada pronta (a fixture não ordena nada, D-156): só o sentido muda.
      case '?sort=name':
      case '?order=asc':
        return HttpResponse.json(
          partyPageFixture([...savedGames].reverse(), 1, 10),
        )
      case '?sort=name&order=desc':
      case '?sort=status':
      case '?sort=createdAt':
        return HttpResponse.json(partyPageFixture(savedGames, 1, 10))
      // Servidor com 12 saves: a página 2 tem os dois últimos; a 3 está além do fim.
      case '?page=2':
        return HttpResponse.json(
          partyPageFixture(partiesSecondPageFixture, 2, 10, 12),
        )
      case '?page=3':
        return HttpResponse.json(partyPageFixture([], 3, 10, 12))
      default: {
        const result = campaignFixture(
          new URL(request.url).searchParams,
          savedGames,
        )
        return 'error' in result
          ? HttpResponse.json(result, { status: 400 })
          : HttpResponse.json(result)
      }
    }
  }),
  http.post('*/parties', ({ request }) => createPartyScenario(request)),
  http.get('*/parties/creation-options', () =>
    HttpResponse.json(partyCreationOptions()),
  ),
  http.get('*/parties/:partyId', ({ params }) => {
    const attributeParty = attributeBuildParty(params.partyId)
    if (attributeParty) return HttpResponse.json(attributeParty)
    if (params.partyId === helperPresentationId)
      return HttpResponse.json(helperPresentation(1).party)
    const party = helperParty(params.partyId)
    if (party) return HttpResponse.json(party)
  }),
  http.get('*/parties/:partyId', ({ params }) =>
    knownParty(params.partyId, () =>
      HttpResponse.json(
        tradeParty(params.partyId) ??
          groupCombatParty(params.partyId) ??
          completionParty(params.partyId) ??
          questParty(params.partyId) ??
          mountParty(params.partyId) ??
          effectChoiceParty(params.partyId) ??
          knockoutParty(params.partyId) ??
          combatScenario(params.partyId)?.party ??
          eventScenarioParty(params.partyId) ??
          [
            partyNoPointsFixture,
            partyGearInSessionFixture,
            partyWithBoosterFixture,
            partyBlacksmithFixture,
            ...realignParties,
            partyArtificerFixture,
            partyFishingRodInSessionFixture,
            partyEffectsReadyFixture,
            partyHandEffectReadyFixture,
            partyRandomEventReadyFixture,
            partyScavengeWithoutSpaceFixture,
            partyEventConsumableFixture,
            partyEventRandomDiscardFixture,
            partyEventRandomDiscardPartialFixture,
            techniquePartyFixture,
          ].find((party) => party.id === params.partyId) ??
          withAvatar(partyCreatedFixture),
      ),
    ),
  ),
  http.post('*/parties/:partyId/session', ({ params, request }) => {
    const attributeParty = attributeBuildParty(params.partyId)
    if (attributeParty) return HttpResponse.json(attributeParty)
    const trade = tradeSession(
      params.partyId,
      request.headers.get('Idempotency-Key'),
    )
    if (trade) return trade
    if (params.partyId === helperPresentationId) {
      const { party, domainEvents } = helperPresentation(1)
      return HttpResponse.json({ ...party, domainEvents })
    }
    const party = helperParty(params.partyId)
    if (party)
      return HttpResponse.json({
        ...party,
        status: 'inSession',
        turn: { ...party.turn, memberId: party.members[0].id },
      })
    const groupCombat = groupCombatSession(params.partyId)
    if (groupCombat) return groupCombat
    const completion = completionParty(params.partyId)
    if (completion) return startCompletionSession(completion)
    return knownParty(params.partyId, () =>
      HttpResponse.json(
        questParty(params.partyId, 'inSession') ??
          mountParty(params.partyId) ??
          effectChoiceParty(params.partyId) ??
          knockoutParty(params.partyId, 'inSession') ??
          combatScenario(params.partyId)?.party ??
          eventScenarioParty(params.partyId) ??
          [
            partyNoPointsFixture,
            partyGearInSessionFixture,
            partyWithBoosterFixture,
            partyBlacksmithFixture,
            ...realignParties,
            partyArtificerFixture,
            partyFishingRodInSessionFixture,
            partyEffectsReadyFixture,
            partyHandEffectReadyFixture,
            partyRandomEventReadyFixture,
            partyScavengeWithoutSpaceFixture,
            partyEventConsumableFixture,
            partyEventRandomDiscardFixture,
            partyEventRandomDiscardPartialFixture,
            techniquePartyFixture,
          ].find((party) => party.id === params.partyId) ??
          withAvatar(partyInSessionFixture),
      ),
    )
  }),
  http.post('*/parties/:partyId/session/end', ({ params }) => {
    const party = helperParty(params.partyId)
    if (party) return HttpResponse.json(party)
    return knownParty(params.partyId, () =>
      HttpResponse.json(
        completionParty(params.partyId) ??
          questParty(params.partyId, 'idle') ??
          knockoutParty(params.partyId, 'idle') ??
          withAvatar(partyIdleFixture),
      ),
    )
  }),
  // FEAT-48: respostas prontas; o mock não conta tempo, não apaga o resumo e não
  // guarda se a sessão foi aberta: só o save congelado responde 409.
  http.post('*/parties/:partyId/play-time', ({ params }) =>
    playedParty(params.partyId, () =>
      completionParty(params.partyId)?.status === 'frozen'
        ? HttpResponse.json(partySessionNotActiveFixture, { status: 409 })
        : new HttpResponse(null, { status: 204 }),
    ),
  ),
  http.post(
    '*/parties/:partyId/dimension-completion/acknowledge',
    ({ params }) =>
      playedParty(
        params.partyId,
        () => new HttpResponse(null, { status: 204 }),
      ),
  ),
  // FEAT-52: prévias prontas por escolha de cartas; não muda o estado.
  http.post(
    '*/parties/:partyId/combat/attack-boost-preview',
    async ({ params, request }) => {
      const party = combatScenario(params.partyId)?.party
      const body = await jsonBody(request)
      const boost = field(body, 'boostCopyIds')
      if (!party || !Array.isArray(boost) || boost.length === 0)
        return HttpResponse.json(actionInvalidUnknownActionFixture, {
          status: 400,
        })
      if (party.combat?.id !== field(body, 'combatId'))
        return actionDenied('staleCombat')
      if (party.combat?.turn.id !== field(body, 'turnId'))
        return actionDenied('staleCombatTurn')
      return (
        boostRefusal(party, boost, field(body, 'targetId')) ??
        HttpResponse.json(attackBoostPreviews[boostKey(party, boost)])
      )
    },
  ),
  http.post('*/parties/:partyId/actions', async ({ params, request }) => {
    if (params.partyId === helperPresentationId) {
      if (field(await jsonBody(request), 'type') !== 'endTurn') {
        return HttpResponse.json(actionInvalidUnknownActionFixture, {
          status: 400,
        })
      }
      await delay(500)
      const { party, combatUpdates, domainEvents } = helperPresentation(2)
      return HttpResponse.json({ ...party, combatUpdates, domainEvents })
    }
    const party = helperParty(params.partyId)
    if (party) {
      const key = request.headers.get('Idempotency-Key')
      if (!key || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(key)) {
        return HttpResponse.json(
          {
            error: {
              code: 'ACTION_INVALID',
              message: 'Chave de idempotência inválida.',
              details: {
                fields: [
                  { field: 'Idempotency-Key', reason: 'invalidIdempotencyKey' },
                ],
              },
            },
          },
          { status: 400 },
        )
      }
      if (field(await jsonBody(request), 'type') !== 'endTurn') {
        return HttpResponse.json(actionInvalidUnknownActionFixture, {
          status: 400,
        })
      }
      if (party.id === helperRecoveryId && !interruptedHelperActions.has(key)) {
        interruptedHelperActions.add(key)
        return HttpResponse.error()
      }
      return HttpResponse.json({
        ...party,
        status: 'inSession',
        turn: { ...party.turn, memberId: party.members[0].id, round: 2 },
        combatUpdates: [],
      })
    }
    if (attributeBuildParty(params.partyId)) {
      return partyActionScenario(params.partyId, request)
    }
    return knownParty(params.partyId, () =>
      partyActionScenario(params.partyId, request),
    )
  }),
  http.post(
    '*/lab/parties/:partyId/members/:memberId/grants',
    ({ params, request }) =>
      knownParty(params.partyId, () =>
        labGrantScenario(params.partyId, params.memberId, request),
      ),
  ),
  http.delete('*/parties/:partyId', ({ params }) =>
    knownParty(params.partyId, () => new HttpResponse(null, { status: 204 })),
  ),
  ...editorHandlers,
  ...assetHandlers,
]
