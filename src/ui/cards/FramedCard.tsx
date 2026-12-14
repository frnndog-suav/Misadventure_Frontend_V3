import type { Ref } from 'react'
import type { Card } from '../../api/catalog'
import { CardFrame } from '../CardFrame'
import { cardFace } from './cardFace'
import { RandomEventFace, type EventResolution } from './RandomEventFace'

/**
 * Carta no frame PSX (REQ-196, D-84): o adaptador monta a face, o frame desenha.
 * Evento aleatório tem corpo próprio (REQ-245): `inGame` esconde os desfechos
 * até a `resolution` do backend; o padrão é a visão de edição.
 */
export function FramedCard({
  card,
  ref,
  eventView = 'edit',
  resolution,
}: {
  card: Card
  ref?: Ref<HTMLElement>
  eventView?: 'edit' | 'inGame'
  resolution?: EventResolution
}) {
  return (
    <CardFrame
      {...cardFace(card)}
      cardType={card.type}
      ref={ref}
      body={
        card.type === 'randomEvent' ? (
          <RandomEventFace
            card={card}
            view={eventView}
            resolution={resolution}
          />
        ) : undefined
      }
    />
  )
}
