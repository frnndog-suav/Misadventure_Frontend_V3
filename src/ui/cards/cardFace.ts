import type {
  Ability,
  Card,
  Direction,
  Enemy,
  EquipmentCard,
  Rarity,
} from '../../api/catalog'
import type { Effect, ZoneEffect } from '../../api/effects'
import type { Attribute } from '../../api/vocabulary'
import type { ItemCategory } from '../../api/vocabulary'
import { categoryCatalog } from '../categories'
import {
  abilityTimingLabels,
  attributeCardTypeLabels,
  behaviorLabels,
  effectMarkLabels,
  effectPolarityLabels,
  enchantmentKindLabels,
  enemyCategoryLabels,
  enemyTypeLabels,
  playerClassLabels,
  zoneActionLabels,
  zoneTypeLabels,
} from '../labels'
import { termCatalog } from '../terms'
import { formatNumber, formatSigned } from './format'

/**
 * Campos da face da carta no frame PSX (D-84, docs/referencias/frame-de-carta-psx.md §3).
 * Só texto montado com o que o backend mandou: nenhuma conta, nenhuma regra.
 */
/** Bloco de habilidade da caixa de texto (REQ-220). Só texto e ids que o backend mandou. */
export type AbilityBlock = {
  name: string
  vigorCost?: string
  timing?: string
  timingIcon?: 'combat' | 'outsideCombat'
  /** "Poder {n}", só quando a habilidade tem poder. */
  power?: string
  text: string
  /** Só habilidade executável: ícone em `src/assets/abilities/{id}.png`. */
  form?: { id: Extract<Ability, { form: string }>['form']; label: string }
  /** Recarga da habilidade executável. */
  recharge?: number
}

export type CardFaceData = {
  title: string
  /** Sub-linha: tipo e etiquetas, separados por " · ". */
  subtitle: string
  /** Zona e eventos não têm raridade no contrato: sem ela, sem losangos. */
  rarity?: Rarity
  /** Pico exigido; 0 quando a carta não exige. */
  peak: number
  modifiersLine?: string
  zoneActions?: string[]
  effectText?: string
  /** Habilidades em blocos próprios (REQ-220); ficam fora de `effectText`. */
  abilities?: AbilityBlock[]
  /** Carta de atributo (REQ-221): ícones dos atributos fornecidos; sem caixa de texto. */
  attributeIcons?: { id: Attribute; label: string }[]
  flavorText?: string
  zoneArrows?: { top: boolean; right: boolean; bottom: boolean; left: boolean }
  /** Carta de atributo sem arte (REQ-228): ícones centralizados sobre o fundo padrão. */
  standardArt?: Attribute[]
  itemCategory?: ItemCategory
  imageUrl: string | null
}

const modifierOrder = [
  'attack',
  'defense',
  'accuracy',
  'evasion',
  'celerity',
  'piercing',
  'reflection',
] as const

const abilityFormLabels = {
  targeted: 'Direcionada',
  projectile: 'Projétil',
  area: 'Área',
  continuous: 'Contínua',
  channeled: 'Canalizada',
  passive: 'Passiva',
} as const

function join(
  parts: readonly (string | false | null | undefined)[],
  sep: string,
) {
  return parts
    .filter((p): p is string => typeof p === 'string' && p !== '')
    .join(sep)
}

/** Vazio vira `undefined`: a janela de vidro só aparece com texto. */
function lines(parts: readonly (string | false | null | undefined)[]) {
  return join(parts, '\n') || undefined
}

export function abilityBlock(ability: Ability): AbilityBlock {
  if (!('id' in ability)) return { name: ability.name, text: ability.text }
  const vigorCosts = ability.cost
    .filter((cost) => cost.kind === 'spendVigor')
    .map(({ amount }) =>
      typeof amount === 'number'
        ? `${formatNumber(amount)} Vigor`
        : 'Vigor variável',
    )
  return {
    name: ability.name,
    vigorCost: vigorCosts.join(' + ') || '0 Vigor',
    timing: abilityTimingLabels[ability.timing],
    ...(ability.timing !== 'both' && { timingIcon: ability.timing }),
    ...(ability.power !== null && {
      power: `Poder ${formatNumber(ability.power)}`,
    }),
    text: ability.text,
    form: { id: ability.form, label: abilityFormLabels[ability.form] },
    recharge: ability.cooldown,
  }
}

/** Vazio vira `undefined`: a caixa de texto só aparece com conteúdo. */
function blocks(abilities: readonly Ability[]): AbilityBlock[] | undefined {
  return abilities.length > 0 ? abilities.map(abilityBlock) : undefined
}

export function abilityLine(ability: Ability): string {
  if (!('id' in ability)) return `${ability.name}: ${ability.text}`
  const meta = join(
    [
      abilityFormLabels[ability.form],
      ability.power !== null && `Poder ${formatNumber(ability.power)}`,
    ],
    ' · ',
  )
  return `${ability.name} (${meta}): ${ability.text}`
}

export function effectLine(effect: Effect | ZoneEffect): string {
  const label =
    'polarity' in effect
      ? effectPolarityLabels[effect.polarity]
      : effect.mark && effectMarkLabels[effect.mark]
  return label ? `[${label}] ${effect.text}` : effect.text
}

/** Orientação da carta sem girar: os lados gravados no contrato (`arrowSides`). */
function arrowsOf(
  arrowSides: readonly Direction[],
): NonNullable<CardFaceData['zoneArrows']> {
  return {
    top: arrowSides.includes('north'),
    right: arrowSides.includes('east'),
    bottom: arrowSides.includes('south'),
    left: arrowSides.includes('west'),
  }
}

function equipmentRules(card: EquipmentCard): string[] {
  return [
    ...card.effects.map(effectLine),
    card.classRestriction.length > 0 &&
      `Classes: ${card.classRestriction.map((c) => playerClassLabels[c]).join(', ')}`,
    card.blocksShield && 'Bloqueia escudo',
    card.scavengeTool !== null && `Coletada com: ${card.scavengeTool}`,
    card.refinement !== null && `Refino: até +${card.refinement.maxLevel}`,
    ...(card.enchantment?.slots.map(
      (slot, i) =>
        `Encantamento, slot ${i + 1}: ${enchantmentKindLabels[slot.kind].toLowerCase()}${
          slot.minRefinement > 0 ? ` (refino +${slot.minRefinement})` : ''
        }`,
    ) ?? []),
  ].filter((l): l is string => typeof l === 'string')
}

function enemyStats(enemy: Enemy): string {
  return join(
    [
      enemy.count > 1 ? `${enemy.count}× ${enemy.name}` : enemy.name,
      `Vida ${formatNumber(enemy.health)}`,
      ...modifierOrder
        .filter((m) => enemy.modifiers[m] > 0)
        .map(
          (m) => `${termCatalog[m].name} ${formatNumber(enemy.modifiers[m])}`,
        ),
    ],
    ' · ',
  )
}

/** Face da carta por tipo (D-84): `switch` exaustivo sobre `Card['type']`. */
export function cardFace(card: Card): CardFaceData {
  switch (card.type) {
    case 'equipment':
      return {
        title: card.name,
        subtitle: join([categoryCatalog[card.slot].label, ...card.tags], ' · '),
        rarity: card.rarity,
        peak: card.peakRequirement ?? 0,
        modifiersLine:
          join(
            card.modifiers.map(
              (m) => `${formatSigned(m.value)} ${termCatalog[m.modifier].name}`,
            ),
            ' · ',
          ) || undefined,
        effectText: lines(equipmentRules(card)),
        abilities: blocks(card.abilities),
        flavorText: card.flavorText ?? undefined,
        imageUrl: card.imageUrl,
      }
    case 'zone':
      return {
        title: card.title,
        subtitle: `${zoneTypeLabels[card.zoneType]} · ${card.location}`,
        peak: 0,
        zoneActions: card.zoneActions.map((action) => zoneActionLabels[action]),
        effectText: lines([
          ...card.effects.map(effectLine),
          card.market !== null && 'Mercado',
          card.blacksmith !== null && 'Ferreiro',
        ]),
        zoneArrows: arrowsOf(card.arrowSides),
        imageUrl: card.imageUrl,
      }
    case 'combatEvent':
      return {
        title: card.title,
        subtitle: join(
          [
            [...new Set(card.enemies.map((e) => e.creature))].join(', '),
            [
              ...new Set(
                card.enemies.map((e) => enemyCategoryLabels[e.enemyCategory]),
              ),
            ].join(', '),
          ],
          ' · ',
        ),
        peak: 0,
        modifiersLine:
          card.enemies.length === 1 && card.enemies[0] !== undefined
            ? enemyStats(card.enemies[0])
            : undefined,
        effectText: lines([
          ...card.enemies.flatMap((enemy) => [
            card.enemies.length > 1 && enemyStats(enemy),
            `Comportamento: ${behaviorLabels[enemy.behavior]}`,
            enemy.enemyTypes.length > 0 &&
              `Tipos: ${enemy.enemyTypes.map((t) => enemyTypeLabels[t]).join(', ')}`,
          ]),
          `Coisa boa: ${card.goodOutcome.text}`,
          `Coisa ruim: ${card.badOutcome.text}`,
          card.noEscape && 'Sem fuga',
          card.escapeThreshold != null &&
            `Limiar de fuga: ${card.escapeThreshold}`,
        ]),
        abilities: blocks(card.enemies.flatMap((enemy) => enemy.abilities)),
        flavorText: card.flavorText ?? undefined,
        imageUrl: card.imageUrl,
      }
    case 'randomEvent':
      return {
        title: card.title,
        subtitle: '',
        peak: 0,
        modifiersLine: `Requisito: ${card.requirements.map((r) => r.text).join('; ')}`,
        effectText: lines([
          `Coisa boa: ${card.goodOutcome.text}`,
          `Coisa ruim: ${card.badOutcome.text}`,
          card.noEscape && 'Sem fuga',
          !card.noEscape &&
            card.escapeThreshold != null &&
            `Limiar de fuga: ${card.escapeThreshold}`,
        ]),
        flavorText: card.flavorText ?? undefined,
        imageUrl: card.imageUrl,
      }
    case 'attribute':
      return {
        title: card.name,
        subtitle: attributeCardTypeLabels[card.attributeKind].replace(
          'Atributo ',
          '',
        ),
        rarity: card.rarity,
        peak: 0,
        attributeIcons: card.attributes.map((id) => ({
          id,
          label: termCatalog[id].name,
        })),
        standardArt: card.imageUrl === null ? card.attributes : undefined,
        imageUrl: card.imageUrl,
      }
    case 'item': {
      const category = categoryCatalog[card.itemCategory].label
      return {
        itemCategory: card.itemCategory,
        title: card.name,
        subtitle: join([category, ...card.tags], ' · '),
        rarity: card.rarity,
        peak: 0,
        effectText: lines([
          ...card.effects.map(effectLine),
          card.scavengeTool !== null && `Coletada com: ${card.scavengeTool}`,
        ]),
        flavorText: card.flavorText ?? undefined,
        imageUrl: card.imageUrl,
      }
    }
    case 'mount':
      return {
        title: card.name,
        subtitle: join(
          [
            card.creature,
            card.mountTypes.map((t) => enemyTypeLabels[t]).join(', '),
          ],
          ' · ',
        ),
        rarity: card.rarity,
        peak: 0,
        effectText: lines(card.effects.map(effectLine)),
        abilities: blocks(card.abilities),
        flavorText: card.flavorText ?? undefined,
        imageUrl: card.imageUrl,
      }
    case 'zoneQuest':
      return {
        title: card.title,
        subtitle: '',
        peak: 0,
        modifiersLine: `Etapas: ${card.stages.length}`,
        effectText: card.summary || undefined,
        imageUrl: card.imageUrl,
      }
    case 'dimension':
      return {
        title: card.name,
        subtitle: `Ordem #${card.releaseOrder}`,
        peak: 0,
        modifiersLine:
          card.completion !== null
            ? `Conclusão: ${card.completion.zoneTitle}`
            : undefined,
        effectText: lines(card.effects.map(effectLine)),
        flavorText: card.flavorText ?? undefined,
        imageUrl: card.imageUrl,
      }
    default: {
      const _exhaustive: never = card
      return _exhaustive
    }
  }
}
