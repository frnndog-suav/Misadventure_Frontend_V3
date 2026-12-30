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
    classes
      .find(({ playerClass }) => playerClass === classId)
      ?.specializations.find(({ id }) => id === specializationId)?.name ??
    specializationId ??
    '…'
  )
}
