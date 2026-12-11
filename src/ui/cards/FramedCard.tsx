import type { Ref } from 'react'
import type { Card } from '../../api/catalog'
import { CardFrame } from '../CardFrame'
import { cardFace } from './cardFace'

/** Carta no frame PSX (REQ-196, D-84): o adaptador monta a face, o frame desenha. */
export function FramedCard({
  card,
  ref,
}: {
  card: Card
  ref?: Ref<HTMLElement>
}) {
  return <CardFrame {...cardFace(card)} cardType={card.type} ref={ref} />
}
