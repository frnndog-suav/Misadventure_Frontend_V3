import type { Card } from '../../api/catalog'
import { DetailCard } from './DetailCard'

/** Face e detalhe nas listas que exibem cartas de atributo junto aos controles. */
export function AttributeCardPreview({ card }: { card: Card | undefined }) {
  return card?.type === 'attribute' ? <DetailCard card={card} /> : null
}
