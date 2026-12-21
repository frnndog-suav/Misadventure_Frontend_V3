import { z } from 'zod'
import {
  attributeSchema,
  type Attribute,
  type AttributeAffinity,
  type Modifier,
  type PlayerClass,
} from '../../api/catalog'
import type { ClassInput, EditorClass } from '../../api/editor'
import { effectSchema } from '../../api/effects'
import {
  filled,
  modifierOrder,
  parseEffectPart,
  parseNumber,
} from './cardFormValues'

export type SpecializationForm = {
  id: string
  name: string
  additionalAttributes: (Attribute | '')[]
  reinforcedAttributes: (Attribute | '')[]
  effects: string
  description: string
  flavorText: string
}

/**
 * Valores do formulário de classe (REQ-32), no formato do formulário como a
 * D-43: números como texto, seleções com a opção vazia.
 */
export interface ClassForm {
  playerClass: PlayerClass | ''
  name: string
  essentialAttributes: (Attribute | '')[]
  baseModifiers: Record<Modifier, string>
  specializations?: SpecializationForm[]
  starterDeck: { cardId: string; copies: string }[]
  strengths: string[]
  weaknesses: string[]
  /** REQ-218. */
  description: string
  flavorText: string
  attributeAffinity: Record<Attribute, AttributeAffinity | ''>
  /** Vazio = sem arte. */
  artAssetId: string
}

const blankToNull = (text: string): string | null =>
  filled(text) ? text : null

const noAffinity = (): ClassForm['attributeAffinity'] =>
  Object.fromEntries(
    attributeSchema.options.map((attribute) => [attribute, '']),
  ) as ClassForm['attributeAffinity']

export function emptyClassForm(): ClassForm {
  return {
    playerClass: '',
    name: '',
    essentialAttributes: [],
    baseModifiers: Object.fromEntries(
      modifierOrder.map((m) => [m, '']),
    ) as Record<Modifier, string>,
    starterDeck: [],
    description: '',
    strengths: [],
    weaknesses: [],
    flavorText: '',
    attributeAffinity: noAffinity(),
    artAssetId: '',
  }
}

/** Valores de uma classe recebida. */
export function formFromClass({ classDefinition }: EditorClass): ClassForm {
  return {
    playerClass: classDefinition.playerClass,
    name: classDefinition.name,
    essentialAttributes: [...classDefinition.essentialAttributes],
    baseModifiers: Object.fromEntries(
      modifierOrder.map((m) => [m, String(classDefinition.baseModifiers[m])]),
    ) as Record<Modifier, string>,
    specializations: classDefinition.specializations.length
      ? classDefinition.specializations.map((entry) => ({
          ...entry,
          effects: JSON.stringify(entry.effects, null, 2),
          description: entry.description ?? '',
          flavorText: entry.flavorText ?? '',
        }))
      : undefined,
    starterDeck: classDefinition.starterDeck.map(({ cardId, copies }) => ({
      cardId,
      copies: String(copies),
    })),
    description: classDefinition.description ?? '',
    strengths: classDefinition.strengths,
    weaknesses: classDefinition.weaknesses,
    flavorText: classDefinition.flavorText ?? '',
    attributeAffinity: {
      ...noAffinity(),
      ...classDefinition.attributeAffinity,
    },
    artAssetId: classDefinition.artAssetId ?? '',
  }
}

/** O corpo do contrato, ou `null` se falta formato (limites ficam com o backend). */
export function toClassInput(form: ClassForm): ClassInput | null {
  if (form.playerClass === '' || !filled(form.name)) return null
  const essentialAttributes: Attribute[] = []
  for (const attribute of form.essentialAttributes) {
    if (attribute === '') return null
    essentialAttributes.push(attribute)
  }
  const baseModifiers = {} as Record<Modifier, number>
  for (const modifier of modifierOrder) {
    const value = parseNumber(form.baseModifiers[modifier])
    if (value === null) return null
    baseModifiers[modifier] = value
  }
  const starterDeck: ClassInput['starterDeck'] = []
  for (const entry of form.starterDeck) {
    const copies = parseNumber(entry.copies)
    if (!filled(entry.cardId) || copies === null) return null
    starterDeck.push({ cardId: entry.cardId, copies })
  }
  const specializations = []
  for (const entry of form.specializations ?? []) {
    const { id, name, additionalAttributes, reinforcedAttributes } = entry
    const effects = z
      .array(effectSchema)
      .safeParse(parseEffectPart(entry.effects))
    if (
      !filled(id) ||
      !filled(name) ||
      !effects.success ||
      additionalAttributes.some((attribute) => attribute === '') ||
      reinforcedAttributes.some((attribute) => attribute === '')
    )
      return null
    specializations.push({
      id,
      name,
      additionalAttributes: additionalAttributes.filter(
        (attribute) => attribute !== '',
      ),
      reinforcedAttributes: reinforcedAttributes.filter(
        (attribute) => attribute !== '',
      ),
      effects: effects.data,
      description: blankToNull(entry.description),
      flavorText: blankToNull(entry.flavorText),
    })
  }
  return {
    playerClass: form.playerClass,
    name: form.name,
    essentialAttributes,
    baseModifiers,
    ...(form.specializations !== undefined ? { specializations } : {}),
    starterDeck,
    description: blankToNull(form.description),
    strengths: form.strengths.filter((text) => text.trim() !== ''),
    weaknesses: form.weaknesses.filter((text) => text.trim() !== ''),
    flavorText: blankToNull(form.flavorText),
    attributeAffinity: Object.fromEntries(
      Object.entries(form.attributeAffinity).filter(
        ([, level]) => level !== '',
      ),
    ),
    artAssetId: blankToNull(form.artAssetId),
  }
}

export function sameClassForm(a: ClassForm, b: ClassForm): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
