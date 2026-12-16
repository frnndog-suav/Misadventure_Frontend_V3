import type { Ref } from 'react'
import type { Card } from '../../api/catalog'
import { CardFrame } from '../CardFrame'
import { cardFace } from './cardFace'
import { CombatEventFace, type CombatResolution } from './CombatEventFace'
import { RandomEventFace, type EventResolution } from './RandomEventFace'

/**
 * Carta no frame PSX (REQ-196, D-84): o adaptador monta a face, o frame desenha.
 * Eventos têm corpo próprio (REQ-245, REQ-252): `inGame` esconde os desfechos
 * até a `resolution` do backend; o padrão é a visão de edição.
 */
export function FramedCard({
  card,
  ref,
  eventView = 'edit',
  resolution,
  combatResolution,
}: {
  card: Card
  ref?: Ref<HTMLElement>
  eventView?: 'edit' | 'inGame'
  resolution?: EventResolution
  combatResolution?: CombatResolution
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
        ) : card.type === 'combatEvent' ? (
          <CombatEventFace
            card={card}
            view={eventView}
            resolution={combatResolution}
          />
        ) : undefined
      }
    />
  )
}
