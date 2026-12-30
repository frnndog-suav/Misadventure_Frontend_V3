// Ação do efeito → ícones (REQ-247, D-126). Só formata os valores recebidos do
// backend; não calcula nada. Ação fora da tabela deixa o efeito em texto.
import type { Activation } from '../api/effects'
import type { CardType } from '../api/catalog'
import type { Attribute, Modifier } from '../api/vocabulary'
import type { ActionIconId } from './actionIcons'
import type { ResourceId, Trend } from './resourceIcons'

export type EffectGlyph =
  | { kind: 'resource'; id: ResourceId }
  | { kind: 'modifier'; modifier: Modifier }
  | { kind: 'attribute'; attribute: Attribute }
  | { kind: 'cardType'; type: CardType }
  | { kind: 'action'; id: ActionIconId }

export type EffectIconSpec = {
  glyph: EffectGlyph
  label?: string
  trend?: Trend
}

const minus = '−'

/** "+n" ou "−n", pelo sinal do valor recebido. */
function signed(value: number): string {
  return value < 0 ? `${minus}${Math.abs(value)}` : `+${value}`
}

function trendOf(value: number): Trend | undefined {
  return value > 0 ? 'positive' : value < 0 ? 'negative' : undefined
}

function resource(
  id: ResourceId,
  label?: string,
  trend?: Trend,
): EffectIconSpec {
  return {
    glyph: { kind: 'resource', id },
    ...(label !== undefined && { label }),
    ...(trend && { trend }),
  }
}

function action(
  id: ActionIconId,
  label?: string,
  trend?: Trend,
): EffectIconSpec {
  return {
    glyph: { kind: 'action', id },
    ...(label !== undefined && { label }),
    ...(trend && { trend }),
  }
}

function cardType(type: CardType): EffectIconSpec {
  return { glyph: { kind: 'cardType', type } }
}

function modifier(
  name: Modifier,
  label: string,
  trend?: Trend,
): EffectIconSpec {
  return {
    glyph: { kind: 'modifier', modifier: name },
    label,
    ...(trend && { trend }),
  }
}

function iconsOf(activation: Activation): EffectIconSpec[] | null {
  switch (activation.kind) {
    case 'gainGold':
      return [resource('gold', `+${activation.amount}`, 'positive')]
    case 'loseGold':
      return [resource('gold', `${minus}${activation.amount}`, 'negative')]
    case 'heal':
      return [resource('health', `+${activation.amount}`, 'positive')]
    case 'loseLife':
      return [
        resource(
          'health',
          `${minus}${activation.amount === 'halfHealth' ? '½' : activation.amount}`,
          'negative',
        ),
      ]
    case 'gainBaseHealth':
      return [
        resource(
          'health',
          `${signed(activation.amount)} máx.`,
          trendOf(activation.amount),
        ),
      ]
    case 'reviveAlly':
      return [resource('health')]
    case 'recoverHealPercentOverride':
      return [resource('health', `${activation.percent}%`)]
    case 'gainPeak':
      return [
        resource('peak', signed(activation.amount), trendOf(activation.amount)),
      ]
    case 'keepPeakOnKnockout':
      return [resource('peak')]
    case 'restoreVigor':
      return [
        resource(
          'vigor',
          signed(activation.amount),
          trendOf(activation.amount),
        ),
      ]
    case 'actionPointsBonus':
      return [
        resource(
          'actionPoints',
          signed(activation.amount),
          trendOf(activation.amount),
        ),
      ]
    case 'actionPointsOverride':
      return [resource('actionPoints', `= ${activation.value}`)]
    case 'moveDistanceBonus':
      return [
        resource(
          'moveDistanceBonus',
          signed(activation.zones),
          trendOf(activation.zones),
        ),
      ]
    case 'modifierFlat':
    case 'combatAuraFlat':
    case 'enemyAuraFlat':
      return activation.changes.map((change) =>
        modifier(
          change.modifier,
          signed(change.amount),
          trendOf(change.amount),
        ),
      )
    case 'modifierPercent':
      return activation.changes.map((change) =>
        modifier(
          change.modifier,
          `${signed(change.percent)}%`,
          trendOf(change.percent),
        ),
      )
    case 'zeroModifiers':
      return activation.modifiers.map((name) => modifier(name, '= 0'))
    case 'attributeValueMultiplier':
      return [
        {
          glyph: { kind: 'attribute', attribute: activation.attribute },
          label: `×${activation.factor}`,
        },
      ]
    case 'drawCards':
      return [resource('attributeDeck', `+${activation.count}`, 'positive')]
    case 'searchAttribute':
      return [action('attributeSelect', String(activation.count))]
    case 'discardHandCards':
      return activation.requirements.map((item) =>
        action('discard', `${minus}${item.count}`, 'negative'),
      )
    case 'millDeck':
      return [action('discard', `${minus}${activation.count}`, 'negative')]
    case 'handToDeckTop':
    case 'returnDiscardToDeckTop':
      return [resource('attributeDeck', String(activation.count))]
    case 'loseMount':
      return [{ ...cardType('mount'), trend: 'negative' }]
    case 'breakEquipment':
    case 'abandonOwnEquipment':
    case 'repairEquipment':
      return [cardType('equipment')]
    case 'offerResourcesAsEffect':
      return [cardType('item')]
    case 'skipEventBackfire':
      return [cardType('randomEvent')]
    case 'moveToZoneOfType':
    case 'teleportToRespawn':
      return [cardType('zone')]
    default:
      return null
  }
}

/**
 * Ícones de um efeito, um por ação. `null` quando alguma ação está fora da
 * tabela do REQ-247 (ou não há ação): o efeito fica inteiro em texto.
 */
export function effectIcons(activation: Activation[]): EffectIconSpec[] | null {
  const items: EffectIconSpec[] = []
  for (const action of activation) {
    const icons = iconsOf(action)
    if (icons === null) return null
    items.push(...icons)
  }
  return items.length > 0 ? items : null
}
