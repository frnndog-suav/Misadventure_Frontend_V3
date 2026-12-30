import type { Card, ClassDefinition } from '../../api/catalog'

export function nameOf(
  cards: ReadonlyMap<string, Card>,
  cardId: string,
  fallback = '…',
): string {
  const card = cards.get(cardId)
  if (card === undefined) return fallback
  return 'name' in card ? card.name : card.title
}

/** Especialização no catálogo de classes, com o nome e o texto dela (REQ-370). */
export function specializationOf(
  classes: readonly ClassDefinition[],
  classId?: string,
  specializationId?: string,
): ClassDefinition['specializations'][number] | undefined {
  return classes
    .find(({ playerClass }) => playerClass === classId)
    ?.specializations.find(({ id }) => id === specializationId)
}

/** Nome da origem de um efeito: a carta ou a especialização (REQ-369). */
export function effectSourceName(
  source: {
    cardId?: string | null
    specializationId?: string
    classId?: string
  },
  cards: ReadonlyMap<string, Card>,
  classes: readonly ClassDefinition[],
): string {
  const { cardId, specializationId, classId } = source
  if (cardId) return nameOf(cards, cardId, cardId)
  return (
    specializationOf(classes, classId, specializationId)?.name ??
    specializationId ??
    '…'
  )
}
