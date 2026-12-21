import type {
  Ability,
  Card,
  Direction,
  EquipmentCard,
  MaterialRequirement,
  Rarity,
} from '../../api/catalog'
import type { Effect, ZoneEffect } from '../../api/effects'
import type { Attribute, Modifier } from '../../api/vocabulary'
import type { ItemCategory } from '../../api/vocabulary'
import { categoryCatalog } from '../categories'
import {
  abilityTimingLabels,
  attributeCardTypeLabels,
  effectMarkLabels,
  effectPolarityLabels,
  enchantmentKindLabels,
  enemyCategoryLabels,
  behaviorLabels,
  elementLabels,
  enemyTypeLabels,
  playerClassLabels,
  zoneActionLabels,
  zoneTypeLabels,
} from '../labels'
import {
  behaviorGlyphs,
  elementGlyphs,
  enemyTypeGlyphs,
  healthGlyph,
  type EnemyGlyph,
} from '../enemyIcons'
import { termCatalog } from '../terms'
import { formatNumber } from './format'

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
  tone?: FaceEffect['tone']
  amplifyTone?: FaceEffect['tone']
  /** REQ-269: `amplify.text` do backend, só com Amplificar. */
  restrictionText?: string
  amplifyText?: string
}

/** Ícone do inimigo no canto (REQ-252): só a vida traz `value` na base. */
export type EnemyIconRow = {
  enemy: string
  icons: { glyph: EnemyGlyph; label: string; value?: string }[]
}

/** Efeito na face (REQ-263): o texto e, com polaridade, o tom do valor. */
export type FaceEffect = { text: string; tone?: 'buff' | 'debuff' }

export type CardFaceData = {
  title: string
  /** Sub-linha: tipo e etiquetas, separados por " · ". */
  subtitle: string
  /** Zona e eventos não têm raridade no contrato: sem ela, sem losangos. */
  rarity?: Rarity
  /** Pico exigido; 0 quando a carta não exige. */
  peak: number
  modifiersLine?: string
  /** Equipamento: modificadores na lateral esquerda, sob o título (o primeiro é o principal). */
  modifierIcons?: { modifier: Modifier; value: number }[]
  /** Equipamento: classes permitidas, acima das habilidades. */
  classText?: string
  /** Equipamento: refino (nível máximo e materiais por tentativa), em caixa própria. */
  refinement?: { maxLevel: number; materials: MaterialRequirement[] }
  /** Equipamento: um slot de encantamento por linha, em caixa própria. */
  enchantmentText?: string
  zoneActions?: string[]
  /** Efeitos com polaridade ou marcação (REQ-263): sem rótulo de polaridade; `tone` colore os números com sinal. */
  effects?: FaceEffect[]
  /** Demais linhas da caixa de efeitos (serviços, bloqueio de escudo, coleta, resumo). */
  effectText?: string
  /** Habilidades em blocos próprios (REQ-220); ficam fora de `effectText`. */
  abilities?: AbilityBlock[]
  /** Carta de atributo (REQ-221): ícones dos atributos fornecidos; sem caixa de texto. */
  attributeIcons?: { id: Attribute; label: string }[]
  flavorText?: string
  zoneArrows?: { top: boolean; right: boolean; bottom: boolean; left: boolean }
  /** Carta de atributo sem arte (REQ-228): ícones centralizados sobre o fundo padrão. */
  standardArt?: Attribute[]
  /** Fundo sob a arte centralizada (REQ-242): categoria do item ou montaria (D-154). */
  artBackground?: ItemCategory | 'mount'
  /** Carta de combate (REQ-252, REQ-257): uma fileira de ícones por inimigo, na linha do nome dele. */
  enemyIcons?: EnemyIconRow[]
  imageUrl: string | null
}

/** Alvo da habilidade na face (REQ-268). */
function sharedTone(effects: readonly Effect[]) {
  const mark = effects[0]?.mark
  return mark && effects.every((effect) => effect.mark === mark)
    ? mark
    : undefined
}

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
  const classes = ability.classRestriction.map((id) => playerClassLabels[id])
  const specs = (ability.specializationRestriction ?? []).map(
    (s) => s.name ?? s.specializationId,
  )
  const list = new Intl.ListFormat('pt-BR', { type: 'disjunction' })
  const allowed = [
    classes.length &&
      (classes.length === 1 ? 'a classe ' : 'as classes ') +
        list.format(classes),
    specs.length &&
      (specs.length === 1 ? 'a especialização ' : 'as especializações ') +
        list.format(specs),
  ]
    .filter(Boolean)
    .join(' ou ')
  const vigorCosts = ability.cost
    .filter((cost) => cost.kind === 'spendVigor')
    .map(({ amount }) =>
      typeof amount === 'number'
        ? `${formatNumber(amount)} Vigor`
        : 'Vigor variável',
    )
  return {
    name: ability.name,
    ...(allowed && {
      restrictionText:
        'Apenas ' +
        allowed +
        (classes.length + specs.length === 1 ? ' pode' : ' podem') +
        ' usar esta habilidade.',
    }),
    vigorCost: vigorCosts.join(' + ') || '0 Vigor',
    timing: abilityTimingLabels[ability.timing],
    ...(ability.timing !== 'both' && { timingIcon: ability.timing }),
    ...(ability.power !== null && {
      power: `Poder ${formatNumber(ability.power)}`,
    }),
    text: ability.text,
    form: { id: ability.form, label: abilityFormLabels[ability.form] },
    recharge: ability.cooldown,
    tone: sharedTone(ability.effects),
    ...(ability.amplify && {
      amplifyText: ability.amplify.text,
      amplifyTone: sharedTone(ability.amplify.effectsPerUnit),
    }),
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

/** Efeito da carta na face (REQ-263): sem "[Buff]/[Debuff]"; a marcação vira o tom do valor. */
function faceEffect(effect: Effect): FaceEffect {
  return effect.mark === null
    ? { text: effect.text }
    : { text: effect.text, tone: effect.mark }
}

function faceEffects(effects: readonly Effect[]): FaceEffect[] | undefined {
  return effects.length > 0 ? effects.map(faceEffect) : undefined
}

/** "a classe X" / "as classes X, Y e Z" (REQ-263). */
function classRestrictionText(card: EquipmentCard) {
  const names = card.classRestriction.map((c) => playerClassLabels[c])
  if (card.specializationRestriction?.length) {
    names.push(
      ...card.specializationRestriction.map(
        (s) =>
          `${s.name ?? s.specializationId} (${playerClassLabels[s.classId]})`,
      ),
    )
    return 'Uso restrito a ' + new Intl.ListFormat('pt-BR').format(names) + '.'
  }
  if (names.length === 1)
    return `Apenas a classe ${names[0]} pode usar este equipamento.`
  const list = `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
  return `Apenas as classes ${list} podem usar este equipamento.`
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
    card.blocksShield && 'Não pode ser usado junto com um escudo.',
    card.scavengeTool !== null && `Coletada com: ${card.scavengeTool}`,
  ].filter((l): l is string => typeof l === 'string')
}

/** Uma linha por slot; "Elemento" e "Refino" saem com destaque (REQ-78). */
function enchantmentLines(card: EquipmentCard): string[] {
  return (
    card.enchantment?.slots.map(
      (slot, i) =>
        `Slot ${i + 1}: ${enchantmentKindLabels[slot.kind]}${
          slot.minRefinement > 0
            ? ` · a partir de Refino +${slot.minRefinement}`
            : ''
        }`,
    ) ?? []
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
        modifierIcons:
          card.modifiers.length > 0
            ? card.modifiers.map(({ modifier, value }) => ({ modifier, value }))
            : undefined,
        classText:
          card.classRestriction.length > 0 ||
          card.specializationRestriction?.length
            ? classRestrictionText(card)
            : undefined,
        effects: faceEffects(card.effects),
        effectText: lines(equipmentRules(card)),
        refinement: card.refinement ?? undefined,
        enchantmentText: lines(enchantmentLines(card)),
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
        // O corpo vem do CombatEventFace (REQ-252), no lugar da caixa de texto.
        enemyIcons: card.enemies.map((enemy) => {
          // REQ-262: "Propriedade: valor"; o nome fica no rótulo da fileira.
          return {
            enemy: enemy.name,
            // A vida vem primeiro (REQ-257).
            icons: [
              {
                glyph: healthGlyph,
                label: `Vida: ${formatNumber(enemy.health)}`,
                value: formatNumber(enemy.health),
              },
              ...enemy.enemyTypes.map((type) => ({
                glyph: enemyTypeGlyphs[type],
                label: `Tipo: ${enemyTypeLabels[type]}`,
              })),
              {
                glyph: behaviorGlyphs[enemy.behavior],
                label: `Comportamento: ${behaviorLabels[enemy.behavior]}`,
              },
              ...(enemy.element === null
                ? []
                : [
                    {
                      glyph: elementGlyphs[enemy.element],
                      label: `Elemento: ${elementLabels[enemy.element]}`,
                    },
                  ]),
            ],
          }
        }),
        imageUrl: card.imageUrl,
      }
    case 'randomEvent':
      // O corpo vem do RandomEventFace (REQ-245), no lugar da caixa de texto.
      return {
        title: card.title,
        subtitle: '',
        peak: 0,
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
        artBackground: card.itemCategory,
        title: card.name,
        subtitle: join([category, ...card.tags], ' · '),
        rarity: card.rarity,
        peak: 0,
        effects: faceEffects(card.effects),
        effectText: lines([
          card.scavengeTool !== null && `Coletada com: ${card.scavengeTool}`,
        ]),
        flavorText: card.flavorText ?? undefined,
        imageUrl: card.imageUrl,
      }
    }
    case 'mount':
      return {
        artBackground: 'mount',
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
        effects: faceEffects(card.effects),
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
