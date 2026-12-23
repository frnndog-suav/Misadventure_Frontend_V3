import { useState, type Ref } from 'react'
import type { Card } from '../../api/catalog'
import { CardFrame } from '../CardFrame'
import { cardFace } from './cardFace'
import { CombatEventFace, type CombatResolution } from './CombatEventFace'
import { RandomEventFace, type EventResolution } from './RandomEventFace'

/**
 * Carta no frame PSX (REQ-196, D-84): o adaptador monta a face, o frame desenha.
 * Eventos têm corpo próprio (REQ-245, REQ-252): `inGame` esconde os desfechos
 * até a `resolution` do backend; o padrão é a visão de edição. Também `inGame`,
 * o atributo básico sem imagem não repete o ícone da arte (REQ-300, REQ-306).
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
  // Carrossel de inimigos (REQ-254, D-135): posição só de exibição.
  const [carousel, setCarousel] = useState({ index: 0, direction: 1 })
  const { enemyIcons, ...face } = cardFace(card)
  const plainAttribute =
    eventView === 'inGame' &&
    card.type === 'attribute' &&
    card.attributeKind === 'basic' &&
    card.imageUrl === null
  const enemyCount = card.type === 'combatEvent' ? card.enemies.length : 0
  const enemyIndex = enemyCount > 0 ? carousel.index % enemyCount : 0
  const step = (direction: 1 | -1) =>
    setCarousel({
      index: (enemyIndex + direction + enemyCount) % enemyCount,
      direction,
    })
  const carouselProps =
    enemyCount > 1
      ? {
          enemyCarousel: {
            onPrevious: () => step(-1),
            onNext: () => step(1),
          },
        }
      : {}
  return (
    <CardFrame
      {...face}
      {...carouselProps}
      {...(plainAttribute && { attributeIcons: undefined })}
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
            enemyIndex={enemyIndex}
            direction={carousel.direction}
            enemyIcons={enemyIcons}
          />
        ) : undefined
      }
    />
  )
}
